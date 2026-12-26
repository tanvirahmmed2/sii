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
} from 'react-icons/bi';
import useTranslation from 'next-translate/useTranslation';
import {
    formatPackageLimitCount,
    formatPackageStorage,
    isUnlimitedLimit,
} from 'src/lib/packages/formatPackage';
import { getPackageMonthlyRate } from 'src/lib/paystation/currencies';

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
    const trialBlocked = Boolean(pkg.is_trial) && Boolean(trialUsed);

    const computedMonthlyRate =
        Number.isFinite(Number(postTrialPrice)) && Number(postTrialPrice) > 0
            ? Number(postTrialPrice)
            : Number(getPackageMonthlyRate(pkg, upperCurrency) || 0);
    const displayPrice =
        Number.isFinite(Number(price)) && Number(price) > 0
            ? Number(price)
            : isYearly
              ? computedMonthlyRate * 12
              : computedMonthlyRate;
    const isPureFreeTrial = hasTrial && computedMonthlyRate <= 0;

    const maxStudents = pkg.max_students ?? pkg.maxStudents;
    const maxTeachers = pkg.max_teachers ?? pkg.maxTeachers;
    const maxAdmins = pkg.max_admins ?? pkg.maxAdmins;
    const maxOfficers = pkg.max_officers ?? pkg.maxOfficers ?? 10;
    const maxStorageMb = pkg.max_storage_mb ?? pkg.maxStorageMb;
    const maxCourses = pkg.max_courses ?? pkg.maxCourses ?? 0;
    const maxWebsites = pkg.max_websites ?? pkg.maxWebsites ?? 1;
    const smsAllowed = pkg.is_sms_allowed !== false;
    const smsLimit = pkg.sms_credits_per_month ?? pkg.monthly_sms_limit ?? 200;
    const emailLimit = pkg.email_credits_per_month ?? pkg.monthly_mail_limit ?? 1000;
    const gracePeriod = Number(pkg.grace_period ?? pkg.gracePeriod ?? 0);
    const storageDisplay = formatPackageStorage(maxStorageMb);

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
                        {gracePeriod > 0 && (
                            <span className="magic-pill text-[10px] uppercase tracking-wider tabular-nums">
                                <BiTime className="text-xs" />
                                <span>{t('{{days}}d Grace', { days: gracePeriod })}</span>
                            </span>
                        )}
                    </div>

                    {summaryText && (
                        <p className="text-xs text-fg-muted mt-1 leading-relaxed line-clamp-2">
                            {summaryText}
                        </p>
                    )}
                </div>

                {/* Pricing & Trial Post-Trial Transparency */}
                <div className="pt-3 border-t border-border space-y-1.5">
                    {hasTrial ? (
                        <>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-3xl font-semibold text-fg font-mono tracking-tight tabular-nums">
                                    {t('Free')}
                                </span>
                                <span className="text-xs text-fg-muted font-medium">
                                    / {trialDays} {t('days')}
                                </span>
                            </div>
                            <p className="text-xs font-semibold text-primary leading-snug">
                                {isPureFreeTrial
                                    ? t('One-time {{days}}-day free trial. Upgrade to any paid plan afterward.', { days: trialDays })
                                    : isYearly
                                      ? t('Then {{symbol}}{{price}} / year after {{days}}-day trial', {
                                            symbol,
                                            price: displayPrice.toLocaleString(),
                                            days: trialDays,
                                        })
                                      : t('Then {{symbol}}{{price}} / month after {{days}}-day trial', {
                                            symbol,
                                            price: computedMonthlyRate.toLocaleString(),
                                            days: trialDays,
                                        })}
                            </p>
                        </>
                    ) : (
                        <>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-3xl font-semibold text-fg font-mono tracking-tight tabular-nums">
                                    {`${symbol}${displayPrice.toLocaleString()}`}
                                </span>
                                <span className="text-xs text-fg-muted font-medium">
                                    {isYearly ? t('/year') : t('/month')}
                                </span>
                            </div>
                            <p className="text-[11px] text-fg-subtle">
                                {isYearly
                                    ? t('Billed annually with full plan access')
                                    : t('Billed monthly, cancel anytime')}
                            </p>
                        </>
                    )}
                </div>

                {/* Core Quotas Grid (No Modules Checklist) */}
                <div className="grid grid-cols-2 gap-2 text-[11px] sm:text-xs">
                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiMessageDetail className="text-sm text-primary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('SMS Credits')}</span>
                            <span className="font-semibold text-fg block truncate tabular-nums">
                                {!smsAllowed
                                    ? t('Not Included')
                                    : `${formatPackageLimitCount(smsLimit, 'SMS')} ${t('/ month')}`}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiEnvelope className="text-sm text-primary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('Email Credits')}</span>
                            <span className="font-semibold text-fg block truncate tabular-nums">
                                {`${formatPackageLimitCount(emailLimit, 'Emails')} ${t('/ month')}`}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiUser className="text-sm text-secondary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('Students')}</span>
                            <span className="font-medium text-fg block truncate tabular-nums">
                                {formatPackageLimitCount(maxStudents)}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiIdCard className="text-sm text-secondary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('Teachers')}</span>
                            <span className="font-medium text-fg block truncate tabular-nums">
                                {formatPackageLimitCount(maxTeachers)}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiGroup className="text-sm text-secondary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('Admins / Staff')}</span>
                            <span className="font-medium text-fg block truncate tabular-nums">
                                {formatPackageLimitCount(maxAdmins)} / {formatPackageLimitCount(maxOfficers)}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiCloud className="text-sm text-secondary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('Storage')}</span>
                            <span className="font-medium text-fg block truncate tabular-nums">
                                {storageDisplay}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiBookOpen className="text-sm text-secondary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('Courses')}</span>
                            <span className="font-medium text-fg block truncate tabular-nums">
                                {pkg.is_course_allowed
                                    ? formatPackageLimitCount(maxCourses)
                                    : t('Not Included')}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 p-2 rounded-md bg-surface-muted border border-border min-w-0">
                        <BiGlobe className="text-sm text-secondary shrink-0" />
                        <div className="min-w-0">
                            <span className="block text-[10px] text-fg-subtle uppercase">{t('Websites')}</span>
                            <span className="font-medium text-fg block truncate tabular-nums">
                                {isUnlimitedLimit(maxWebsites)
                                    ? t('Unlimited')
                                    : `${Number(maxWebsites)} ${Number(maxWebsites) === 1 ? t('Website') : t('Websites')}`}
                            </span>
                        </div>
                    </div>
                </div>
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
