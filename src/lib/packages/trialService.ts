import { queryDb, withTransaction } from 'src/lib/database/db';
import { buildPackageLimitsSnapshot } from './packageSnapshot';
import { getPackageRegularMonthlyRate } from 'src/lib/paystation/currencies';
import { notifyCreator } from 'src/lib/notifications/service';
import {
    invalidateCreatorCache,
    invalidateSubscriptionModulesCache,
    invalidateWebsiteModulesCache,
    invalidateWishlistCache,
} from 'src/lib/redis/redisClient';

export function hasPaidPackagePrice(pkg: any, currency?: string | null): boolean {
    if (!pkg) return false;
    if (currency) {
        return getPackageRegularMonthlyRate(pkg, currency) > 0;
    }
    return (
        Number(pkg.bdt_per_month ?? 0) > 0 ||
        Number(pkg.usd_per_month ?? 0) > 0 ||
        Number(pkg.eur_per_month ?? 0) > 0 ||
        Number(pkg.gbp_per_month ?? 0) > 0 ||
        Number(pkg.aud_per_month ?? 0) > 0 ||
        Number(pkg.cad_per_month ?? 0) > 0
    );
}

export function isTrialPackage(pkg: any): boolean {
    if (!pkg) return false;
    return Boolean(pkg.is_trial) || !hasPaidPackagePrice(pkg);
}

export function getTrialDurationDays(pkg: any): number {
    const raw = Number(pkg?.trial_days || 0);
    return raw > 0 ? Math.max(1, raw) : 14;
}

