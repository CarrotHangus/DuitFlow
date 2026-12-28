import type { MouseEvent } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import type { LegalDoc } from './LegalPage';

interface SignInPageProps {
  busy: boolean;
  error: string | null;
  onSignIn: () => void;
  onOpenLegal: (doc: LegalDoc) => void;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

/**
 * Clean, illustrative donut preview echoing DuitFlow's radial income breakdown
 * without displaying fabricated personal balances.
 */
function BreakdownIllustration() {
  return (
    <div
      aria-hidden="true"
      className="m3-card-tonal p-6 lg:p-7 flex items-center justify-center"
    >
      <svg viewBox="0 0 420 190" className="w-full max-w-[400px] h-auto block">
        {/* Soft donut halo */}
        <circle cx="210" cy="95" r="76" fill="var(--md-surface)" />

        {/* Arc segments */}
        <circle
          cx="210"
          cy="95"
          r="56"
          fill="none"
          stroke="var(--md-commit)"
          strokeWidth="20"
          strokeDasharray="138 352"
          strokeDashoffset="88"
          strokeLinecap="round"
        />
        <circle
          cx="210"
          cy="95"
          r="56"
          fill="none"
          stroke="var(--md-tertiary)"
          strokeWidth="20"
          strokeDasharray="72 352"
          strokeDashoffset="-64"
          strokeLinecap="round"
        />
        <circle
          cx="210"
          cy="95"
          r="56"
          fill="none"
          stroke="var(--md-secondary)"
          strokeWidth="20"
          strokeDasharray="42 352"
          strokeDashoffset="-149"
          strokeLinecap="round"
        />
        <circle
          cx="210"
          cy="95"
          r="56"
          fill="none"
          stroke="var(--md-primary)"
          strokeWidth="20"
          strokeDasharray="56 352"
          strokeDashoffset="-203"
          strokeLinecap="round"
        />

        {/* Inner hole */}
        <circle cx="210" cy="95" r="42" fill="var(--md-surface-lowest)" />
        <text
          x="210"
          y="91"
          textAnchor="middle"
          fill="var(--md-on-surface-variant)"
          fontSize="10"
          fontWeight="600"
        >
          Monthly
        </text>
        <text
          x="210"
          y="106"
          textAnchor="middle"
          fill="var(--md-on-surface)"
          fontSize="12"
          fontWeight="700"
        >
          Cashflow
        </text>

        {/* Left callout: Savings Goals */}
        <polyline
          points="154,58 134,46 98,46"
          fill="none"
          stroke="var(--md-primary)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="154" cy="58" r="3.5" fill="var(--md-primary)" stroke="var(--md-surface-low)" strokeWidth="2" />
        <text x="90" y="42" textAnchor="end" fill="var(--md-primary)" fontSize="11.5" fontWeight="700">
          Savings Goals
        </text>
        <text x="90" y="56" textAnchor="end" fill="var(--md-on-surface-variant)" fontSize="10">
          Track targets
        </text>

        {/* Left callout: Safe to Spend */}
        <polyline
          points="146,118 124,132 98,132"
          fill="none"
          stroke="var(--md-secondary)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="146" cy="118" r="3.5" fill="var(--md-secondary)" stroke="var(--md-surface-low)" strokeWidth="2" />
        <text x="90" y="128" textAnchor="end" fill="var(--md-secondary)" fontSize="11.5" fontWeight="700">
          Safe to Spend
        </text>
        <text x="90" y="142" textAnchor="end" fill="var(--md-on-surface-variant)" fontSize="10">
          Daily allowance
        </text>

        {/* Right callout: Fixed Bills */}
        <polyline
          points="273,74 294,62 322,62"
          fill="none"
          stroke="var(--md-commit)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="273" cy="74" r="3.5" fill="var(--md-commit)" stroke="var(--md-surface-low)" strokeWidth="2" />
        <text x="330" y="58" textAnchor="start" fill="var(--md-on-surface)" fontSize="11.5" fontWeight="700">
          Commitments
        </text>
        <text x="330" y="72" textAnchor="start" fill="var(--md-on-surface-variant)" fontSize="10">
          Fixed bills
        </text>

        {/* Right callout: Spending */}
        <polyline
          points="236,154 256,162 322,162"
          fill="none"
          stroke="var(--md-tertiary)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="236" cy="154" r="3.5" fill="var(--md-tertiary)" stroke="var(--md-surface-low)" strokeWidth="2" />
        <text x="330" y="158" textAnchor="start" fill="var(--md-tertiary)" fontSize="11.5" fontWeight="700">
          Spending
        </text>
        <text x="330" y="172" textAnchor="start" fill="var(--md-on-surface-variant)" fontSize="10">
          Variable logs
        </text>
      </svg>
    </div>
  );
}

export function SignInPage({ busy, error, onSignIn, onOpenLegal }: SignInPageProps) {
  function handleLegalClick(doc: LegalDoc) {
    return (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onOpenLegal(doc);
    };
  }

  return (
    <div
      data-testid="sign-in-page"
      className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] flex flex-col justify-center px-5 py-10 sm:px-8 lg:px-12"
    >
      <main className="w-full max-w-[1080px] mx-auto grid grid-cols-1 lg:grid-cols-[1.12fr_0.88fr] gap-8 lg:gap-14 items-center">
        {/* Brand & Value Showcase */}
        <div className="flex flex-col gap-6 text-center lg:text-left">
          <div className="inline-flex items-center justify-center lg:justify-start gap-3">
            <BrandMark className="h-10 w-10" />
            <span className="text-[22px] font-bold tracking-[-0.03em] text-[var(--md-on-surface)]">
              DuitFlow
            </span>
          </div>

          <div className="space-y-3.5 max-w-[540px] mx-auto lg:mx-0">
            <h1
              className="text-[32px] sm:text-[42px] lg:text-[46px] font-bold tracking-[-0.035em] leading-[1.06] text-[var(--md-on-surface)]"
              style={{ textWrap: 'balance' }}
            >
              See where your paycheck goes before it disappears.
            </h1>
            <p className="text-[15px] sm:text-[16px] leading-relaxed text-[var(--md-on-surface-variant)]">
              Map your monthly income, track fixed commitments, and plan realistic spending and
              saving goals in one calm workspace.
            </p>
          </div>

          <div className="hidden lg:block max-w-[460px] pt-1">
            <BreakdownIllustration />
          </div>
        </div>

        {/* Sign In Card */}
        <section
          aria-labelledby="sign-in-heading"
          className="m3-card w-full max-w-[420px] mx-auto p-7 sm:p-9 flex flex-col gap-6"
        >
          <div className="space-y-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-[18px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
              <Lock className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="sign-in-heading"
                className="text-[26px] font-bold tracking-[-0.025em] leading-tight text-[var(--md-on-surface)]"
              >
                Sign in to DuitFlow
              </h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--md-on-surface-variant)]">
                Sign in with Google to open your personal dashboard and sync your budget across
                devices.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[18px] bg-[var(--md-error-container)] px-4 py-3 text-[13px] font-medium text-[var(--md-on-error-container)] leading-snug"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            data-testid="google-sign-in-btn"
            disabled={busy}
            onClick={onSignIn}
            className="m3-btn-filled min-h-[54px] w-full px-6 inline-flex items-center justify-center gap-3 text-[15px] font-semibold cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
          >
            {busy ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                Signing in...
              </>
            ) : (
              <>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white shrink-0 shadow-sm">
                  <GoogleMark />
                </span>
                Continue with Google
              </>
            )}
          </button>

          <PWAInstallButton variant="subtle" />

          <div className="pt-4 border-t m3-divider space-y-2.5 text-center">
            <p className="text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
              Your budget stays private to your Google account. Sign-in is required to view or save
              financial records.
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)] flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <a
                href="/privacy"
                onClick={handleLegalClick('privacy')}
                className="font-semibold text-[var(--md-primary)] hover:underline"
              >
                Privacy Policy
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/terms"
                onClick={handleLegalClick('terms')}
                className="font-semibold text-[var(--md-primary)] hover:underline"
              >
                Terms of Service
              </a>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
