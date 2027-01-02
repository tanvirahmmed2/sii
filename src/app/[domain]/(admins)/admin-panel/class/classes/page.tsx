'use client';
import React, { useState, useEffect, useContext, useMemo, useCallback, useRef } from 'react';
import { sanitizeHtml } from 'src/lib/security/sanitizeHtml';
import dynamic from 'next/dynamic';
import axios from 'axios';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';

const TiptapEditor = dynamic(() => import('src/component/website/ui/TiptapEditor'), {
  ssr: false,
  loading: () => (
    <div className="h-44 w-full border border-border bg-bg-subtle flex items-center justify-center text-[12px] text-fg-muted">
      Loading editor...
    </div>
  ),
});

export default function ClassInformationPage() {
  const { t } = useTranslation('common');
  const { getApiEndpoint, tenantUrl } = useContext<any>(TenantWebsiteContext);
  const [classInfoList, setClassInfoList] = useState<any[]>([]);
  const [availableClasses, setAvailableClasses] = useState<any[]>([]);
  const [academicConfig, setAcademicConfig] = useState<any>(null);
  const [locked, setLocked] = useState<boolean>(false);
  const [permissions, setPermissions] = useState<any>({ canCreate: true, canEdit: true, canDelete: true });
  const [hasFetched, setHasFetched] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [formClassId, setFormClassId] = useState<string>('');
  const [formMotto, setFormMotto] = useState<string>('');
  const [formSummary, setFormSummary] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formExpectedCost, setFormExpectedCost] = useState<string>('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<any>(null);
  const editorSectionRef = useRef<HTMLFieldSetElement | null>(null);

  const apiEndpoint = useMemo(() => getApiEndpoint('admin-panel/class-information'), [getApiEndpoint]);

  const fetchData = useCallback(
    async (silent: boolean = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      try {
        const res = await axios.get(apiEndpoint);
        if (res.data?.success) {
          setClassInfoList(res.data.class_information || []);
          setAvailableClasses(res.data.available_classes || []);
          if (res.data.academicConfig) setAcademicConfig(res.data.academicConfig);
          if (res.data.locked !== undefined) setLocked(Boolean(res.data.locked));
          if (res.data.permissions) setPermissions(res.data.permissions);
        } else {
          if (res.data?.locked) setLocked(true);
          toast.error(res.data?.error || 'Failed to load class information.');
        }
      } catch (err: any) {
        if (err.response?.data?.locked) setLocked(true);
        toast.error(err.response?.data?.error || 'Failed to connect to class information server.');
      } finally {
        setHasFetched(true);
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiEndpoint]
  );

  useEffect(() => {
    const controller = new AbortController();
    const init = async () => {
      setLoading(true);
      try {
        const res = await axios.get(apiEndpoint, { signal: controller.signal });
        if (res.data?.success) {
          setClassInfoList(res.data.class_information || []);
          setAvailableClasses(res.data.available_classes || []);
          if (res.data.academicConfig) setAcademicConfig(res.data.academicConfig);
          if (res.data.locked !== undefined) setLocked(Boolean(res.data.locked));
          if (res.data.permissions) setPermissions(res.data.permissions);
        }
      } catch (err: any) {
        if (axios.isCancel(err) || err?.name === 'CanceledError' || err?.name === 'AbortError') return;
        if (err.response?.data?.locked) setLocked(true);
        toast.error(err.response?.data?.error || 'Failed to load class information.');
      } finally {
        if (!controller.signal.aborted) {
          setHasFetched(true);
          setLoading(false);
        }
      }
    };
    init();
    return () => controller.abort();
  }, [apiEndpoint]);

  const configuredClassIds = useMemo(() => {
    return new Set(classInfoList.map((item: any) => String(item.class_id)));
  }, [classInfoList]);

  const openCreateForm = () => {
    setFormMode('create');
    setEditingRecord(null);
    const firstUnconfigured = availableClasses.find((c: any) => !configuredClassIds.has(String(c.id)));
    setFormClassId(
      firstUnconfigured ? String(firstUnconfigured.id) : availableClasses[0] ? String(availableClasses[0].id) : ''
    );
    setFormMotto('');
    setFormSummary('');
    setFormDescription('');
    setFormExpectedCost('');
    setIsFormOpen(true);
    setTimeout(() => {
      editorSectionRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }, 50);
  };

  const openEditForm = (record: any) => {
    setFormMode('edit');
    setEditingRecord(record);
    setFormClassId(String(record.class_id));
    setFormMotto(record.motto || '');
    setFormSummary(record.summary || '');
    setFormDescription(record.description || '');
    setFormExpectedCost(
      record.expected_cost !== null && record.expected_cost !== undefined ? String(record.expected_cost) : ''
    );
    setIsFormOpen(true);
    setTimeout(() => {
      editorSectionRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }, 50);
  };

  const handleCloseForm = () => {
    if (submitting) return;
    setIsFormOpen(false);
    setEditingRecord(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formClassId) {
      toast.error('Please select an academic class.');
      return;
    }
    setSubmitting(true);
    const toastId = toast.loading(formMode === 'create' ? 'Saving class profile...' : 'Updating class profile...');
    try {
      const payload: any = {
        class_id: parseInt(formClassId, 10),
        motto: formMotto.trim(),
        summary: formSummary.trim(),
        description: formDescription,
        expected_cost: formExpectedCost !== '' ? parseFloat(formExpectedCost) || 0 : 0,
      };
      if (formMode === 'create') {
        const res = await axios.post(apiEndpoint, payload);
        if (res.data?.success) {
          toast.success(res.data.message || 'Class information profile created successfully!', { id: toastId });
          setIsFormOpen(false);
          await fetchData(true);
        } else {
          toast.error(res.data?.error || 'Failed to save class profile.', { id: toastId });
        }
      } else {
        const res = await axios.put(apiEndpoint, { ...payload, id: editingRecord?.id });
        if (res.data?.success) {
          toast.success(res.data.message || 'Class profile updated successfully!', { id: toastId });
          setIsFormOpen(false);
          await fetchData(true);
        } else {
          toast.error(res.data?.error || 'Failed to update class profile.', { id: toastId });
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'An unexpected error occurred while saving.', { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInlineDeleteConfirm = async (id: any) => {
    setDeletingId(id);
    const toastId = toast.loading('Removing class information record...');
    try {
      const res = await axios.delete(`${apiEndpoint}?id=${id}`);
      if (res.data?.success) {
        toast.success(res.data.message || 'Class information removed successfully.', { id: toastId });
        setDeleteConfirmId(null);
        if (editingRecord?.id === id) {
          setIsFormOpen(false);
          setEditingRecord(null);
        }
        await fetchData(true);
      } else {
        toast.error(res.data?.error || 'Failed to delete record.', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Error deleting class information.', { id: toastId });
    } finally {
      setDeletingId(null);
    }
  };

  const filteredList = useMemo(() => {
    return classInfoList.filter((item: any) => {
      if (selectedClassFilter !== 'all' && String(item.class_id) !== String(selectedClassFilter)) {
        return false;
      }
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        String(item.class_name || '').toLowerCase().includes(q) ||
        String(item.class_code || '').toLowerCase().includes(q) ||
        String(item.motto || '').toLowerCase().includes(q) ||
        String(item.summary || '').toLowerCase().includes(q) ||
        String(item.description || '').toLowerCase().includes(q)
      );
    });
  }, [classInfoList, selectedClassFilter, searchTerm]);

  const metrics = useMemo(() => {
    const totalProfiles = classInfoList.length;
    const totalClasses = availableClasses.length;
    const unconfigured = Math.max(0, totalClasses - totalProfiles);
    const totalCost = classInfoList.reduce((acc: number, c: any) => acc + (parseFloat(c.expected_cost) || 0), 0);
    const avgCost = totalProfiles > 0 ? Math.round(totalCost / totalProfiles) : 0;
    return { totalProfiles, totalClasses, unconfigured, avgCost };
  }, [classInfoList, availableClasses]);

  const classLabel = academicConfig?.labels?.class || 'Class';
  const isLocked = locked || Boolean(academicConfig && !academicConfig.use_class);

  if (loading && !hasFetched) {
    return (
      <div className="w-full border border-border bg-surface p-6 text-[13px] text-fg-muted">
        Loading {classLabel.toLowerCase()} information...
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="w-full border border-border bg-surface p-5 space-y-3 text-[13px]">
        <h1 className="text-[15px] font-bold text-fg pb-2 border-b border-border">
          {classLabel} {t('Information Disabled')}
        </h1>
        <p className="text-fg-muted">
          {t('The')} {classLabel} dimension is currently turned off in your institution&apos;s Education System settings.
        </p>
        <div>
          <Link
            href={tenantUrl('/admin-panel/config/system')}
            className="inline-block border border-primary bg-primary text-light px-3 py-1.5 text-[12px] font-medium hover:bg-primary-dark"
          >
            {t('Configure Education System')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-surface border border-border p-4 sm:p-5 space-y-4 text-[13px] text-fg">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
        <div>
          <h1 className="text-[16px] font-bold text-fg leading-tight">
            {classLabel} {t('Information & Profiles')}
          </h1>
          <p className="text-[12px] text-fg-muted mt-0.5">
            {t('Manage')} {classLabel.toLowerCase()} profiles, motto, executive overview, syllabus descriptions, and expected annual costs.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => fetchData(true)}
            disabled={refreshing || loading}
            className="border border-border bg-surface-muted text-fg px-3 py-1 text-[12px] font-medium hover:bg-surface-hover cursor-pointer disabled:opacity-60"
          >
            {refreshing ? 'Refreshing...' : t('Refresh')}
          </button>

          <Link
            href={tenantUrl('/classes')}
            target="_blank"
            className="border border-border bg-surface-muted text-fg px-3 py-1 text-[12px] font-medium hover:bg-surface-hover"
          >
            {t('Public')} {classLabel}
            {t('es')}
          </Link>

          {permissions.canCreate &&
            (!isFormOpen ? (
              <button
                type="button"
                onClick={openCreateForm}
                className="border border-primary bg-primary text-light px-3 py-1 text-[12px] font-medium hover:bg-primary-dark cursor-pointer"
              >
                + {t('Add')} {classLabel} {t('Profile')}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCloseForm}
                className="border border-border bg-surface-muted text-fg px-3 py-1 text-[12px] font-medium hover:bg-surface-hover cursor-pointer"
              >
                {t('Close Editor')}
              </button>
            ))}
        </div>
      </div>

      {/* 4-Column Flat Boxed Stat Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-border">
        <div className="border-r border-b border-border bg-bg-subtle px-3 py-2.5">
          <div className="text-[11px] font-semibold uppercase text-fg-muted">
            {classLabel} {t('Profiles')}
          </div>
          <div className="text-[20px] font-bold text-fg font-mono mt-0.5 leading-tight">
            {metrics.totalProfiles}
          </div>
          <div className="text-[11px] text-fg-subtle">
            {metrics.totalClasses > 0 ? Math.round((metrics.totalProfiles / metrics.totalClasses) * 100) : 0}%{' '}
            {t('documented')}
          </div>
        </div>

        <div className="border-r border-b border-border bg-bg-subtle px-3 py-2.5">
          <div className="text-[11px] font-semibold uppercase text-fg-muted">{t('Academic Levels')}</div>
          <div className="text-[20px] font-bold text-fg font-mono mt-0.5 leading-tight">
            {metrics.totalClasses}
          </div>
          <div className="text-[11px] text-fg-subtle">{t('Total Levels')}</div>
        </div>

        <div className="border-r border-b border-border bg-bg-subtle px-3 py-2.5">
          <div className="text-[11px] font-semibold uppercase text-fg-muted">{t('Avg. Annual Cost')}</div>
          <div className="text-[20px] font-bold text-secondary font-mono mt-0.5 leading-tight">
            ৳{metrics.avgCost.toLocaleString()}
          </div>
          <div className="text-[11px] text-fg-subtle">/ {t('yr')}</div>
        </div>

        <div className="border-r border-b border-border bg-bg-subtle px-3 py-2.5">
          <div className="text-[11px] font-semibold uppercase text-fg-muted">{t('Pending Profiles')}</div>
          <div className="text-[20px] font-bold text-primary font-mono mt-0.5 leading-tight">
            {metrics.unconfigured}
          </div>
          <div className="text-[11px] text-fg-subtle">{t('Pending')}</div>
        </div>
      </div>

      {/* Classic Fieldset / Legend Form */}
      {isFormOpen && (
        <fieldset ref={editorSectionRef} className="border border-border bg-bg-subtle p-4 space-y-3">
          <legend className="px-2.5 py-0.5 border border-border bg-surface-muted text-[12px] font-bold text-fg">
            {formMode === 'create'
              ? `Add Academic ${classLabel} Profile`
              : `Edit ${classLabel} Profile: ${editingRecord?.class_name || ''}`}
          </legend>

          <form onSubmit={handleSubmit} className="space-y-3 text-[13px]">
            <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-y-2 md:gap-x-3 items-start">
              <label className="text-[12px] font-semibold text-fg pt-1.5">
                {t('Academic')} {classLabel} <span className="text-primary">*</span>
              </label>
              <div>
                {formMode === 'create' ? (
                  <select
                    value={formClassId}
                    onChange={(e) => setFormClassId(e.target.value)}
                    required
                    className="w-full max-w-md border border-border bg-bg px-2.5 py-1.5 text-[13px] text-fg focus:outline-hidden focus:border-primary"
                  >
                    <option value="" disabled>
                      {t('Select an academic')} {classLabel.toLowerCase()}...
                    </option>
                    {availableClasses.map((c: any) => {
                      const isConfigured = configuredClassIds.has(String(c.id));
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.code ? `(${c.code})` : ''} {isConfigured ? '— [Profile Exists]' : '— [Ready]'}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <div className="w-full max-w-md border border-border bg-surface-muted px-2.5 py-1.5 text-[13px] text-fg flex items-center justify-between">
                    <span className="font-semibold">
                      {editingRecord?.class_name} {editingRecord?.class_code ? `(${editingRecord?.class_code})` : ''}
                    </span>
                    <span className="text-[11px] font-mono text-fg-muted">ID: {formClassId}</span>
                  </div>
                )}
              </div>

              <label className="text-[12px] font-semibold text-fg pt-1.5">
                {classLabel} {t('Motto')}
              </label>
              <input
                type="text"
                value={formMotto}
                onChange={(e) => setFormMotto(e.target.value)}
                maxLength={255}
                className="w-full max-w-md border border-border bg-bg px-2.5 py-1.5 text-[13px] text-fg placeholder:text-fg-subtle focus:outline-hidden focus:border-primary"
              />

              <label className="text-[12px] font-semibold text-fg pt-1.5">
                Expected Cost / Academic Year (৳)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formExpectedCost}
                onChange={(e) => setFormExpectedCost(e.target.value)}
                className="w-full max-w-xs border border-border bg-bg px-2.5 py-1.5 text-[13px] font-mono text-fg placeholder:text-fg-subtle focus:outline-hidden focus:border-primary"
              />

              <label className="text-[12px] font-semibold text-fg pt-1.5">
                {t('Executive Summary / Short Synopsis')}
              </label>
              <textarea
                rows={2}
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                className="w-full border border-border bg-bg px-2.5 py-1.5 text-[13px] text-fg placeholder:text-fg-subtle focus:outline-hidden focus:border-primary"
              />

              <label className="text-[12px] font-semibold text-fg pt-1.5">
                {t('Comprehensive Description & Syllabus')}
              </label>
              <div className="border border-border bg-surface">
                <TiptapEditor value={formDescription} onChange={(val: any) => setFormDescription(val)} minHeight="200px" />
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="border border-primary bg-primary text-light px-4 py-1.5 text-[12px] font-semibold hover:bg-primary-dark cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Saving...'
                  : formMode === 'create'
                  ? `Save ${classLabel} Profile`
                  : 'Update Profile'}
              </button>
              <button
                type="button"
                onClick={handleCloseForm}
                disabled={submitting}
                className="border border-border bg-surface text-fg px-4 py-1.5 text-[12px] font-medium hover:bg-surface-hover cursor-pointer"
              >
                {t('Cancel')}
              </button>
            </div>
          </form>
        </fieldset>
      )}

      {/* Filter & View Mode Toolbar */}
      <div className="border border-border bg-surface-muted px-3 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <label htmlFor="class-search" className="text-[12px] font-semibold text-fg">
            Search:
          </label>
          <input
            id="class-search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Filter ${classLabel.toLowerCase()} name, code, motto...`}
            className="w-full sm:w-64 border border-border bg-bg px-2.5 py-1 text-[12px] text-fg placeholder:text-fg-subtle focus:outline-hidden focus:border-primary"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="border border-border bg-surface px-2 py-1 text-[12px] text-fg-muted hover:bg-surface-hover cursor-pointer"
            >
              Clear
            </button>
          )}

          <select
            value={selectedClassFilter}
            onChange={(e) => setSelectedClassFilter(e.target.value)}
            className="border border-border bg-bg px-2.5 py-1 text-[12px] text-fg focus:outline-hidden focus:border-primary cursor-pointer"
          >
            <option value="all">
              {t('All Academic')} {classLabel}
              {t('es')}
            </option>
            {availableClasses.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.code ? `(${c.code})` : ''}
              </option>
            ))}
          </select>

          <span className="text-[11px] text-fg-muted font-mono">
            ({filteredList.length} / {classInfoList.length})
          </span>
        </div>

        <div className="flex items-center border border-border self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-2.5 py-1 text-[12px] cursor-pointer ${
              viewMode === 'table'
                ? 'bg-primary text-light font-semibold'
                : 'bg-surface text-fg hover:bg-surface-hover'
            }`}
          >
            {t('Table')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`px-2.5 py-1 text-[12px] border-l border-border cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-primary text-light font-semibold'
                : 'bg-surface text-fg hover:bg-surface-hover'
            }`}
          >
            {t('Cards')}
          </button>
        </div>
      </div>

      {/* Main Listing */}
      {loading ? (
        <div className="border border-border bg-bg-subtle p-6 text-center text-[12px] text-fg-muted">
          Loading records...
        </div>
      ) : filteredList.length === 0 ? (
        <div className="border border-border bg-bg-subtle p-8 text-center space-y-2">
          <div className="text-[13px] font-bold text-fg">
            {searchTerm || selectedClassFilter !== 'all'
              ? 'No Matching Profiles'
              : `No ${classLabel} Profiles Created Yet`}
          </div>
          <p className="text-[12px] text-fg-muted">
            {searchTerm || selectedClassFilter !== 'all'
              ? 'Try broadening your search term or clearing filters.'
              : 'Establish academic mottos, executive summaries, syllabus overviews, and expected annual cost.'}
          </p>
          {permissions.canCreate && !isFormOpen && (
            <div className="pt-1">
              <button
                type="button"
                onClick={openCreateForm}
                className="border border-primary bg-primary text-light px-3 py-1 text-[12px] font-medium hover:bg-primary-dark cursor-pointer"
              >
                + {t('Add First')} {classLabel} {t('Profile')}
              </button>
            </div>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-border text-left text-[12px]">
            <thead>
              <tr className="bg-surface-muted text-fg font-bold">
                <th className="border border-border px-[10px] py-[6px] whitespace-nowrap">
                  {classLabel} {t('Level')}
                </th>
                <th className="border border-border px-[10px] py-[6px] whitespace-nowrap">Code</th>
                <th className="border border-border px-[10px] py-[6px]">{t('Motto')}</th>
                <th className="border border-border px-[10px] py-[6px] whitespace-nowrap text-right">
                  {t('Expected Cost')}
                </th>
                <th className="border border-border px-[10px] py-[6px]">{t('Executive Summary')}</th>
                <th className="border border-border px-[10px] py-[6px] whitespace-nowrap">{t('Description')}</th>
                <th className="border border-border px-[10px] py-[6px] whitespace-nowrap text-right">
                  {t('Actions')}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredList.map((item: any, idx: number) => {
                const isEditing = editingRecord?.id === item.id;
                return (
                  <tr
                    key={item.id}
                    className={
                      isEditing
                        ? 'bg-primary-soft'
                        : idx % 2 === 1
                        ? 'bg-bg-subtle'
                        : 'bg-surface'
                    }
                  >
                    <td className="border border-border px-[10px] py-[6px] font-semibold text-fg whitespace-nowrap">
                      {item.class_name}
                      {item.max_seats ? (
                        <span className="ml-2 text-[11px] font-normal text-fg-subtle">
                          ({item.max_seats} seats)
                        </span>
                      ) : null}
                    </td>
                    <td className="border border-border px-[10px] py-[6px] font-mono text-fg-muted whitespace-nowrap">
                      {item.class_code || `CLS-${item.class_id}`}
                    </td>
                    <td className="border border-border px-[10px] py-[6px] text-fg-muted max-w-xs">
                      {item.motto ? (
                        <span className="italic line-clamp-1">“{item.motto}”</span>
                      ) : (
                        <span className="text-fg-subtle">—</span>
                      )}
                    </td>
                    <td className="border border-border px-[10px] py-[6px] text-right font-mono font-semibold text-fg whitespace-nowrap">
                      ৳{parseFloat(item.expected_cost || 0).toLocaleString()}
                    </td>
                    <td className="border border-border px-[10px] py-[6px] text-fg-muted max-w-sm">
                      <p className="line-clamp-2">{item.summary || '—'}</p>
                    </td>
                    <td className="border border-border px-[10px] py-[6px] whitespace-nowrap">
                      {item.description ? (
                        <span className="text-secondary font-medium">{t('Formatted')}</span>
                      ) : (
                        <span className="text-fg-subtle">{t('None')}</span>
                      )}
                    </td>
                    <td className="border border-border px-[10px] py-[6px] text-right whitespace-nowrap">
                      {deleteConfirmId === item.id ? (
                        <span className="inline-flex items-center gap-1.5 text-[12px]">
                          <span className="text-primary font-semibold">{t('Delete?')}</span>
                          <button
                            type="button"
                            onClick={() => handleInlineDeleteConfirm(item.id)}
                            disabled={deletingId === item.id}
                            className="border border-primary bg-primary text-light px-2 py-0.5 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {deletingId === item.id ? 'Deleting...' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            disabled={deletingId === item.id}
                            className="border border-border bg-surface text-fg px-2 py-0.5 text-[11px] cursor-pointer"
                          >
                            {t('Cancel')}
                          </button>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <Link
                            href={tenantUrl(`/classes/${item.class_code || item.class_id}`)}
                            target="_blank"
                            className="text-fg-muted hover:text-fg hover:underline"
                          >
                            {t('View')}
                          </Link>
                          {permissions.canEdit && (
                            <>
                              <span className="text-border">|</span>
                              <button
                                type="button"
                                onClick={() => openEditForm(item)}
                                className="text-primary hover:underline cursor-pointer"
                              >
                                {t('Edit')}
                              </button>
                            </>
                          )}
                          {permissions.canDelete && (
                            <>
                              <span className="text-border">|</span>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(item.id)}
                                className="text-primary hover:underline cursor-pointer"
                              >
                                {t('Delete')}
                              </button>
                            </>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredList.map((item: any) => (
            <div
              key={item.id}
              className={`border bg-surface flex flex-col justify-between ${
                editingRecord?.id === item.id ? 'border-primary' : 'border-border'
              }`}
            >
              <div>
                <div className="px-3 py-2 border-b border-border bg-surface-muted flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-fg-muted">
                      {item.class_code || `CLS-${item.class_id}`}
                      {item.max_seats ? ` • Cap: ${item.max_seats}` : ''}
                    </div>
                    <h3 className="text-[13px] font-bold text-fg">{item.class_name}</h3>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-[10px] uppercase text-fg-muted">{t('Annual Cost')}</div>
                    <div className="text-[13px] font-bold text-fg">
                      ৳{parseFloat(item.expected_cost || 0).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="p-3 space-y-2 text-[12px] text-fg-muted">
                  {item.motto ? (
                    <div className="border-l-2 border-secondary pl-2 italic text-fg">“{item.motto}”</div>
                  ) : (
                    <div className="italic text-fg-subtle">{t('No motto defined yet')}</div>
                  )}

                  {item.summary ? (
                    <p className="line-clamp-3 leading-snug">{item.summary}</p>
                  ) : null}

                  {item.description ? (
                    <div className="pt-2 border-t border-border">
                      <div className="text-[10px] font-bold uppercase text-fg-muted mb-0.5">
                        Description / Syllabus
                      </div>
                      <div
                        className="line-clamp-3 text-[12px] leading-snug prose dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.description) }}
                      />
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-border text-[11px] italic text-fg-subtle">
                      {t('Detailed syllabus description not configured')}
                    </div>
                  )}
                </div>
              </div>

              {deleteConfirmId === item.id ? (
                <div className="px-3 py-2 border-t border-primary-border bg-primary-soft flex items-center justify-between text-[12px]">
                  <span className="text-primary font-semibold">{t('Confirm deletion?')}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleInlineDeleteConfirm(item.id)}
                      disabled={deletingId === item.id}
                      className="border border-primary bg-primary text-light px-2 py-0.5 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {t('Confirm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(null)}
                      disabled={deletingId === item.id}
                      className="border border-border bg-surface text-fg px-2 py-0.5 text-[11px] cursor-pointer"
                    >
                      {t('Cancel')}
                    </button>
                  </span>
                </div>
              ) : (
                <div className="px-3 py-2 border-t border-border bg-bg-subtle flex items-center justify-between text-[12px]">
                  <span className="text-[11px] text-fg-subtle">
                    {item.created_by_admin_name ? `${t('By')}: ${item.created_by_admin_name}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Link
                      href={tenantUrl(`/classes/${item.class_code || item.class_id}`)}
                      target="_blank"
                      className="text-fg-muted hover:text-fg hover:underline"
                    >
                      {t('View')}
                    </Link>
                    {permissions.canEdit && (
                      <>
                        <span className="text-border">|</span>
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="text-primary hover:underline cursor-pointer"
                        >
                          {t('Edit')}
                        </button>
                      </>
                    )}
                    {permissions.canDelete && (
                      <>
                        <span className="text-border">|</span>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="text-primary hover:underline cursor-pointer"
                        >
                          {t('Delete')}
                        </button>
                      </>
                    )}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