export async function createPostTrialUnpaidPurchases(): Promise<number> {
    let createdCount = 0;
    try {
        const candidates = await queryDb(
            `SELECT s.id AS subscription_id,
                    s.creator_id,
                    s.package_id,
                    s.website_id,
                    s.currency,
                    s.current_period_start,
                    s.current_period_end,
                    p.name AS package_name,
                    p.bdt_per_month,
                    p.usd_per_month,
                    p.eur_per_month,
                    p.gbp_per_month,
                    p.aud_per_month,
                    p.cad_per_month,
                    c.email AS creator_email,
                    c.phone AS creator_phone
             FROM subscriptions s
             JOIN packages p ON p.id = s.package_id
             JOIN creators c ON c.id = s.creator_id
             WHERE s.is_trial = TRUE
               AND s.current_period_end IS NOT NULL
               AND s.current_period_end <= CURRENT_TIMESTAMP
               AND LOWER(COALESCE(s.status, '')) IN ('active', 'trailing', 'expired', 'past_due')
               AND (
                 COALESCE(p.bdt_per_month, 0) > 0
                 OR COALESCE(p.usd_per_month, 0) > 0
                 OR COALESCE(p.eur_per_month, 0) > 0
                 OR COALESCE(p.gbp_per_month, 0) > 0
                 OR COALESCE(p.aud_per_month, 0) > 0
                 OR COALESCE(p.cad_per_month, 0) > 0
               )
               AND NOT EXISTS (
                 SELECT 1 FROM purchases pu
                 WHERE pu.creator_id = s.creator_id
                   AND pu.package_id = s.package_id
                   AND (pu.website_id IS NOT DISTINCT FROM s.website_id OR pu.notes LIKE '%[SUB:' || s.id::text || ']%')
                   AND pu.billing_cycle IN ('monthly', 'yearly')
                   AND COALESCE(pu.total_amount, 0) > 0
                   AND pu.status IN ('pending', 'completed')
                   AND pu.created_at >= COALESCE(s.current_period_start, s.created_at)
               )`
        ).catch(() => ({ rows: [] }));

        for (const row of candidates.rows || []) {
            const preferredCurr = String(row.currency || 'BDT').toUpperCase();
            let chosenCurrency = preferredCurr;
            let monthlyRate = getPackageRegularMonthlyRate(row, preferredCurr);
            if (monthlyRate <= 0 && preferredCurr !== 'BDT') {
                chosenCurrency = 'BDT';
                monthlyRate = getPackageRegularMonthlyRate(row, 'BDT');
            }
            if (monthlyRate <= 0) {
                for (const code of ['USD', 'EUR', 'GBP', 'AUD', 'CAD']) {
                    const rate = getPackageRegularMonthlyRate(row, code);
                    if (rate > 0) {
                        chosenCurrency = code;
                        monthlyRate = rate;
                        break;
                    }
                }
            }
            if (monthlyRate <= 0) continue;

            const amount = Number(monthlyRate.toFixed(2));
            const periodStart = row.current_period_end ? new Date(row.current_period_end) : new Date();
            const periodEnd = new Date(periodStart.getTime() + 30 * 24 * 60 * 60 * 1000);
            const purchaseCode = `PUR-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
            const txId = `POSTTRIAL-${row.subscription_id}-${Date.now().toString(36).toUpperCase()}`;
            const notes = `Post-trial invoice for ${row.package_name} [SUB:${row.subscription_id}]`;

            await withTransaction(async (txQuery) => {
                await txQuery(`SELECT id FROM subscriptions WHERE id = $1 FOR UPDATE`, [row.subscription_id]);
                const dupCheck = await txQuery(
                    `SELECT id FROM purchases
                     WHERE creator_id = $1
                       AND package_id = $2
                       AND notes LIKE $3
                       AND status IN ('pending', 'completed')
                     LIMIT 1`,
                    [row.creator_id, row.package_id, `%[SUB:${row.subscription_id}]%`]
                );
                if (dupCheck.rows.length > 0) return;

                const puRes = await txQuery(
                    `INSERT INTO purchases (
                        creator_id, package_id, website_id, promo_id, purchase_type, purchase_code, billing_cycle,
                        currency, base_amount, discount_amount, tax_amount, total_amount,
                        status, period_start, period_end, notes
                     ) VALUES (
                        $1, $2, $3, NULL, 'package', $4, 'monthly',
                        $5, $6, 0.00, 0.00, $6,
                        'pending', $7, $8, $9
                     ) RETURNING id`,
                    [
                        row.creator_id,
                        row.package_id,
                        row.website_id || null,
                        purchaseCode,
                        chosenCurrency,
                        amount,
                        periodStart,
                        periodEnd,
                        notes,
                    ]
                );
                const purchaseId = puRes.rows[0].id;

                await txQuery(
                    `INSERT INTO purchase_items (
                        purchase_id, item_type, package_id, addon_package_id, quantity, unit_price, subtotal
                     ) VALUES ($1, 'package', $2, NULL, 1, $3, $3)`,
                    [purchaseId, row.package_id, amount]
                );

                await txQuery(
                    `INSERT INTO payments (
                        purchase_id, creator_id, package_id, promo_id, billing_cycle, invoice_no, transaction_id,
                        amount, base_amount, discount_amount, currency, payment_method, payment_gateway,
                        gateway_order_id, payer_email, payer_phone, status, gateway_response
                     ) VALUES (
                        $1, $2, $3, NULL, 'monthly', $4, $5,
                        $6, $6, 0.00, $7, 'paystation', 'paystation',
                        $5, $8, $9, 'pending', $10::jsonb
                     )`,
                    [
                        purchaseId,
                        row.creator_id,
                        row.package_id,
                        purchaseCode,
                        txId,
                        amount,
                        chosenCurrency,
                        row.creator_email || null,
                        row.creator_phone || null,
                        JSON.stringify({ post_trial_renewal: true, subscription_id: Number(row.subscription_id) }),
                    ]
                );

                createdCount += 1;
            });

            await notifyCreator({
                creatorId: Number(row.creator_id),
                websiteId: row.website_id ? Number(row.website_id) : null,
                type: 'trial_expired',
                title: 'Trial Ended — Payment Due to Continue',
                message: `Your free trial for ${row.package_name} has ended. An unpaid invoice (${chosenCurrency} ${amount}) has been generated so you can pay to continue or upgrade your plan.`,
                link: '/creator/{creatorId}/purchases',
                referenceType: 'post_trial_invoice',
                referenceId: String(row.subscription_id),
                metadata: { subscriptionId: Number(row.subscription_id), amount, currency: chosenCurrency },
                dedupeByRef: true,
            }).catch(() => {});
        }
    } catch (err) {
        console.warn('[TrialService] Post-trial unpaid invoice sync warning:', err);
    }
    return createdCount;
}

export async function syncExpiredPackageTrials(): Promise<void> {
    await queryDb(
        `UPDATE package_trials pt
         SET status = 'expired',
             updated_at = CURRENT_TIMESTAMP
         WHERE pt.status = 'active'
           AND (
             pt.expires_at <= CURRENT_TIMESTAMP
             OR EXISTS (
               SELECT 1 FROM subscriptions s
               WHERE s.id = pt.subscription_id
                 AND LOWER(COALESCE(s.status, '')) IN ('inactive', 'expired', 'cancelled')
             )
           )`
    ).catch(() => {});
    await createPostTrialUnpaidPurchases().catch(() => {});
}

export async function getCreatorTrialState(creatorId: number) {
    if (!creatorId) {
        return {
            hasUsedTrial: false,
            isEligibleForTrial: true,
            trial: null,
            activeTrial: false,
            expiredTrial: false,
        };
    }

    await syncExpiredPackageTrials();

    const [trialRes, creatorRes, subTrialRes] = await Promise.all([
        queryDb(
            `SELECT pt.*, p.name AS package_name, p.slug AS package_slug
             FROM package_trials pt
             LEFT JOIN packages p ON pt.package_id = p.id
             WHERE pt.creator_id = $1
             LIMIT 1`,
            [creatorId]
        ).catch(() => ({ rows: [] })),
        queryDb(
            `SELECT has_used_trial, trial_used_at FROM creators WHERE id = $1 LIMIT 1`,
            [creatorId]
        ).catch(() => ({ rows: [] })),
        queryDb(
            `SELECT s.id, s.package_id, s.status, s.current_period_start, s.current_period_end, p.name AS package_name
             FROM subscriptions s
             JOIN packages p ON s.package_id = p.id
             WHERE s.creator_id = $1
               AND (s.is_trial = TRUE OR p.is_trial = TRUE OR COALESCE(p.bdt_per_month, 0) = 0)
             ORDER BY s.id DESC
             LIMIT 1`,
            [creatorId]
        ).catch(() => ({ rows: [] })),
    ]);

    const trial = trialRes.rows[0] || null;
    const creatorRow = creatorRes.rows[0] || null;
    const legacyTrialSub = subTrialRes.rows[0] || null;

    const hasUsedTrial = Boolean(trial || creatorRow?.has_used_trial || legacyTrialSub);
    const activeTrial = Boolean(
        trial &&
            trial.status === 'active' &&
            trial.expires_at &&
            new Date(trial.expires_at) > new Date()
    );
    const expiredTrial = Boolean(
        hasUsedTrial && !activeTrial && (!trial || trial.status === 'expired' || (trial.expires_at && new Date(trial.expires_at) <= new Date()))
    );

    return {
        hasUsedTrial,
        isEligibleForTrial: !hasUsedTrial,
        trial:
            trial ||
            (legacyTrialSub
                ? {
                      creator_id: creatorId,
                      package_id: legacyTrialSub.package_id,
                      package_name: legacyTrialSub.package_name,
                      subscription_id: legacyTrialSub.id,
                      started_at: legacyTrialSub.current_period_start,
                      expires_at: legacyTrialSub.current_period_end,
                      status:
                          legacyTrialSub.current_period_end && new Date(legacyTrialSub.current_period_end) <= new Date()
                              ? 'expired'
                              : legacyTrialSub.status,
                  }
                : null),
        activeTrial,
        expiredTrial,
    };
}

export async function assertCreatorTrialEligibility(
    txQuery: (text: string, params?: any[]) => Promise<any>,
    creatorId: number,
    pkg: any,
    subscriptionId?: number | null
) {
    if (!isTrialPackage(pkg)) return;

    if (subscriptionId) {
        const err: any = new Error(
            'Free trial packages are available only once for a single trial period and cannot be renewed or selected as an upgrade target. Please upgrade to a paid plan.'
        );
        err.status = 403;
        err.code = 'TRIAL_UPGRADE_ONLY';
        throw err;
    }

    const creatorLock = await txQuery(
        `SELECT id, has_used_trial FROM creators WHERE id = $1 FOR UPDATE`,
        [creatorId]
    );
    const hasFlag = Boolean(creatorLock.rows[0]?.has_used_trial);

    const existingTrialRes = await txQuery(
        `SELECT id, status FROM package_trials WHERE creator_id = $1 FOR UPDATE`,
        [creatorId]
    );
    const existingSubTrial = await txQuery(
        `SELECT s.id
         FROM subscriptions s
         JOIN packages p ON s.package_id = p.id
         WHERE s.creator_id = $1
           AND (s.is_trial = TRUE OR p.is_trial = TRUE OR COALESCE(p.bdt_per_month, 0) = 0)
         LIMIT 1`,
        [creatorId]
    );

    if (hasFlag || existingTrialRes.rows.length > 0 || existingSubTrial.rows.length > 0) {
        const err: any = new Error(
            'You have already used your one-time free trial. After your trial period, please upgrade to a paid package.'
        );
        err.status = 403;
        err.code = 'TRIAL_ALREADY_USED';
        throw err;
    }
}

export async function activateZeroBalancePackageOrder({
    creatorId,
    packageId,
    subscriptionId = null,
    websiteId = null,
    promoId = null,
    baseAmount = 0,
    discountAmount = 0,
    billingCycle = 'monthly',
    notes,
}: {
    creatorId: number;
    packageId: number;
    subscriptionId?: number | null;
    websiteId?: number | null;
    promoId?: number | null;
    baseAmount?: number;
    discountAmount?: number;
    billingCycle?: string;
    notes?: string;
}) {
    const result = await withTransaction(async (txQuery) => {
        const pkgRes = await txQuery(`SELECT * FROM packages WHERE id = $1 AND is_active = TRUE LIMIT 1`, [packageId]);
        const pkg = pkgRes.rows[0];
        if (!pkg) {
            const err: any = new Error('Selected package not found or inactive.');
            err.status = 404;
            throw err;
        }

        const creatorRes = await txQuery(
            `SELECT id, email, phone, has_used_trial FROM creators WHERE id = $1 FOR UPDATE`,
            [creatorId]
        );
        const creatorRow = creatorRes.rows[0];
        if (!creatorRow) {
            const err: any = new Error('Creator account not found.');
            err.status = 404;
            throw err;
        }

        const trialPkg = isTrialPackage(pkg);
        if (trialPkg) {
            await assertCreatorTrialEligibility(txQuery, creatorId, pkg, subscriptionId);
        }

        const days = trialPkg
            ? getTrialDurationDays(pkg)
            : String(billingCycle || '').toLowerCase() === 'yearly'
              ? 365
              : 30;
        const resolvedCycle = trialPkg
            ? 'trial'
            : String(billingCycle || '').toLowerCase() === 'yearly'
              ? 'yearly'
              : 'monthly';

        const now = new Date();
        const periodEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        const purchaseCode = `PUR-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const txId = `${trialPkg ? 'TRIAL' : 'FREE'}-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const orderNotes = notes || (trialPkg ? `Free trial (${days} days) for ${pkg.name}` : `Zero-balance activation (${pkg.name})`);

        const limitsSnapshot = buildPackageLimitsSnapshot(pkg);
        const limitsSnapshotJson = JSON.stringify(limitsSnapshot);

        const puRes = await txQuery(
            `INSERT INTO purchases (
                creator_id, package_id, website_id, promo_id, purchase_type, purchase_code, billing_cycle,
                currency, base_amount, discount_amount, tax_amount, total_amount,
                status, period_start, period_end, notes
             ) VALUES (
                $1, $2, $3, $4, 'package', $5, $6,
                'BDT', $7, $8, 0.00, 0.00,
                'completed', $9, $10, $11
             ) RETURNING *`,
            [
                creatorId,
                packageId,
                websiteId || null,
                promoId || null,
                purchaseCode,
                resolvedCycle,
                Number(baseAmount || 0),
                Number(discountAmount || 0),
                now,
                periodEnd,
                orderNotes,
            ]
        );
        const purchase = puRes.rows[0];

        await txQuery(
            `INSERT INTO purchase_items (
                purchase_id, item_type, package_id, addon_package_id, quantity, unit_price, subtotal
             ) VALUES ($1, 'package', $2, NULL, 1, $3, 0.00)`,
            [purchase.id, packageId, Number(baseAmount || 0)]
        );

        const payMethod = trialPkg ? 'free_trial' : 'zero_balance';
        const payRes = await txQuery(
            `INSERT INTO payments (
                purchase_id, creator_id, package_id, promo_id, billing_cycle, invoice_no, transaction_id,
                amount, base_amount, discount_amount, currency, payment_method, payment_gateway,
                gateway_order_id, payer_email, payer_phone, status, payment_date, gateway_response
             ) VALUES (
                $1, $2, $3, $4, $5, $6, $7,
                0.00, $8, $9, 'BDT', $10, 'system',
                $7, $11, $12, 'successful', $13, $14::jsonb
             ) RETURNING *`,
            [
                purchase.id,
                creatorId,
                packageId,
                promoId || null,
                resolvedCycle,
                purchaseCode,
                txId,
                Number(baseAmount || 0),
                Number(discountAmount || 0),
                payMethod,
                creatorRow.email || null,
                creatorRow.phone || null,
                now,
                JSON.stringify({ zero_balance: true, is_trial: trialPkg, trial_days: trialPkg ? days : 0 }),
            ]
        );
        const payment = payRes.rows[0];

        await txQuery(
            `INSERT INTO payment_transactions (
                payment_id, creator_id, transaction_id, amount, currency,
                payment_gateway, payment_method, gateway_transaction_id, gateway_order_id,
                status, paid_at
             ) VALUES ($1, $2, $3, 0.00, 'BDT', 'system', $4, $3, $3, 'successful', $5)`,
            [payment.id, creatorId, txId, payMethod, now]
        );

        if (promoId) {
            await txQuery(
                `INSERT INTO promo_usages (promo_id, creator_id, payment_id, purchase_id, discount_amount)
                 VALUES ($1, $2, $3, $4, $5)`,
                [promoId, creatorId, payment.id, purchase.id, Number(discountAmount || 0)]
            );
        }

        let subscription: any = null;
        const smsPerMonth = limitsSnapshot.is_sms_allowed ? limitsSnapshot.monthly_sms_limit : 0;
        const emailPerMonth = limitsSnapshot.monthly_mail_limit;
        const featuresJson = JSON.stringify(Array.isArray(limitsSnapshot.features) ? limitsSnapshot.features : []);
        const nextReset = new Date(now.getTime());
        nextReset.setMonth(nextReset.getMonth() + 1);

        if (!trialPkg && subscriptionId) {
            const subRes = await txQuery(
                `SELECT * FROM subscriptions WHERE id = $1 AND creator_id = $2 FOR UPDATE`,
                [subscriptionId, creatorId]
            );
            if (subRes.rows.length > 0) {
                const existingSub = subRes.rows[0];
                const isUpgrade = Number(existingSub.package_id) !== Number(packageId);
                const oldEnd = existingSub.current_period_end ? new Date(existingSub.current_period_end) : now;
                const baseDate = isUpgrade || oldEnd < now ? now : oldEnd;
                const newEnd = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
                const upd = await txQuery(
                    `UPDATE subscriptions
                     SET package_id = $1,
                         purchase_id = $2,
                         payment_id = $3,
                         subscription_id = COALESCE(subscription_id, 'SUB-' || id::text),
                         package_name_snapshot = $7,
                         price_paid = 0.00,
                         currency = 'BDT',
                         limits_snapshot = $8::jsonb,
                         sms_credits_per_month = $9,
                         sms_credits_used = 0,
                         email_credits_per_month = $10,
                         email_credits_used = 0,
                         credits_reset_at = $11,
                         max_students = $13,
                         max_teachers = $14,
                         max_admins = $15,
                         max_officers = $16,
                         max_storage_mb = $17,
                         is_sms_allowed = $18,
                         monthly_sms_limit = $19,
                         monthly_mail_limit = $20,
                         is_course_allowed = $21,
                         max_courses = $22,
                         is_payment_gateway_allowed = $23,
                         is_available_student_panel = $24,
                         is_available_teacher_panel = $25,
                         is_available_admin_panel = $26,
                         is_available_officer_panel = $27,
                         is_available_applicant_panel = $28,
                         is_available_learner_panel = $29,
                         is_available_custom_domain = $30,
                         features = $31::jsonb,
                         is_popular = $32,
                         is_public = $33,
                         is_active = $34,
                         trial_days = $35,
                         grace_period = $36,
                         status = 'active',
                         billing_cycle = $4,
                         is_trial = FALSE,
                         current_period_start = $12,
                         current_period_end = $5,
                         cancel_at_period_end = FALSE,
                         updated_at = CURRENT_TIMESTAMP
                     WHERE id = $6
                     RETURNING *`,
                    [
                        packageId,
                        purchase.id,
                        payment.id,
                        resolvedCycle,
                        newEnd,
                        existingSub.id,
                        pkg.name,
                        limitsSnapshotJson,
                        smsPerMonth,
                        emailPerMonth,
                        nextReset,
                        now,
                        limitsSnapshot.max_students,
                        limitsSnapshot.max_teachers,
                        limitsSnapshot.max_admins,
                        limitsSnapshot.max_officers,
                        limitsSnapshot.max_storage_mb,
                        limitsSnapshot.is_sms_allowed,
                        limitsSnapshot.monthly_sms_limit,
                        limitsSnapshot.monthly_mail_limit,
                        limitsSnapshot.is_course_allowed,
                        limitsSnapshot.max_courses,
                        limitsSnapshot.is_payment_gateway_allowed,
                        limitsSnapshot.is_available_student_panel,
                        limitsSnapshot.is_available_teacher_panel,
                        limitsSnapshot.is_available_admin_panel,
                        limitsSnapshot.is_available_officer_panel,
                        limitsSnapshot.is_available_applicant_panel,
                        limitsSnapshot.is_available_learner_panel,
                        limitsSnapshot.is_available_custom_domain,
                        featuresJson,
                        limitsSnapshot.is_popular,
                        limitsSnapshot.is_public,
                        limitsSnapshot.is_active,
                        limitsSnapshot.trial_days,
                        limitsSnapshot.grace_period,
                    ]
                );
                subscription = upd.rows[0];
            }
        }

        if (!subscription) {
            const subRef = `SUB-${creatorId}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
            const insSub = await txQuery(
                `INSERT INTO subscriptions (
                    subscription_id, creator_id, package_id, website_id, purchase_id, payment_id,
                    package_name_snapshot, price_paid, currency, limits_snapshot,
                    sms_credits_per_month, sms_credits_used, email_credits_per_month, email_credits_used, credits_reset_at,
                    max_students, max_teachers, max_admins, max_officers, max_storage_mb,
                    is_sms_allowed, monthly_sms_limit, monthly_mail_limit,
                    is_course_allowed, max_courses, is_payment_gateway_allowed,
                    is_available_student_panel, is_available_teacher_panel, is_available_admin_panel,
                    is_available_officer_panel, is_available_applicant_panel, is_available_learner_panel,
                    is_available_custom_domain, features, is_popular, is_public, is_active,
                    trial_days, grace_period,
                    status, billing_cycle, is_trial,
                    current_period_start, current_period_end, cancel_at_period_end
                 ) VALUES (
                    $12, $1, $2, $3, $4, $5,
                    $10, 0.00, 'BDT', $11::jsonb,
                    $13, 0, $14, 0, $15,
                    $16, $17, $18, $19, $20,
                    $21, $22, $23,
                    $24, $25, $26,
                    $27, $28, $29,
                    $30, $31, $32,
                    $33, $34::jsonb, $35, $36, $37,
                    $38, $39,
                    'active', $6, $7,
                    $8, $9, FALSE
                 )
                 RETURNING *`,
                [
                    creatorId,
                    packageId,
                    websiteId || null,
                    purchase.id,
                    payment.id,
                    resolvedCycle,
                    trialPkg,
                    now,
                    periodEnd,
                    pkg.name,
                    limitsSnapshotJson,
                    subRef,
                    smsPerMonth,
                    emailPerMonth,
                    nextReset,
                    limitsSnapshot.max_students,
                    limitsSnapshot.max_teachers,
                    limitsSnapshot.max_admins,
                    limitsSnapshot.max_officers,
                    limitsSnapshot.max_storage_mb,
                    limitsSnapshot.is_sms_allowed,
                    limitsSnapshot.monthly_sms_limit,
                    limitsSnapshot.monthly_mail_limit,
                    limitsSnapshot.is_course_allowed,
                    limitsSnapshot.max_courses,
                    limitsSnapshot.is_payment_gateway_allowed,
                    limitsSnapshot.is_available_student_panel,
                    limitsSnapshot.is_available_teacher_panel,
                    limitsSnapshot.is_available_admin_panel,
                    limitsSnapshot.is_available_officer_panel,
                    limitsSnapshot.is_available_applicant_panel,
                    limitsSnapshot.is_available_learner_panel,
                    limitsSnapshot.is_available_custom_domain,
                    featuresJson,
                    limitsSnapshot.is_popular,
                    limitsSnapshot.is_public,
                    limitsSnapshot.is_active,
                    limitsSnapshot.trial_days,
                    limitsSnapshot.grace_period,
                ]
            );
            subscription = insSub.rows[0];
        }

        if (websiteId && subscription?.id) {
            await txQuery(
                `UPDATE websites
                 SET subscription_id = $1,
                     subscription_expires_at = $4,
                     status = CASE WHEN status IN ('inactive', 'suspended', 'expired') THEN 'active' ELSE status END,
                     is_maintenance_mode = CASE WHEN status IN ('inactive', 'suspended', 'expired') THEN FALSE ELSE is_maintenance_mode END,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2 AND creator_id = $3`,
                [subscription.id, websiteId, creatorId, periodEnd]
            );
        }

        let trialRecord: any = null;
        if (trialPkg) {
            const tRes = await txQuery(
                `INSERT INTO package_trials (
                    creator_id, package_id, website_id, subscription_id,
                    trial_days, started_at, expires_at, status
                 ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
                 RETURNING *`,
                [creatorId, packageId, websiteId || null, subscription.id, days, now, periodEnd]
            );
            trialRecord = tRes.rows[0];
            await txQuery(
                `UPDATE creators
                 SET has_used_trial = TRUE,
                     trial_used_at = $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [now, creatorId]
            );
        }

        await txQuery(`DELETE FROM wishlists WHERE creator_id = $1`, [creatorId]);

        return { purchase, payment, subscription, trialRecord, package: pkg, isTrial: trialPkg };
    });

    await Promise.all([
        invalidateCreatorCache(creatorId).catch(() => {}),
        invalidateWishlistCache(creatorId).catch(() => {}),
        result.subscription?.id
            ? invalidateSubscriptionModulesCache(Number(result.subscription.id)).catch(() => {})
            : Promise.resolve(),
        websiteId ? invalidateWebsiteModulesCache(Number(websiteId)).catch(() => {}) : Promise.resolve(),
    ]);

    return result;
}
