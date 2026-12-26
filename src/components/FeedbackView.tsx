import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  Inbox,
  Lightbulb,
  Loader2,
  MessageSquare,
  Send,
} from 'lucide-react';
import {
  FEEDBACK_PAGES,
  FEEDBACK_TYPES,
  VALIDATION_LIMITS,
  type FeedbackPage,
  type FeedbackType,
} from '../types/finance';
import { submitFeedbackToCloud } from '../lib/firebase';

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

function getTypeIcon(type: FeedbackType) {
  if (type === 'bug') return Bug;
  if (type === 'feature') return Lightbulb;
  return MessageSquare;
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
    } catch (err) {
      console.error('Feedback submit failed:', err);
      setFormError('Could not send your submission right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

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
              Submission received! Thanks for helping improve DuitFlow.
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
    </div>
  );
}
