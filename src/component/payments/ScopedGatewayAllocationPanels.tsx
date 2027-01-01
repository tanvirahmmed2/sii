'use client';

import React, { useState } from 'react';
import { FiHome, FiLayers, FiPlus, FiStar, FiTrash2 } from 'react-icons/fi';

interface ScopedGatewayAllocationPanelsProps {
  domain: string;
  apiBasePath: 'admin-panel' | 'officer';
  accounts: any[];
  assignments: any[];
  hostels: any[];
  departments: any[];
  funds: any[];
  websiteCurrency: string;
  onChanged: () => Promise<void> | void;
  onToast: (t: { type: 'success' | 'error'; text: string }) => void;
  t?: (key: string) => string;
}

const DEPT_PURPOSES = [
  { code: 'education_fees', label: 'Education / Tuition Fees' },
  { code: 'exam_fees', label: 'Examination Fees' },
  { code: 'admission_fees', label: 'Admission Fees' },
  { code: 'other_fees', label: 'Other / Misc Fees' },
  { code: 'all_fees', label: 'All Fees (Dept Default)' },
];

export default function ScopedGatewayAllocationPanels({
  domain,
  apiBasePath,
  accounts,
  assignments,
  hostels,
  departments,
  funds,
  websiteCurrency,
  onChanged,
  onToast,
  t = (k) => k,
}: ScopedGatewayAllocationPanelsProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Per-hostel inline selection state keyed by hostel.id
  const [hostelAccountById, setHostelAccountById] = useState<Record<string, string>>({});
  const [hostelFallbackById, setHostelFallbackById] = useState<Record<string, string>>({});
  const [hostelFundById, setHostelFundById] = useState<Record<string, string>>({});

  // Per-department inline selection state keyed by dept.id
  const [deptPurposeById, setDeptPurposeById] = useState<Record<string, string>>({});
  const [deptAccountById, setDeptAccountById] = useState<Record<string, string>>({});
  const [deptFallbackById, setDeptFallbackById] = useState<Record<string, string>>({});
  const [deptFundById, setDeptFundById] = useState<Record<string, string>>({});

  const activeAccounts = accounts.filter((a) => a.is_active);
  const endpoint = `/api/${domain}/${apiBasePath}/configure/payments`;

  const assignScoped = async (
    key: string,
    payload: {
      purpose: string;
      gatewayAccountId: number;
      fallbackGatewayAccountId?: number | null;
      fundId?: number | null;
      hostelId?: number | null;
      departmentId?: number | null;
      isPrimary?: boolean;
      title?: string;
    },
    onReset?: () => void
  ) => {
    setBusyKey(key);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ADD_PURPOSE_ASSIGNMENT',
          ...payload,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onToast({ type: 'success', text: t('Dedicated gateway route saved.') });
        onReset?.();
        await onChanged();
      } else {
        onToast({ type: 'error', text: data.error || t('Failed to assign dedicated gateway.') });
      }
    } catch {
      onToast({ type: 'error', text: t('Network error assigning gateway.') });
    } finally {
      setBusyKey(null);
    }
  };

  const setPrimaryRoute = async (key: string, assignmentId: number) => {
    setBusyKey(key);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'SET_PRIMARY_ROUTE', assignmentId }),
      });
      const data = await res.json();
      if (data.success) {
        onToast({ type: 'success', text: t('Primary gateway updated.') });
        await onChanged();
      } else {
        onToast({ type: 'error', text: data.error || t('Failed to update primary gateway.') });
      }
    } catch {
      onToast({ type: 'error', text: t('Network error updating primary gateway.') });
    } finally {
      setBusyKey(null);
    }
  };

  const removeRoute = async (key: string, assignmentId: number) => {
    setBusyKey(key);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REMOVE_PURPOSE_ASSIGNMENT', assignmentId }),
      });
      const data = await res.json();
      if (data.success) {
        onToast({ type: 'success', text: t('Dedicated gateway route removed.') });
        await onChanged();
      } else {
        onToast({ type: 'error', text: data.error || t('Failed to remove route.') });
      }
    } catch {
      onToast({ type: 'error', text: t('Network error removing route.') });
    } finally {
      setBusyKey(null);
    }
  };

  const renderRouteRow = (route: any, keyPrefix: string, showPurposeBadge = false) => {
    const busy = busyKey === `${keyPrefix}:${route.id}`;
    return (
      <div
        key={route.id}
        className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-bg-subtle border border-border text-xs"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-fg">
            <span className="truncate">{route.primary_account_name || route.account_name || `Account #${route.gateway_account_id}`}</span>
            {showPurposeBadge && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-surface border border-border text-fg-muted">
                {route.purpose}
              </span>
            )}
            {route.is_primary && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary inline-flex items-center gap-0.5">
                <FiStar className="w-2.5 h-2.5" />
                {t('Primary')}
              </span>
            )}
          </div>
          <div className="text-[10px] font-mono text-fg-subtle uppercase mt-0.5">
            {route.primary_gateway_code || route.gateway_code} • {route.primary_environment || 'sandbox'} • {route.primary_currency || websiteCurrency}
            {route.fallback_account_name ? ` • Fallback: ${route.fallback_account_name}` : ''}
            {route.fund_name ? ` • Fund: ${route.fund_name}` : ''}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {!route.is_primary && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setPrimaryRoute(`${keyPrefix}:${route.id}`, route.id)}
              className="px-2 py-1 rounded bg-surface border border-border hover:bg-surface-hover text-[11px] font-semibold text-fg cursor-pointer disabled:opacity-50"
            >
              {t('Set Primary')}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => removeRoute(`${keyPrefix}:${route.id}`, route.id)}
            className="px-2 py-1 rounded bg-secondary/10 border border-secondary/30 hover:bg-secondary/20 text-[11px] font-semibold text-secondary inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <FiTrash2 className="w-3 h-3" />
            {t('Remove')}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Per-Hostel Dedicated Gateway Allocation */}
      <div className="bg-surface rounded-xl border border-border p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
              <FiHome className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-fg">{t('Per-Hostel Gateway Allocation')}</h4>
              <p className="text-xs text-fg-subtle mt-0.5">
                {t('Assign a dedicated payment gateway account (and optional fund) to each hostel. When a hostel has its own gateway, students pay strictly through that hostel’s gateway.')}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-fg-subtle px-2.5 py-1 rounded-md bg-bg-subtle border border-border shrink-0">
            {hostels.length} {t('Hostels')}
          </span>
        </div>

        {hostels.length === 0 ? (
          <div className="p-4 rounded-lg border border-dashed border-border bg-bg-subtle text-xs text-fg-subtle">
            {t('No hostels found yet. Create hostels in the Hostels module to allocate separate gateways per hostel.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {hostels.map((h: any) => {
              const hKey = String(h.id);
              const hostelRoutes = assignments.filter(
                (a) =>
                  Number(a.hostel_id) === Number(h.id) &&
                  !a.department_id &&
                  !a.class_id &&
                  !a.session_id &&
                  !a.semester_id &&
                  !a.section_id &&
                  a.gateway_account_id
              );
              const selectedAcc = hostelAccountById[hKey] || '';
              const selectedFb = hostelFallbackById[hKey] || '';
              const selectedFund = hostelFundById[hKey] || '';
              const isBusy = busyKey === `hostel:${hKey}`;

              return (
                <div key={h.id} className="rounded-xl border border-border bg-surface p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="font-bold text-sm text-fg truncate">{h.name}</h5>
                      <p className="text-[11px] text-fg-subtle font-mono">
                        {[h.code, h.type].filter(Boolean).join(' • ') || `Hostel #${h.id}`}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        hostelRoutes.length > 0
                          ? 'bg-primary/15 text-primary'
                          : 'bg-surface-muted text-fg-subtle'
                      }`}
                    >
                      {hostelRoutes.length > 0 ? t('Dedicated') : t('Uses Default')}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {hostelRoutes.length === 0 ? (
                      <div className="p-2.5 rounded-lg bg-bg-subtle border border-dashed border-border text-[11px] text-fg-subtle">
                        {t('No hostel-specific gateway assigned. Uses default hostel_fees or universal route.')}
                      </div>
                    ) : (
                      hostelRoutes.map((route) => renderRouteRow(route, `hostel-row:${hKey}`, false))
                    )}
                  </div>

                  <div className="pt-2 border-t border-border space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={selectedAcc}
                        onChange={(e) => setHostelAccountById((p) => ({ ...p, [hKey]: e.target.value }))}
                        aria-label={`Primary gateway for ${h.name}`}
                        className="px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface text-fg"
                      >
                        <option value="">{t('Select Gateway Account...')}</option>
                        {activeAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.account_name} ({a.gateway_code} - {a.environment})
                          </option>
                        ))}
                      </select>
                      <select
                        value={selectedFb}
                        onChange={(e) => setHostelFallbackById((p) => ({ ...p, [hKey]: e.target.value }))}
                        aria-label={`Fallback gateway for ${h.name}`}
                        className="px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface text-fg"
                      >
                        <option value="">{t('Optional Fallback')}</option>
                        {activeAccounts
                          .filter((a) => String(a.id) !== selectedAcc)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.account_name} ({a.gateway_code})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      {funds.length > 0 && (
                        <select
                          value={selectedFund}
                          onChange={(e) => setHostelFundById((p) => ({ ...p, [hKey]: e.target.value }))}
                          aria-label={`Fund for ${h.name}`}
                          className="flex-1 px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface text-fg"
                        >
                          <option value="">{t('Auto-Match Fund')}</option>
                          {funds.map((f: any) => (
                            <option key={f.id} value={f.id}>
                              {f.name} ({f.code})
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        disabled={isBusy || !selectedAcc}
                        onClick={() =>
                          assignScoped(
                            `hostel:${hKey}`,
                            {
                              purpose: 'hostel_fees',
                              hostelId: Number(h.id),
                              gatewayAccountId: Number(selectedAcc),
                              fallbackGatewayAccountId: selectedFb ? Number(selectedFb) : null,
                              fundId: selectedFund ? Number(selectedFund) : null,
                              isPrimary: hostelRoutes.length === 0,
                              title: `Hostel Fees (${h.name})`,
                            },
                            () => {
                              setHostelAccountById((p) => ({ ...p, [hKey]: '' }));
                              setHostelFallbackById((p) => ({ ...p, [hKey]: '' }));
                              setHostelFundById((p) => ({ ...p, [hKey]: '' }));
                            }
                          )
                        }
                        className="px-3.5 py-1.5 bg-primary hover:bg-primary-dark text-light font-semibold rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ml-auto"
                      >
                        <FiPlus className="w-3.5 h-3.5" />
                        {isBusy ? t('Saving...') : t('Assign')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Per-Department Dedicated Gateway Allocation */}
      <div className="bg-surface rounded-xl border border-border p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
              <FiLayers className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-fg">{t('Per-Department Gateway Allocation')}</h4>
              <p className="text-xs text-fg-subtle mt-0.5">
                {t('Allocate separate gateways per department for tuition, exam, admission, other, or all fees. Students in a department with a dedicated route pay strictly through that department’s gateway.')}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-fg-subtle px-2.5 py-1 rounded-md bg-bg-subtle border border-border shrink-0">
            {departments.length} {t('Departments')}
          </span>
        </div>

        {departments.length === 0 ? (
          <div className="p-4 rounded-lg border border-dashed border-border bg-bg-subtle text-xs text-fg-subtle">
            {t('No departments found yet. Create departments to allocate separate fee gateways per department.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {departments.map((d: any) => {
              const dKey = String(d.id);
              const deptRoutes = assignments.filter(
                (a) =>
                  Number(a.department_id) === Number(d.id) &&
                  !a.hostel_id &&
                  !a.class_id &&
                  !a.session_id &&
                  !a.semester_id &&
                  !a.section_id &&
                  a.gateway_account_id
              );
              const selectedPurpose = deptPurposeById[dKey] || 'education_fees';
              const selectedAcc = deptAccountById[dKey] || '';
              const selectedFb = deptFallbackById[dKey] || '';
              const selectedFund = deptFundById[dKey] || '';
              const isBusy = busyKey === `dept:${dKey}`;
              const existingForPurpose = deptRoutes.filter((r) => r.purpose === selectedPurpose);

              return (
                <div key={d.id} className="rounded-xl border border-border bg-surface p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="font-bold text-sm text-fg truncate">{d.name}</h5>
                      <p className="text-[11px] text-fg-subtle font-mono">
                        {[d.code, d.short_name].filter(Boolean).join(' • ') || `Department #${d.id}`}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        deptRoutes.length > 0
                          ? 'bg-primary/15 text-primary'
                          : 'bg-surface-muted text-fg-subtle'
                      }`}
                    >
                      {deptRoutes.length > 0 ? `${deptRoutes.length} ${t('Dedicated')}` : t('Uses Default')}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {deptRoutes.length === 0 ? (
                      <div className="p-2.5 rounded-lg bg-bg-subtle border border-dashed border-border text-[11px] text-fg-subtle">
                        {t('No department-specific gateways assigned. Uses default fee purpose or universal route.')}
                      </div>
                    ) : (
                      deptRoutes.map((route) => renderRouteRow(route, `dept-row:${dKey}`, true))
                    )}
                  </div>

                  <div className="pt-2 border-t border-border space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={selectedPurpose}
                        onChange={(e) => setDeptPurposeById((p) => ({ ...p, [dKey]: e.target.value }))}
                        aria-label={`Fee purpose for ${d.name}`}
                        className="px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface text-fg"
                      >
                        {DEPT_PURPOSES.map((fp) => (
                          <option key={fp.code} value={fp.code}>
                            {fp.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={selectedAcc}
                        onChange={(e) => setDeptAccountById((p) => ({ ...p, [dKey]: e.target.value }))}
                        aria-label={`Primary gateway for ${d.name}`}
                        className="px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface text-fg"
                      >
                        <option value="">{t('Select Gateway Account...')}</option>
                        {activeAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.account_name} ({a.gateway_code} - {a.environment})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedFb}
                        onChange={(e) => setDeptFallbackById((p) => ({ ...p, [dKey]: e.target.value }))}
                        aria-label={`Fallback gateway for ${d.name}`}
                        className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface text-fg"
                      >
                        <option value="">{t('Optional Fallback')}</option>
                        {activeAccounts
                          .filter((a) => String(a.id) !== selectedAcc)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.account_name} ({a.gateway_code})
                            </option>
                          ))}
                      </select>
                      {funds.length > 0 && (
                        <select
                          value={selectedFund}
                          onChange={(e) => setDeptFundById((p) => ({ ...p, [dKey]: e.target.value }))}
                          aria-label={`Fund for ${d.name}`}
                          className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface text-fg"
                        >
                          <option value="">{t('Auto-Match Fund')}</option>
                          {funds.map((f: any) => (
                            <option key={f.id} value={f.id}>
                              {f.name} ({f.code})
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        disabled={isBusy || !selectedAcc}
                        onClick={() =>
                          assignScoped(
                            `dept:${dKey}`,
                            {
                              purpose: selectedPurpose,
                              departmentId: Number(d.id),
                              gatewayAccountId: Number(selectedAcc),
                              fallbackGatewayAccountId: selectedFb ? Number(selectedFb) : null,
                              fundId: selectedFund ? Number(selectedFund) : null,
                              isPrimary: existingForPurpose.length === 0,
                              title: `${DEPT_PURPOSES.find((x) => x.code === selectedPurpose)?.label || selectedPurpose} (${d.name})`,
                            },
                            () => {
                              setDeptAccountById((p) => ({ ...p, [dKey]: '' }));
                              setDeptFallbackById((p) => ({ ...p, [dKey]: '' }));
                              setDeptFundById((p) => ({ ...p, [dKey]: '' }));
                            }
                          )
                        }
                        className="px-3.5 py-1.5 bg-primary hover:bg-primary-dark text-light font-semibold rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ml-auto"
                      >
                        <FiPlus className="w-3.5 h-3.5" />
                        {isBusy ? t('Saving...') : t('Assign')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
