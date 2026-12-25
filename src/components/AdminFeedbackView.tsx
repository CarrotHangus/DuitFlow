import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bug,
  Check,
  Lightbulb,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  FEEDBACK_PAGES,
  FEEDBACK_STATUSES,
  FEEDBACK_TYPES,
  VALIDATION_LIMITS,
  type FeedbackItem,
  type FeedbackStatus,
  type FeedbackType,
} from '../types/finance';
import {
  deleteFeedbackFromCloud,
  fetchAllFeedbackFromCloud,
  updateFeedbackByAdminInCloud,
} from '../lib/firebase';

interface AdminFeedbackViewProps {
  isAdmin: boolean;
  onBack: () => void;
  onOpenSubmitForm: () => void;
  onNotify: (msg: string) => void;
}

function formatDateTime(ms: number): string {
  if (!ms) return 'Just now';
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

function getTypeIcon(type: FeedbackType) {
  if (type === 'bug') return Bug;
  if (type === 'feature') return Lightbulb;
  return MessageSquare;
}

function getTypeBadgeClass(type: FeedbackType): string {
  if (type === 'bug') {
    return 'bg-[var(--md-error-container)] text-[var(--md-on-error-container)]';
  }
  if (type === 'feature') {
    return 'bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]';
  }
  return 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]';
}

function getStatusBadgeClass(status: FeedbackStatus): string {
  if (status === 'resolved') {
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
  }
  if (status === 'in_review') {
    return 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]';
  }
  if (status === 'closed') {
    return 'bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]';
  }
  return 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
}

interface AdminFeedbackCardProps {
  item: FeedbackItem;
  pageLabel: string;
  typeLabel: string;
  statusLabel: string;
  onSave: (id: string, status: FeedbackStatus, adminNote: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function AdminFeedbackCard({
  item,
  pageLabel,
  typeLabel,
  statusLabel,
  onSave,
  onDelete,
}: AdminFeedbackCardProps) {
  const [draftStatus, setDraftStatus] = useState<FeedbackStatus>(item.status);
  const [draftNote, setDraftNote] = useState(item.adminNote);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setDraftStatus(item.status);
    setDraftNote(item.adminNote);
  }, [item.status, item.adminNote]);

