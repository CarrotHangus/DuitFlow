import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  Inbox,
  Lightbulb,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import {
  FEEDBACK_PAGES,
  FEEDBACK_STATUSES,
  FEEDBACK_TYPES,
  VALIDATION_LIMITS,
  type FeedbackItem,
  type FeedbackPage,
  type FeedbackStatus,
  type FeedbackType,
} from '../types/finance';
import {
  deleteFeedbackFromCloud,
  fetchMyFeedbackFromCloud,
  submitFeedbackToCloud,
} from '../lib/firebase';

interface FeedbackViewProps {
  user: User;
  isAdmin: boolean;
  defaultPage: FeedbackPage;
  onBack: () => void;
  onOpenAdminInbox: () => void;
  onNotify: (msg: string) => void;
}

function makeFeedbackId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `fb_${Date.now()}_${rand}`;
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

export function FeedbackView({
  user,
  isAdmin,
  defaultPage,
  onBack,
  onOpenAdminInbox,
  onNotify,
}: FeedbackViewProps) {
  const [type, setType] = useState<FeedbackType>('bug');
  const [page, setPage] = useState<FeedbackPage>(defaultPage);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedBanner, setSubmittedBanner] = useState(false);

  const [myItems, setMyItems] = useState<FeedbackItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadMine = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const rows = await fetchMyFeedbackFromCloud(user.uid);
      setMyItems(rows);
    } catch (err) {
      console.error('Failed to load user feedback:', err);
      setListError('Could not load your past submissions right now.');
    } finally {
      setLoadingList(false);
    }
  }, [user.uid]);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();

    if (cleanTitle.length < 3) {
      setFormError('Please enter a short summary title (at least 3 characters).');
      return;
    }
    if (cleanDesc.length < 10) {
      setFormError('Please share a bit more detail (at least 10 characters).');
      return;
    }

    setFormError(null);
    setSubmitting(true);
    setSubmittedBanner(false);

    try {
      await submitFeedbackToCloud(user, {
        id: makeFeedbackId(),
        type,
        title: cleanTitle,
        description: cleanDesc,
        page,
      });
      setTitle('');
      setDescription('');
      setSubmittedBanner(true);
      onNotify('Thanks! Your submission has been sent.');
      await loadMine();
    } catch (err) {
      console.error('Feedback submit failed:', err);
      setFormError('Could not send your submission right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMine(id: string) {
    setDeletingId(id);
    try {
      await deleteFeedbackFromCloud(id);
      setMyItems((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      onNotify('Removed your submission.');
    } catch (err) {
      console.error('Failed to remove feedback:', err);
      onNotify('Could not remove that submission.');
    } finally {
      setDeletingId(null);
    }
  }

  const pageLabelMap = new Map(FEEDBACK_PAGES.map((p) => [p.id, p.label]));
  const statusLabelMap = new Map(FEEDBACK_STATUSES.map((s) => [s.id, s.label]));
  const typeLabelMap = new Map(FEEDBACK_TYPES.map((t) => [t.id, t.label]));

  const descPlaceholder =
    type === 'bug'
      ? 'What happened, what did you expect to happen, and how can we reproduce it?'
      : type === 'feature'
        ? 'Describe the feature idea and how it would make budgeting easier for you.'
        : 'Share anything that feels great, confusing, or could be improved.';

  return (
    <div data-testid="feedback-view" className="space-y-6 max-w-4xl mx-auto w-full">
      {/* Page Header */}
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
            <span className="meta-tag block">Help Improve DuitFlow</span>
            <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--md-on-surface)]">
              Feedback &amp; Bug Reports
            </h1>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminInbox}
              className="m3-btn-tonal min-h-[40px] px-4 inline-flex items-center gap-2 text-xs font-semibold self-start sm:self-auto whitespace-nowrap cursor-pointer"
            >
              <Inbox className="h-3.5 w-3.5" />
              Open Admin Inbox
            </button>
          )}
        </div>
      </div>

      {/* Submission Form Card */}
      <section className="m3-card p-6 sm:p-7">
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
          <div>
            <span className="meta-tag block mb-2.5">Submission Type</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {FEEDBACK_TYPES.map((option) => {
                const Icon = getTypeIcon(option.id);
                const active = type === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setType(option.id);
                      if (formError) setFormError(null);
                      if (submittedBanner) setSubmittedBanner(false);
                    }}
                    className={`p-3.5 rounded-[18px] text-left transition-all border cursor-pointer flex items-start gap-3 ${
                      active
                        ? 'bg-[var(--md-primary-container)] border-[var(--md-primary)]/40 text-[var(--md-on-primary-container)]'
                        : 'bg-[var(--md-surface-low)] border-transparent text-[var(--md-on-surface)] hover:bg-[var(--md-surface-high)]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                          : 'bg-[var(--md-surface-lowest)] text-[var(--md-on-surface-variant)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold leading-tight">
                        {option.label}
                      </span>
                      <span
                        className={`block mt-0.5 text-[11px] leading-snug ${
                          active
                            ? 'text-[var(--md-on-primary-container)]/80'
                            : 'text-[var(--md-on-surface-variant)]'
                        }`}
                      >
                        {option.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="feedback-title"
                  className="text-xs font-semibold text-[var(--md-on-surface-variant)]"
                >
                  Summary Title
                </label>
                <span className="text-[11px] font-num text-[var(--md-on-surface-variant)]">
                  {title.length}/{VALIDATION_LIMITS.maxFeedbackTitleLength}
                </span>
              </div>
              <input
                id="feedback-title"
                type="text"
                maxLength={VALIDATION_LIMITS.maxFeedbackTitleLength}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError(null);
                  if (submittedBanner) setSubmittedBanner(false);
                }}
                placeholder={
                  type === 'bug'
                    ? 'e.g., Installment due date shows wrong month'
                    : type === 'feature'
                      ? 'e.g., Add recurring income toggle'
                      : 'e.g., Love the radial income breakdown'
                }
                className="m3-input w-full min-h-[46px] px-4 text-sm font-medium"
              />
            </div>

            <div>
              <label
                htmlFor="feedback-page"
                className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
              >
                Related Page
              </label>
              <select
                id="feedback-page"
                value={page}
                onChange={(e) => setPage(e.target.value as FeedbackPage)}
                className="m3-input w-full min-h-[46px] px-3.5 text-sm font-medium cursor-pointer"
              >
                {FEEDBACK_PAGES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="feedback-description"
                className="text-xs font-semibold text-[var(--md-on-surface-variant)]"
              >
                Details
              </label>
              <span className="text-[11px] font-num text-[var(--md-on-surface-variant)]">
                {description.length}/{VALIDATION_LIMITS.maxFeedbackDescriptionLength}
              </span>
            </div>
            <textarea
              id="feedback-description"
              rows={5}
              maxLength={VALIDATION_LIMITS.maxFeedbackDescriptionLength}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (formError) setFormError(null);
                if (submittedBanner) setSubmittedBanner(false);
              }}
              placeholder={descPlaceholder}
              className="m3-input w-full p-4 text-sm leading-relaxed resize-y"
            />
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-2xl bg-[var(--md-error-container)] px-4 py-2.5 text-xs font-semibold text-[var(--md-on-error-container)]"
            >
              {formError}
            </p>
          )}

          {submittedBanner && (
            <div
              role="status"
              className="rounded-2xl bg-emerald-500/12 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Submission received! You can track its status below.
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Submitting as <span className="font-semibold text-[var(--md-on-surface)]">{user.email}</span>
            </p>
            <button
              type="submit"
              data-testid="submit-feedback-btn"
              disabled={submitting}
              className="m3-btn-filled min-h-[44px] px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Send Submission
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Past Submissions List */}
      <section className="m3-card p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">
              Your Submissions
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
              Only you and the DuitFlow developer can view your submitted reports.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingList}
            onClick={() => void loadMine()}
            className="m3-btn-outlined min-h-[36px] px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loadingList ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[var(--md-on-surface-variant)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--md-primary)]" />
            Loading your submissions...
          </div>
        ) : listError ? (
          <p className="rounded-2xl bg-[var(--md-error-container)] px-4 py-3 text-xs font-semibold text-[var(--md-on-error-container)]">
            {listError}
          </p>
        ) : myItems.length === 0 ? (
          <div className="py-10 text-center rounded-[20px] bg-[var(--md-surface-low)] px-4">
            <p className="text-sm font-semibold text-[var(--md-on-surface)]">
              No submissions yet
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)] mt-1">
              Spotted a bug or have an idea? Send your first note using the form above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {myItems.map((item) => {
              const Icon = getTypeIcon(item.type);
              const canDelete = item.status === 'open';
              return (
                <article
                  key={item.id}
                  className="rounded-[20px] bg-[var(--md-surface-low)] p-4 sm:p-5 space-y-3 border border-[var(--md-outline-variant)]/35"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getTypeBadgeClass(item.type)}`}
                      >
                        <Icon className="h-3 w-3" />
                        {typeLabelMap.get(item.type) ?? item.type}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeClass(item.status)}`}
                      >
                        {statusLabelMap.get(item.status) ?? item.status}
                      </span>
                      <span className="rounded-full bg-[var(--md-surface-lowest)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--md-on-surface-variant)]">
                        {pageLabelMap.get(item.page) ?? item.page}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--md-on-surface-variant)] font-num">
                      {formatDateTime(item.createdAtMs)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[15px] font-bold text-[var(--md-on-surface)] break-words">
                      {item.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-[var(--md-on-surface-variant)] whitespace-pre-wrap break-words">
                      {item.description}
                    </p>
                  </div>

                  {item.adminNote && (
                    <div className="rounded-2xl bg-[var(--md-surface-lowest)] px-4 py-3 border border-[var(--md-primary)]/20 space-y-1">
                      <span className="text-[11px] font-bold text-[var(--md-primary)] block">
                        Developer Note
                      </span>
                      <p className="text-[13px] leading-relaxed text-[var(--md-on-surface)] whitespace-pre-wrap break-words">
                        {item.adminNote}
                      </p>
                    </div>
                  )}

                  {canDelete && (
                    <div className="pt-1 flex justify-end">
                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="m3-btn-outlined min-h-[32px] px-3 text-[11px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => void handleDeleteMine(item.id)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[var(--md-error)] px-3 text-[11px] font-bold text-white cursor-pointer disabled:opacity-60"
                          >
                            {deletingId === item.id ? 'Removing...' : 'Confirm Remove'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--md-on-surface-variant)] hover:text-[var(--md-error)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Withdraw
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
