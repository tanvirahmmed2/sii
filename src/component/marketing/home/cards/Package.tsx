'use client';
import React from 'react';
import Link from 'next/link';
import {
    BiCheckCircle,
    BiStar,
    BiUser,
    BiGroup,
    BiIdCard,
    BiCloud,
    BiTime,
    BiHeart,
    BiSolidHeart,
    BiLoaderAlt,
    BiMessageDetail,
    BiEnvelope,
    BiBookOpen,
    BiGlobe,
    BiShieldQuarter,
    BiCreditCard,
} from 'react-icons/bi';
import useTranslation from 'next-translate/useTranslation';
import {
    formatPackageLimitCount,
    formatPackageStorage,
    isUnlimitedLimit,
} from 'src/lib/packages/formatPackage';
import { getPackageRegularMonthlyRate } from 'src/lib/paystation/currencies';

function isVisibleQuota(val: any): boolean {
    if (isUnlimitedLimit(val)) return true;
    return Number(val || 0) > 0;
}

export default function Package({
    pkg,
    price,
    postTrialPrice,
    billingCycle = 'MONTHLY',
    currency = 'USD',
    isWishlisted = false,
    onToggleWishlist,
    wishlistLoading = false,
    trialUsed = false,
    mode = 'marketing',
    isCurrentPlan = false,
    isSelected = false,
    onSelect,
    selectLabel,
}: any) {
    const { t } = useTranslation('common');
    if (!pkg) return null;

    const currencySymbols: Record<string, string> = {
        BDT: '৳',
        USD: '$',
        EUR: '€',
        GBP: '£',
        AUD: 'A$',
        CAD: 'C$',
    };
    const upperCurrency = String(currency).toUpperCase();
    const symbol = currencySymbols[upperCurrency] || '$';
    const trialDays = Number(pkg.trial_days || 14);
    const hasTrial = Boolean(pkg.is_trial) || Boolean(pkg.has_trial) || Number(pkg.trial_days || 0) > 0;
    const isYearly = String(billingCycle).toUpperCase() === 'YEARLY';
    const isPopular = Boolean(pkg.is_popular ?? pkg.popular);
    const trialBlocked = Boolean(pkg.is_trial) && Boolean(trialUsed) && Number(postTrialPrice ?? getPackageRegularMonthlyRate(pkg, upperCurrency) ?? 0) <= 0;
    const trialAlreadyClaimedWithPaidRate = Boolean(pkg.is_trial) && Boolean(trialUsed) && Number(postTrialPrice ?? getPackageRegularMonthlyRate(pkg, upperCurrency) ?? 0) > 0;

    const computedMonthlyRate =
        Number.isFinite(Number(postTrialPrice)) && Number(postTrialPrice) > 0
            ? Number(postTrialPrice)
            : Number(getPackageRegularMonthlyRate(pkg, upperCurrency) || 0);
    const displayPrice =
        Number.isFinite(Number(price)) && Number(price) > 0
            ? Number(price)
            : isYearly
              ? computedMonthlyRate * 12
              : computedMonthlyRate;

    const maxStudents = pkg.max_students ?? pkg.maxStudents;
    const maxTeachers = pkg.max_teachers ?? pkg.maxTeachers;
    const maxAdmins = pkg.max_admins ?? pkg.maxAdmins;
    const maxOfficers = pkg.max_officers ?? pkg.maxOfficers;
    const maxStorageMb = pkg.max_storage_mb ?? pkg.maxStorageMb;
    const maxCourses = pkg.max_courses ?? pkg.maxCourses;
    const smsAllowed = pkg.is_sms_allowed !== false;
    const smsLimit = pkg.sms_credits_per_month ?? pkg.monthly_sms_limit;
    const emailLimit = pkg.email_credits_per_month ?? pkg.monthly_mail_limit;

    // Strictly show ONLY available panels (never show unavailable ones)
    const availablePanels = [
        pkg.is_available_admin_panel !== false ? t('Admin Panel') : null,
        pkg.is_available_teacher_panel !== false ? t('Teacher Panel') : null,
        pkg.is_available_student_panel !== false ? t('Student Panel') : null,
        pkg.is_available_officer_panel !== false ? t('Officer Panel') : null,
        pkg.is_available_applicant_panel !== false ? t('Applicant Panel') : null,
        pkg.is_available_learner_panel !== false ? t('Learner Panel') : null,
    ].filter(Boolean) as string[];

    // Strictly show ONLY included platform capabilities (never show unavailable items or module counts)
    const includedCapabilities: Array<{ label: string; icon: React.ReactNode }> = [];
    if (pkg.is_available_custom_domain) {
        includedCapabilities.push({ label: t('Custom Domain'), icon: <BiGlobe className="text-xs text-primary shrink-0" /> });
    }
    if (pkg.is_payment_gateway_allowed !== false) {
        includedCapabilities.push({ label: t('Payment Gateway'), icon: <BiCreditCard className="text-xs text-primary shrink-0" /> });
    }
    if (pkg.is_course_allowed) {
        includedCapabilities.push({ label: t('Online Courses'), icon: <BiBookOpen className="text-xs text-primary shrink-0" /> });
    }

    // Strictly show ONLY available quotas (no "Not Included" tiles)
    const quotaTiles: Array<{ label: string; value: string; icon: React.ReactNode }> = [];
    if (smsAllowed && isVisibleQuota(smsLimit)) {
        quotaTiles.push({
            label: t('SMS Credits'),
            value: `${formatPackageLimitCount(smsLimit, 'SMS')} ${t('/ mo')}`,
            icon: <BiMessageDetail className="text-sm text-primary shrink-0" />,
        });
    }
    if (isVisibleQuota(emailLimit)) {
        quotaTiles.push({
            label: t('Email Credits'),
            value: `${formatPackageLimitCount(emailLimit, 'Emails')} ${t('/ mo')}`,
            icon: <BiEnvelope className="text-sm text-primary shrink-0" />,
        });
    }
    if (isVisibleQuota(maxStudents)) {
        quotaTiles.push({
            label: t('Students'),
            value: formatPackageLimitCount(maxStudents),
            icon: <BiUser className="text-sm text-secondary shrink-0" />,
        });
    }
    if (isVisibleQuota(maxTeachers)) {
        quotaTiles.push({
            label: t('Teachers'),
            value: formatPackageLimitCount(maxTeachers),
            icon: <BiIdCard className="text-sm text-secondary shrink-0" />,
        });
    }
    if (isVisibleQuota(maxAdmins) || isVisibleQuota(maxOfficers)) {
        const parts: string[] = [];
        if (isVisibleQuota(maxAdmins)) parts.push(`${formatPackageLimitCount(maxAdmins)} ${t('Admin')}`);
        if (isVisibleQuota(maxOfficers)) parts.push(`${formatPackageLimitCount(maxOfficers)} ${t('Staff')}`);
        quotaTiles.push({
            label: t('Admins / Staff'),
            value: parts.join(' · '),
            icon: <BiGroup className="text-sm text-secondary shrink-0" />,
        });
    }
    if (isVisibleQuota(maxStorageMb)) {
        quotaTiles.push({
            label: t('Storage'),
            value: formatPackageStorage(maxStorageMb),
            icon: <BiCloud className="text-sm text-secondary shrink-0" />,
        });
    }
    if (pkg.is_course_allowed && isVisibleQuota(maxCourses)) {
        quotaTiles.push({
            label: t('Courses'),
            value: formatPackageLimitCount(maxCourses),
            icon: <BiBookOpen className="text-sm text-secondary shrink-0" />,
        });
    }

    // Curated marketing highlights from `package_features` (NOT control_modules or module counts)
    const packageHighlights: string[] = Array.isArray(pkg.package_features)
        ? pkg.package_features
              .filter((f: any) => f && f.is_active !== false && String(f.title || '').trim())
              .map((f: any) => String(f.title).trim())
        : [];

    const summaryText = pkg.tagline || pkg.short_description || pkg.description || '';
    const highlighted = isCurrentPlan || isSelected || isWishlisted || isPopular;

    return (
        <div
            className={`relative h-full rounded-xl p-5 sm:p-6 flex flex-col justify-between transition-colors select-text bg-surface text-fg min-w-0 overflow-hidden ${
                highlighted
                    ? 'border-2 border-primary z-10'
                    : 'border border-border hover:border-border-hover'
            }`}
        >
            {isCurrentPlan ? (
                <div className="magic-pill bg-secondary text-light border-secondary absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-wider z-20 whitespace-nowrap">
                    <BiCheckCircle className="text-xs" />
                    <span>{t('Current Plan')}</span>
                </div>
            ) : isWishlisted ? (
                <div className="magic-pill bg-primary text-light border-primary absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-wider z-20 whitespace-nowrap">
                    <BiSolidHeart className="text-xs" />
                    <span>{t('In Your Wishlist')}</span>
                </div>
            ) : hasTrial ? (
                <div className="magic-pill bg-secondary text-light border-secondary absolute top-3 left-3 text-[10px] font-semibold uppercase tracking-wider z-20 whitespace-nowrap">
                    <BiTime className="text-xs" />
                    <span>{t('{{days}}-Day Free Trial', { days: trialDays })}</span>
                </div>
            ) : isPopular ? (
                <div className="magic-pill bg-primary text-light border-primary absolute top-3 left-3 text-[10px] font-semibold uppercase tracking-wider z-20 whitespace-nowrap">
                    <BiStar className="text-xs fill-current" />
                    <span>{t('Most Popular')}</span>
                </div>
            ) : null}

            {mode === 'marketing' && !trialBlocked && (
                <button
                    type="button"
                    onClick={(e: any) => {
                        e.preventDefault();
                        if (onToggleWishlist) onToggleWishlist(pkg.id);
                    }}
                    disabled={wishlistLoading}
                    title={isWishlisted ? t('Remove from your saved wishlist') : t('Save package to wishlist')}
                    className={`absolute top-4 right-4 p-2 rounded-md border transition-colors cursor-pointer z-20 ${
                        isWishlisted
                            ? 'bg-secondary-soft border-secondary-border text-secondary'
                            : 'bg-surface border-border text-fg-muted hover:text-secondary hover:border-secondary-border hover:bg-secondary-soft'
                    }`}
                >
                    {wishlistLoading ? (
                        <div className="loader loader-sm" />
                    ) : isWishlisted ? (
                        <BiSolidHeart className="text-base text-secondary" />
                    ) : (
                        <BiHeart className="text-base" />
                    )}
                </button>
            )}

            <div className={`space-y-4 ${hasTrial || isPopular ? 'pt-7' : ''}`}>
                {/* Header */}
                <div className={mode === 'marketing' && !trialBlocked ? 'pr-10' : ''}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h3 className="text-lg sm:text-xl font-semibold text-fg tracking-tight break-words">
                            {pkg.name}
                        </h3>
                    </div>

                    {summaryText && (
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed line-clamp-2">
                            {summaryText}
                        </p>
                    )}
                </div>

                {/* Pricing & Post-Trial Transparency */}
                <div className="pt-3 border-t border-border space-y-1.5">
                    {hasTrial && !trialAlreadyClaimedWithPaidRate ? (
                        <>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-3xl font-semibold text-fg font-mono tracking-tight tabular-nums">
                                    {t('Free')}
                                </span>
                                <span className="text-xs text-fg-muted font-medium">
                                    / {trialDays} {t('days')}
                                </span>
                            </div>
                            {computedMonthlyRate > 0 ? (
                                <div className="space-y-0.5">
                                    <div className="flex items-baseline gap-1 flex-wrap text-primary">
                                        <span className="text-base font-bold font-mono tabular-nums">
                                            {`${symbol}${(isYearly ? displayPrice : computedMonthlyRate).toLocaleString()}`}
                                        </span>
                                        <span className="text-xs font-medium text-fg-muted">
                                            {isYearly ? t('/year') : t('/month')}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-fg-subtle">
                                        {t('Regular price after {{days}}-day free trial', { days: trialDays })}
                                    </p>
                                </div>
                            ) : (
                                <p className="text-xs font-medium text-fg-muted leading-snug">
                                    {t('One-time {{days}}-day free trial. Upgrade to any paid plan afterward.', { days: trialDays })}
                                </p>
                            )}
                        </>
                    ) : (
                        <>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-3xl font-semibold text-fg font-mono tracking-tight tabular-nums">
                                    {`${symbol}${(isYearly ? displayPrice : computedMonthlyRate).toLocaleString()}`}
                                </span>
                                <span className="text-xs text-fg-muted font-medium">
                                    {isYearly ? t('/year') : t('/month')}
                                </span>
                            </div>
                            <p className="text-[11px] text-fg-subtle">
                                {trialAlreadyClaimedWithPaidRate
                                    ? t('Free trial already claimed — continue at regular rate')
                                    : isYearly
                                      ? t('Billed annually with full plan access')
                                      : t('Billed monthly, cancel anytime')}
                            </p>
                        </>
                    )}
                </div>

                {/* Available Quotas (Strictly Only Included Items) */}
                {quotaTiles.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 text-[11px] sm:text-xs">
                        {quotaTiles.map((item) => (
                            <div
                                key={item.label}
                                className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0"
                            >
                                {item.icon}
                                <div className="min-w-0">
                                    <span className="block text-[10px] text-fg-subtle uppercase">{item.label}</span>
                                    <span className="font-semibold text-fg block truncate tabular-nums">
                                        {item.value}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Available Panels (Strictly Only Enabled Panels) */}
                {availablePanels.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-border">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                            <BiShieldQuarter className="text-xs text-primary" />
                            <span>{t('Available Panels')}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {availablePanels.map((panelLabel) => (
                                <span
                                    key={panelLabel}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-primary-border bg-primary-soft text-primary text-[10px] font-medium whitespace-nowrap"
                                >
                                    <BiCheckCircle className="text-[11px] shrink-0" />
                                    <span>{panelLabel}</span>
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Included Capabilities (Strictly Only Enabled Capabilities) */}
                {includedCapabilities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {includedCapabilities.map((cap) => (
                            <span
                                key={cap.label}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-surface-muted text-fg text-[10px] font-medium whitespace-nowrap"
                            >
                                {cap.icon}
                                <span>{cap.label}</span>
                            </span>
                        ))}
                    </div>
                )}

                {/* Curated Package Highlights (No Module Checklists or Module Counts) */}
                {packageHighlights.length > 0 && (
                    <ul className="space-y-1.5 pt-2 border-t border-border text-xs text-fg-muted">
                        {packageHighlights.map((highlight) => (
                            <li key={highlight} className="flex items-start gap-2 min-w-0">
                                <BiCheckCircle className="text-sm text-primary shrink-0 mt-0.5" />
                                <span className="leading-snug break-words">{highlight}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Footer CTA */}
            <div className="pt-5">
                {mode === 'select' ? (
                    isCurrentPlan ? (
                        <div className="w-full py-2.5 px-4 rounded-md font-medium text-xs text-center bg-surface-muted text-fg-muted border border-border">
                            {t('Current Plan')}
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={(e: any) => {
                                e.preventDefault();
                                if (onSelect) onSelect(pkg);
                            }}
                            className={`w-full text-xs cursor-pointer ${
                                isSelected || isPopular ? 'magic-btn-primary' : 'magic-btn-secondary'
                            }`}
                        >
                            <span>{selectLabel || (isSelected ? t('Selected Plan') : t('Select Plan'))}</span>
                        </button>
                    )
                ) : trialBlocked ? (
                    <div className="w-full py-2.5 px-4 rounded-md font-medium text-xs text-center bg-surface-muted text-fg-muted border border-border">
                        {t('Trial Already Used — Choose Paid Plan')}
                    </div>
                ) : isWishlisted ? (
                    <Link href="/creator/checkout" className="w-full magic-btn-primary text-xs">
                        <span>{t('Proceed to Check Out')} →</span>
                    </Link>
                ) : (
                    <button
                        type="button"
                        onClick={(e: any) => {
                            e.preventDefault();
                            if (onToggleWishlist) onToggleWishlist(pkg.id);
                        }}
                        disabled={wishlistLoading}
                        className={`w-full text-xs cursor-pointer ${
                            isPopular || hasTrial ? 'magic-btn-primary' : 'magic-btn-secondary'
                        }`}
                    >
                        {wishlistLoading ? (
                            <BiLoaderAlt className="animate-spin text-base" />
                        ) : (
                            <>
                                <BiHeart className="text-base" />
                                <span>{hasTrial ? t('Start Free Trial') : pkg.cta ? t(pkg.cta) : t('Select Plan')}</span>
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}
