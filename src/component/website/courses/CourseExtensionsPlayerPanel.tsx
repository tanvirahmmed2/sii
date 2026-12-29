'use client';

import React, { useCallback, useContext, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';

interface Props {
  courseId: string;
  apiEndpoint: string;
}

export default function CourseExtensionsPlayerPanel({ courseId, apiEndpoint }: Props) {
  const { getApiEndpoint } = useContext<any>(TenantWebsiteContext);
  const extEndpoint = `${apiEndpoint}/extensions`;

  const [tab, setTab] = useState<'assignments' | 'announcements' | 'reviews' | 'certificates'>('assignments');
  const [assignments, setAssignments] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewSummary, setReviewSummary] = useState({ avg_rating: 0, review_count: 0 });
  const [certificates, setCertificates] = useState<any[]>([]);

  const [drafts, setDrafts] = useState<Record<number, { text: string; fileUrl: string }>>({});
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadExt = useCallback(async () => {
    try {
      const res = await fetch(getApiEndpoint(`${extEndpoint}?courseId=${encodeURIComponent(courseId)}`));
      const data = await res.json();
      if (!res.ok) return;
      setAssignments(data.assignments || []);
      setAnnouncements(data.announcements || []);
      setReviews(data.reviews || []);
      setReviewSummary(data.review_summary || { avg_rating: 0, review_count: 0 });
      setCertificates(data.certificates || []);
      if (data.my_review) {
        setRating(Number(data.my_review.rating || 5));
        setReviewText(data.my_review.review_text || '');
      }
    } catch {}
  }, [courseId, extEndpoint, getApiEndpoint]);

  useEffect(() => {
    loadExt();
  }, [loadExt]);

  const submitAssignment = async (asgId: number) => {
    const d = drafts[asgId] || { text: '', fileUrl: '' };
    if (!d.text.trim() && !d.fileUrl.trim()) {
      return toast.error('Enter answer text or a file URL');
    }
    setSubmitting(true);
    try {
      const res = await fetch(getApiEndpoint(extEndpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_assignment',
          course_id: Number(courseId),
          assignment_id: asgId,
          submission_text: d.text,
          file_url: d.fileUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      toast.success('Assignment submitted');
      loadExt();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(getApiEndpoint(extEndpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upsert_review',
          course_id: Number(courseId),
          rating,
          review_text: reviewText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save review');
      toast.success('Review saved');
      loadExt();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-border bg-surface text-xs text-fg focus:outline-hidden focus:ring-1 focus:ring-primary';

  return (
    <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { key: 'assignments', label: `Assignments (${assignments.length})` },
          { key: 'announcements', label: `Announcements (${announcements.length})` },
          { key: 'reviews', label: `Reviews (${reviewSummary.review_count})` },
          { key: 'certificates', label: `Certificates (${certificates.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as any)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === item.key ? 'bg-primary text-light' : 'border border-border text-fg-muted hover:bg-surface-hover'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'assignments' && (
        <div className="space-y-3">
          {assignments.length === 0 ? (
            <p className="text-xs text-fg-subtle">No assignments published yet.</p>
          ) : (
            assignments.map((a) => {
              const d = drafts[a.id] || { text: a.submission_text || '', fileUrl: a.submission_file_url || '' };
              return (
                <div key={a.id} className="p-3.5 rounded-lg border border-border space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-fg">{a.title}</p>
                      <p className="text-[11px] text-fg-subtle">
                        Max {a.max_marks} marks{a.due_date ? ` • Due ${new Date(a.due_date).toLocaleString()}` : ''}
                      </p>
                    </div>
                    {a.submission_status && (
                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold uppercase">
                        {a.submission_status}
                        {a.marks_obtained !== null && a.marks_obtained !== undefined ? ` • ${a.marks_obtained}/${a.max_marks}` : ''}
                      </span>
                    )}
                  </div>
                  {a.description && <p className="text-xs text-fg-muted whitespace-pre-wrap">{a.description}</p>}
                  {a.pdf_url && (
                    <a href={a.pdf_url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline">
                      Download Brief ↗
                    </a>
                  )}
                  {a.feedback && (
                    <div className="p-2 rounded bg-surface-muted text-xs text-fg-muted">
                      <strong>Feedback:</strong> {a.feedback}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <textarea
                      rows={2}
                      value={d.text}
                      onChange={(e) => setDrafts((p) => ({ ...p, [a.id]: { ...d, text: e.target.value } }))}
                      placeholder="Write your answer or notes..."
                      className={inputCls}
                    />
                    <div className="space-y-2">
                      <input
                        value={d.fileUrl}
                        onChange={(e) => setDrafts((p) => ({ ...p, [a.id]: { ...d, fileUrl: e.target.value } }))}
                        placeholder="File URL (Google Drive / Cloudinary PDF)"
                        className={inputCls}
                      />
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => submitAssignment(a.id)}
                        className="px-3 py-1.5 rounded-lg bg-primary text-light text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {a.submission_id ? 'Update Submission' : 'Submit Assignment'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'announcements' && (
        <div className="space-y-2.5">
          {announcements.length === 0 ? (
            <p className="text-xs text-fg-subtle">No course announcements yet.</p>
          ) : (
            announcements.map((ann) => (
              <div key={ann.id} className="p-3.5 rounded-lg border border-border space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-fg">{ann.title}</span>
                  {ann.is_pinned && <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-semibold">Pinned</span>}
                </div>
                <p className="text-xs text-fg-muted whitespace-pre-wrap">{ann.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-4">
          <form onSubmit={submitReview} className="space-y-2.5 border-b border-border pb-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-fg">Rate This Course</span>
              <span className="text-xs text-primary font-semibold">Avg {reviewSummary.avg_rating}/5</span>
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`text-lg cursor-pointer ${star <= rating ? 'text-primary' : 'text-border'}`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea rows={2} value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="Share feedback about this course..." className={inputCls} />
            <button type="submit" disabled={submitting} className="px-3.5 py-1.5 rounded-lg bg-primary text-light text-xs font-semibold cursor-pointer disabled:opacity-50">
              Save Review
            </button>
          </form>
          <div className="space-y-2">
            {reviews.map((r) => (
              <div key={r.id} className="p-3 rounded-lg border border-border text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-fg">{r.learner_name}</span>
                  <span className="text-primary">{'★'.repeat(Number(r.rating || 0))}</span>
                </div>
                {r.review_text && <p className="text-fg-muted mt-1">{r.review_text}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="space-y-2.5">
          {certificates.length === 0 ? (
            <p className="text-xs text-fg-subtle">Complete this course to receive your verified certificate.</p>
          ) : (
            certificates.map((cert) => (
              <div key={cert.id} className="p-3.5 rounded-lg border border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-mono font-bold text-primary">{cert.certificate_no}</p>
                  <p className="text-fg-muted">
                    {cert.course_title} • Issued {cert.issue_date ? String(cert.issue_date).slice(0, 10) : '-'} • {cert.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(cert.verification_hash || cert.certificate_no);
                    toast.success('Certificate verification hash copied');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-border font-semibold cursor-pointer"
                >
                  Copy Verify Hash
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