  const dirty = draftStatus !== item.status || draftNote.trim() !== item.adminNote.trim();
  const Icon = getTypeIcon(item.type);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(item.id, draftStatus, draftNote);
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(item.id);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article className="m3-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getTypeBadgeClass(item.type)}`}
          >
            <Icon className="h-3 w-3" />
            {typeLabel}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClass(item.status)}`}
          >
            {statusLabel}
          </span>
          <span className="rounded-full bg-[var(--md-surface-low)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--md-on-surface-variant)]">
            {pageLabel}
          </span>
        </div>
        <span className="text-[11px] text-[var(--md-on-surface-variant)] font-num">
          {formatDateTime(item.createdAtMs)}
        </span>
      </div>

      <div className="space-y-1.5">
        <h3 className="text-[16px] font-bold text-[var(--md-on-surface)] break-words">
          {item.title}
        </h3>
        <p className="text-xs text-[var(--md-on-surface-variant)]">
          From{' '}
          <span className="font-semibold text-[var(--md-on-surface)]">
            {item.userName || 'DuitFlow User'}
          </span>{' '}
          &lt;{item.userEmail}&gt;
        </p>
        <p className="pt-1 text-[13px] sm:text-[14px] leading-relaxed text-[var(--md-on-surface-variant)] whitespace-pre-wrap break-words">
          {item.description}
        </p>
      </div>

      {/* Admin Triage Controls */}
      <div className="pt-4 border-t m3-divider space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-3">
          <div>
            <label
              htmlFor={`status-${item.id}`}
              className="block text-[11px] font-semibold text-[var(--md-on-surface-variant)] mb-1"
            >
              Status
            </label>
            <select
              id={`status-${item.id}`}
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as FeedbackStatus)}
              className="m3-input w-full min-h-[40px] px-3 text-xs font-semibold cursor-pointer"
            >
              {FEEDBACK_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor={`note-${item.id}`}
                className="text-[11px] font-semibold text-[var(--md-on-surface-variant)]"
              >
                Developer Note (visible to submitter)
              </label>
              <span className="text-[10px] font-num text-[var(--md-on-surface-variant)]">
                {draftNote.length}/{VALIDATION_LIMITS.maxFeedbackAdminNoteLength}
              </span>
            </div>
            <textarea
              id={`note-${item.id}`}
              rows={2}
              maxLength={VALIDATION_LIMITS.maxFeedbackAdminNoteLength}
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Add a status update, fix note, or reply..."
              className="m3-input w-full px-3 py-2 text-xs leading-relaxed resize-y"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="m3-btn-outlined min-h-[34px] px-3 text-[11px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[var(--md-error)] px-3.5 text-[11px] font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-on-surface-variant)] hover:text-[var(--md-error)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}

          <button
            type="button"
            disabled={saving || !dirty}
            onClick={() => void handleSave()}
            className="m3-btn-filled min-h-[36px] px-4 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving...
              </>
            ) : savedFlash ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Saved
              </>
            ) : (
              'Save Update'
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export function AdminFeedbackView({
  isAdmin,
  onBack,
  onOpenSubmitForm,
  onNotify,
}: AdminFeedbackViewProps) {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FeedbackStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | FeedbackType>('all');

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchAllFeedbackFromCloud();
      setItems(rows);
    } catch (err) {
      console.error('Failed to load admin feedback inbox:', err);
      setError('Could not load feedback submissions. Check your connection and permissions.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void loadAll();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadAll]);

  const counts = useMemo(() => {
    let open = 0;
    let inReview = 0;
    let resolved = 0;
    for (const item of items) {
      if (item.status === 'open') open += 1;
      else if (item.status === 'in_review') inReview += 1;
      else if (item.status === 'resolved') resolved += 1;
    }
    return { total: items.length, open, inReview, resolved };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q) ||
        item.userName.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, typeFilter]);

  async function handleSaveUpdate(id: string, status: FeedbackStatus, adminNote: string) {
    try {
      await updateFeedbackByAdminInCloud(id, status, adminNote);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status, adminNote: adminNote.trim(), updatedAtMs: Date.now() }
            : item,
        ),
      );
      onNotify('Updated feedback status.');
    } catch (err) {
      console.error('Admin update failed:', err);
      onNotify('Could not save update.');
      throw err;
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteFeedbackFromCloud(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      onNotify('Deleted feedback submission.');
    } catch (err) {
      console.error('Admin delete failed:', err);
      onNotify('Could not delete submission.');
    }
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto w-full py-10">
        <section className="m3-card p-8 text-center space-y-4">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--md-error-container)] text-[var(--md-on-error-container)] mx-auto">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <h1 className="text-[22px] font-bold text-[var(--md-on-surface)]">
              Admin access required
            </h1>
            <p className="text-sm text-[var(--md-on-surface-variant)]">
              This feedback inbox is restricted to the DuitFlow administrator.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="m3-btn-filled min-h-[42px] px-5 text-sm font-semibold cursor-pointer"
          >
            Back to Dashboard
          </button>
        </section>
      </div>
    );
  }

  const pageLabelMap = new Map(FEEDBACK_PAGES.map((p) => [p.id, p.label]));
  const statusLabelMap = new Map(FEEDBACK_STATUSES.map((s) => [s.id, s.label]));
  const typeLabelMap = new Map(FEEDBACK_TYPES.map((t) => [t.id, t.label]));

  return (
    <div data-testid="admin-feedback-view" className="space-y-5 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-primary)] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </button>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="meta-tag block">Admin Triage</span>
            <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
              Feedback Inbox
            </h1>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={onOpenSubmitForm}
              className="m3-btn-outlined min-h-[40px] px-4 inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Submit Form
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadAll()}
              className="m3-btn-tonal min-h-[40px] px-4 inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: counts.total },
          { label: 'Open', value: counts.open },
          { label: 'In Review', value: counts.inReview },
          { label: 'Resolved', value: counts.resolved },
        ].map((stat) => (
          <div key={stat.label} className="m3-card-tonal px-4 py-3.5">
            <span className="meta-tag block">{stat.label}</span>
            <span className="mt-1 block font-num text-[24px] font-bold text-[var(--md-on-surface)]">
              {stat.value}
            </span>
          </div>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <section className="m3-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--md-on-surface-variant)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, details, name, or email..."
              className="m3-input w-full min-h-[42px] pl-10 pr-4 text-xs sm:text-sm"
            />
          </div>

          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | FeedbackType)}
            className="m3-input min-h-[42px] px-3.5 text-xs font-semibold cursor-pointer md:w-[170px]"
          >
            <option value="all">All Types</option>
            {FEEDBACK_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'open', 'in_review', 'resolved', 'closed'] as const).map((status) => {
            const active = statusFilter === status;
            const label = status === 'all' ? 'All Statuses' : statusLabelMap.get(status) ?? status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                    : 'bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Submissions List */}
      {loading ? (
        <div className="m3-card py-14 flex flex-col items-center justify-center gap-2 text-xs text-[var(--md-on-surface-variant)]">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--md-primary)]" />
          Loading all submissions...
        </div>
      ) : error ? (
        <p className="rounded-2xl bg-[var(--md-error-container)] px-4 py-3 text-xs font-semibold text-[var(--md-on-error-container)]">
          {error}
        </p>
      ) : filteredItems.length === 0 ? (
        <div className="m3-card py-12 text-center px-4">
          <p className="text-sm font-bold text-[var(--md-on-surface)]">
            {items.length === 0 ? 'No feedback submitted yet' : 'No submissions match your filters'}
          </p>
          <p className="text-xs text-[var(--md-on-surface-variant)] mt-1">
            {items.length === 0
              ? 'User bug reports and feedback will show up here as soon as someone submits one.'
              : 'Try clearing the search query or choosing a different status filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredItems.map((item) => (
            <AdminFeedbackCard
              key={item.id}
              item={item}
              pageLabel={pageLabelMap.get(item.page) ?? item.page}
              typeLabel={typeLabelMap.get(item.type) ?? item.type}
              statusLabel={statusLabelMap.get(item.status) ?? item.status}
              onSave={handleSaveUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
