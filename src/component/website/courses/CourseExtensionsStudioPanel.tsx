'use client';

import React, { useCallback, useContext, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';

export type CourseExtensionTab =
  | 'assignments'
  | 'announcements'
  | 'reviews'
  | 'attendance'
  | 'certificates';

interface Props {
  apiBasePath: 'teacher/courses' | 'admin-panel/courses';
  courseId: string;
  activeTab: CourseExtensionTab;
  contents: any[];
  enrollments: any[];
}

export default function CourseExtensionsStudioPanel({
  apiBasePath,
  courseId,
  activeTab,
  contents,
  enrollments,
}: Props) {
  const { getApiEndpoint, tenantUrl } = useContext<any>(TenantWebsiteContext);
  const isAdmin = apiBasePath === 'admin-panel/courses';
  const extBase = `${apiBasePath}/extensions`;

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewSummary, setReviewSummary] = useState({ avg_rating: 0, review_count: 0 });
  const [attendance, setAttendance] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);

  const [asgForm, setAsgForm] = useState({
    title: '',
    description: '',
    content_id: '',
    due_date: '',
    max_marks: '100',
    pdf_url: '',
  });
  const [gradeDrafts, setGradeDrafts] = useState<Record<number, { marks: string; feedback: string; status: string }>>({});
  const [annForm, setAnnForm] = useState({ title: '', message: '', is_pinned: false });
  const [certEnrollmentId, setCertEnrollmentId] = useState('');

  const loadData = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const res = await fetch(getApiEndpoint(`${extBase}?courseId=${encodeURIComponent(courseId)}`));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load course extensions');
      setAssignments(data.assignments || []);
      setSubmissions(data.submissions || []);
      setAnnouncements(data.announcements || []);
      setReviews(data.reviews || []);
      setReviewSummary(data.review_summary || { avg_rating: 0, review_count: 0 });
      setAttendance(data.attendance || []);
      setCertificates(data.certificates || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load tab data');
    } finally {
      setLoading(false);
    }
  }, [courseId, extBase, getApiEndpoint]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-border bg-surface text-xs text-fg focus:outline-hidden focus:ring-1 focus:ring-primary';

  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgForm.title.trim()) return toast.error('Assignment title required');
    setSaving(true);
    try {
      const res = await fetch(getApiEndpoint(extBase), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'assignment',
          course_id: Number(courseId),
          title: asgForm.title.trim(),
          description: asgForm.description.trim() || null,
          content_id: asgForm.content_id ? Number(asgForm.content_id) : null,
          due_date: asgForm.due_date || null,
          max_marks: Number(asgForm.max_marks || 100),
          pdf_url: asgForm.pdf_url.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create assignment');
      toast.success('Assignment created');
      setAsgForm({ title: '', description: '', content_id: '', due_date: '', max_marks: '100', pdf_url: '' });
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const gradeSubmission = async (sub: any) => {
    const draft = gradeDrafts[sub.id] || {
      marks: sub.marks_obtained ?? '',
      feedback: sub.feedback ?? '',
      status: sub.status || 'graded',
    };
    setSaving(true);
    try {
      const res = await fetch(getApiEndpoint(extBase), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'grade_submission',
          course_id: Number(courseId),
          id: sub.id,
          marks_obtained: draft.marks === '' ? null : Number(draft.marks),
          feedback: draft.feedback,
          status: draft.status || 'graded',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save grade');
      toast.success('Submission graded');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const createAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annForm.title.trim() || !annForm.message.trim()) return toast.error('Title and message required');
    setSaving(true);
    try {
      const res = await fetch(getApiEndpoint(extBase), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'announcement',
          course_id: Number(courseId),
          title: annForm.title.trim(),
          message: annForm.message.trim(),
          is_pinned: annForm.is_pinned,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post announcement');
      toast.success('Announcement posted');
      setAnnForm({ title: '', message: '', is_pinned: false });
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (entity: string, id: number) => {
    try {
      const qs = isAdmin
        ? `entity=${entity}&id=${id}`
        : `entity=${entity}&id=${id}&courseId=${encodeURIComponent(courseId)}`;
      const res = await fetch(getApiEndpoint(`${extBase}?${qs}`), { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      toast.success('Deleted');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const toggleReview = async (review: any) => {
    try {
      const res = await fetch(getApiEndpoint(extBase), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'review', id: review.id, is_approved: !review.is_approved }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Moderation failed');
      toast.success(!review.is_approved ? 'Review approved' : 'Review hidden');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const issueCertificate = async () => {
    if (!certEnrollmentId) return toast.error('Select an enrolled learner first');
    setSaving(true);
    try {
      const res = await fetch(getApiEndpoint(extBase), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'certificate',
          course_id: Number(courseId),
          enrollment_id: Number(certEnrollmentId),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Certificate issuance failed');
      toast.success(data.duplicate ? 'Active certificate already exists' : `Issued ${data.certificate.certificate_no}`);
      setCertEnrollmentId('');
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleCertificateStatus = async (cert: any) => {
    const nextStatus = cert.status === 'issued' ? 'revoked' : 'issued';
    try {
      const res = await fetch(getApiEndpoint(extBase), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'certificate', id: cert.id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      toast.success(`Certificate ${nextStatus}`);
      loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="bg-surface border border-border rounded-xl p-8 text-center text-xs text-fg-subtle">
        Loading...
      </div>
    );
  }

  if (activeTab === 'assignments') {
    return (
      <div className="space-y-5">
        <form onSubmit={createAssignment} className="bg-surface border border-border rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-fg">Create Assignment</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input value={asgForm.title} onChange={(e) => setAsgForm((p) => ({ ...p, title: e.target.value }))} placeholder="Assignment title" className={inputCls} required />
            <select value={asgForm.content_id} onChange={(e) => setAsgForm((p) => ({ ...p, content_id: e.target.value }))} className={inputCls}>
              <option value="">Linked lesson (optional)</option>
              {contents.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <input type="datetime-local" value={asgForm.due_date} onChange={(e) => setAsgForm((p) => ({ ...p, due_date: e.target.value }))} className={inputCls} />
            <input type="number" min={1} value={asgForm.max_marks} onChange={(e) => setAsgForm((p) => ({ ...p, max_marks: e.target.value }))} placeholder="Max marks" className={inputCls} />
          </div>
          <textarea value={asgForm.description} onChange={(e) => setAsgForm((p) => ({ ...p, description: e.target.value }))} rows={2} placeholder="Instructions..." className={inputCls} />
          <div className="flex flex-col sm:flex-row gap-3">
            <input value={asgForm.pdf_url} onChange={(e) => setAsgForm((p) => ({ ...p, pdf_url: e.target.value }))} placeholder="Attachment PDF URL (optional)" className={inputCls} />
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-light text-xs font-semibold shrink-0 disabled:opacity-50 cursor-pointer">
              + Add Assignment
            </button>
          </div>
        </form>

        <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-fg">Assignments ({assignments.length})</h3>
          {assignments.length === 0 ? (
            <p className="text-xs text-fg-subtle">No assignments created yet.</p>
          ) : (
            <div className="space-y-2">
              {assignments.map((a) => (
                <div key={a.id} className="p-3 rounded-lg border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-fg">{a.title}</div>
                    <div className="text-[11px] text-fg-subtle">
                      Max {a.max_marks} marks • {a.submission_count || 0} submissions
                      {a.due_date ? ` • Due ${new Date(a.due_date).toLocaleString()}` : ''}
                    </div>
                  </div>
                  <button type="button" onClick={() => deleteItem('assignment', a.id)} className="px-2.5 py-1 rounded border border-border text-[11px] text-secondary hover:bg-surface-hover cursor-pointer">
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-fg">Learner Submissions & Grading ({submissions.length})</h3>
          {submissions.length === 0 ? (
            <p className="text-xs text-fg-subtle">No learner submissions yet.</p>
          ) : (
            <div className="space-y-3">
              {submissions.map((s) => {
                const draft = gradeDrafts[s.id] || {
                  marks: s.marks_obtained !== null && s.marks_obtained !== undefined ? String(s.marks_obtained) : '',
                  feedback: s.feedback || '',
                  status: s.status || 'graded',
                };
                return (
                  <div key={s.id} className="p-3.5 rounded-lg border border-border space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-fg">{s.learner_name}</span>
                        <span className="text-fg-subtle ml-2">{s.assignment_title}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-surface-muted text-[10px] font-semibold uppercase">{s.status}</span>
                    </div>
                    {s.submission_text && <p className="text-xs text-fg-muted whitespace-pre-wrap">{s.submission_text}</p>}
                    {s.file_url && (
                      <a href={s.file_url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline">
                        Open Submitted File ↗
                      </a>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-border">
                      <input type="number" min={0} max={Number(s.max_marks || 100)} value={draft.marks} onChange={(e) => setGradeDrafts((p) => ({ ...p, [s.id]: { ...draft, marks: e.target.value } }))} placeholder={`Marks / ${s.max_marks}`} className={inputCls} />
                      <select value={draft.status} onChange={(e) => setGradeDrafts((p) => ({ ...p, [s.id]: { ...draft, status: e.target.value } }))} className={inputCls}>
                        <option value="graded">Graded</option>
                        <option value="resubmit">Resubmit</option>
                        <option value="submitted">Submitted</option>
                        <option value="late">Late</option>
                      </select>
                      <input value={draft.feedback} onChange={(e) => setGradeDrafts((p) => ({ ...p, [s.id]: { ...draft, feedback: e.target.value } }))} placeholder="Feedback note" className={inputCls} />
                      <button type="button" onClick={() => gradeSubmission(s)} disabled={saving} className="px-3 py-2 rounded-lg bg-primary text-light text-xs font-semibold cursor-pointer disabled:opacity-50">
                        Save Grade
                      </button>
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

  if (activeTab === 'announcements') {
    return (
      <div className="space-y-5">
        <form onSubmit={createAnnouncement} className="bg-surface border border-border rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-fg">Post Course Announcement</h3>
          <input value={annForm.title} onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))} placeholder="Announcement title" className={inputCls} required />
          <textarea value={annForm.message} onChange={(e) => setAnnForm((p) => ({ ...p, message: e.target.value }))} rows={3} placeholder="Write announcement for enrolled learners..." className={inputCls} required />
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs text-fg-muted">
              <input type="checkbox" checked={annForm.is_pinned} onChange={(e) => setAnnForm((p) => ({ ...p, is_pinned: e.target.checked }))} />
              Pin to top
            </label>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-light text-xs font-semibold cursor-pointer disabled:opacity-50">
              Publish Announcement
            </button>
          </div>
        </form>

        <div className="bg-surface border border-border rounded-xl p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-fg">Announcements ({announcements.length})</h3>
          {announcements.length === 0 ? (
            <p className="text-xs text-fg-subtle">No announcements posted yet.</p>
          ) : (
            announcements.map((ann) => (
              <div key={ann.id} className="p-3.5 rounded-lg border border-border flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-fg">{ann.title}</span>
                    {ann.is_pinned && <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-semibold">Pinned</span>}
                    <span className="text-[10px] uppercase text-fg-subtle">{ann.created_by_type}</span>
                  </div>
                  <p className="text-xs text-fg-muted whitespace-pre-wrap">{ann.message}</p>
                </div>
                <button type="button" onClick={() => deleteItem('announcement', ann.id)} className="px-2.5 py-1 rounded border border-border text-[11px] text-secondary hover:bg-surface-hover cursor-pointer">
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'reviews') {
    return (
      <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-fg">Course Reviews ({reviews.length})</h3>
          <span className="text-xs font-semibold text-primary">
            Avg Rating: {reviewSummary.avg_rating} / 5 ({reviewSummary.review_count} approved)
          </span>
        </div>
        {reviews.length === 0 ? (
          <p className="text-xs text-fg-subtle">No reviews submitted yet.</p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((r) => (
              <div key={r.id} className="p-3.5 rounded-lg border border-border flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-fg">{r.learner_name}</span>
                    <span className="font-semibold text-primary">{'★'.repeat(Number(r.rating || 0))}{'☆'.repeat(Math.max(0, 5 - Number(r.rating || 0)))}</span>
                    <span className="text-[10px] uppercase text-fg-subtle">{r.is_approved ? 'Approved' : 'Hidden'}</span>
                  </div>
                  {r.review_text && <p className="text-xs text-fg-muted mt-1">{r.review_text}</p>}
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => toggleReview(r)} className="px-2.5 py-1 rounded border border-border text-[11px] font-semibold cursor-pointer">
                      {r.is_approved ? 'Hide' : 'Approve'}
                    </button>
                    <button type="button" onClick={() => deleteItem('review', r.id)} className="px-2.5 py-1 rounded border border-border text-[11px] text-secondary cursor-pointer">
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'attendance') {
    return (
      <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-fg">Live Class Attendance ({attendance.length})</h3>
        {attendance.length === 0 ? (
          <p className="text-xs text-fg-subtle">No live class attendance recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase text-fg-subtle">
                  <th className="py-2 pr-3">Learner</th>
                  <th className="py-2 pr-3">Session / Period</th>
                  <th className="py-2 pr-3">Joined</th>
                  <th className="py-2 pr-3">Left</th>
                  <th className="py-2 text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {attendance.map((att) => (
                  <tr key={att.id}>
                    <td className="py-2 pr-3 font-semibold text-fg">{att.learner_name}</td>
                    <td className="py-2 pr-3 text-fg-muted">{att.period_title || att.live_class_title || 'Course Live Class'}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{att.joined_at ? new Date(att.joined_at).toLocaleString() : '-'}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{att.left_at ? new Date(att.left_at).toLocaleString() : 'In Session'}</td>
                    <td className="py-2 text-right font-mono">{Math.round(Number(att.duration_seconds || 0) / 60)} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // Certificates tab
  return (
    <div className="space-y-5">
      {isAdmin && (
        <div className="bg-surface border border-border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <select value={certEnrollmentId} onChange={(e) => setCertEnrollmentId(e.target.value)} className={inputCls}>
            <option value="">Select enrolled learner to issue certificate...</option>
            {enrollments.filter((e) => ['active', 'completed'].includes(e.status)).map((e) => (
              <option key={e.id} value={e.id}>
                {e.learner_name} ({e.progress_percent || 0}% complete • {e.status})
              </option>
            ))}
          </select>
          <button type="button" onClick={issueCertificate} disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-light text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50">
            Issue Certificate
          </button>
        </div>
      )}

      <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-fg">Issued Course Certificates ({certificates.length})</h3>
        {certificates.length === 0 ? (
          <p className="text-xs text-fg-subtle">No certificates issued for this course yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase text-fg-subtle">
                  <th className="py-2 pr-3">Certificate No</th>
                  <th className="py-2 pr-3">Learner</th>
                  <th className="py-2 pr-3">Issue Date</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {certificates.map((cert) => (
                  <tr key={cert.id}>
                    <td className="py-2 pr-3 font-mono font-bold text-primary">{cert.certificate_no}</td>
                    <td className="py-2 pr-3 text-fg">{cert.learner_name}</td>
                    <td className="py-2 pr-3 font-mono">{cert.issue_date ? String(cert.issue_date).slice(0, 10) : '-'}</td>
                    <td className="py-2 pr-3 uppercase text-[10px] font-semibold">{cert.status}</td>
                    <td className="py-2 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}${tenantUrl(`/api/home/courses/certificates/verify?certificate_no=${encodeURIComponent(cert.certificate_no)}`)}`;
                          navigator.clipboard.writeText(url);
                          toast.success('Verification URL copied');
                        }}
                        className="px-2 py-1 rounded border border-border text-[11px] cursor-pointer"
                      >
                        Copy Verify
                      </button>
                      {isAdmin && (
                        <button type="button" onClick={() => toggleCertificateStatus(cert)} className="px-2 py-1 rounded border border-border text-[11px] text-secondary cursor-pointer">
                          {cert.status === 'issued' ? 'Revoke' : 'Restore'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
