import type { MouseEvent } from 'react';
import { ArrowLeft, FileText, Mail, ShieldCheck } from 'lucide-react';
import { BrandMark } from './BrandMark';

export type LegalDoc = 'privacy' | 'terms';

const LAST_UPDATED = 'December 25, 2026';
const CONTACT_EMAIL = 'harith.shariffudin@gmail.com';

export function resolveLegalRoute(pathname: string, hash: string): LegalDoc | null {
  const cleanPath = pathname.replace(/\/+$/, '').toLowerCase();
  const cleanHash = hash.replace(/^#/, '').replace(/\/+$/, '').toLowerCase();

  if (
    cleanPath === '/privacy' ||
    cleanPath === '/privacy-policy' ||
    cleanHash === '/privacy' ||
    cleanHash === '/privacy-policy'
  ) {
    return 'privacy';
  }

  if (
    cleanPath === '/terms' ||
    cleanPath === '/terms-of-service' ||
    cleanHash === '/terms' ||
    cleanHash === '/terms-of-service'
  ) {
    return 'terms';
  }

  return null;
}

interface LegalPageProps {
  doc: LegalDoc;
  isSignedIn: boolean;
  onNavigate: (target: LegalDoc | 'home') => void;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-[18px] sm:text-[19px] font-bold tracking-[-0.015em] text-[var(--md-on-surface)]">
        {title}
      </h2>
      <div className="space-y-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[var(--md-on-surface-variant)]">
        {children}
      </div>
    </section>
  );
}

export function LegalPage({ doc, isSignedIn, onNavigate }: LegalPageProps) {
  const isPrivacy = doc === 'privacy';

  function handleLink(target: LegalDoc | 'home') {
    return (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onNavigate(target);
    };
  }

  return (
    <div
      data-testid={isPrivacy ? 'privacy-policy-page' : 'terms-of-service-page'}
      className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] flex flex-col"
    >
      {/* Public Top Header */}
      <header className="m3-header sticky top-0 z-30 h-[64px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-[var(--md-outline-variant)]/45">
        <a
          href="/"
          onClick={handleLink('home')}
          className="inline-flex items-center gap-2.5 shrink-0"
        >
          <BrandMark className="h-8 w-8 shrink-0" />
          <span className="font-bold text-[18px] tracking-[-0.02em] text-[var(--md-on-surface)]">
            DuitFlow
          </span>
        </a>

        <nav aria-label="Legal navigation" className="flex items-center gap-1.5 sm:gap-2">
          <a
            href="/privacy"
            onClick={handleLink('privacy')}
            className={`min-h-[36px] px-3.5 sm:px-4 rounded-full inline-flex items-center text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
              isPrivacy
                ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
            }`}
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            onClick={handleLink('terms')}
            className={`min-h-[36px] px-3.5 sm:px-4 rounded-full inline-flex items-center text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
              !isPrivacy
                ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-high)] hover:text-[var(--md-on-surface)]'
            }`}
          >
            Terms of Service
          </a>
        </nav>
      </header>

      {/* Main Legal Document */}
      <main className="flex-1 w-full max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <a
          href="/"
          onClick={handleLink('home')}
          className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[var(--md-primary)] hover:underline mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isSignedIn ? 'Back to Dashboard' : 'Back to Sign In'}
        </a>

        <article className="m3-card p-6 sm:p-10 space-y-8">
          <header className="space-y-4 pb-6 border-b m3-divider">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-[18px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
              {isPrivacy ? (
                <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
              ) : (
                <FileText className="h-5 w-5" strokeWidth={2.2} />
              )}
            </span>
            <div className="space-y-1.5">
              <span className="meta-tag block">DuitFlow Legal</span>
              <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.08] text-[var(--md-on-surface)]">
                {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--md-on-surface-variant)]">
                Last updated: {LAST_UPDATED}
              </p>
            </div>
          </header>

          {isPrivacy ? (
            <div className="space-y-7">
              <p className="text-[14px] sm:text-[15px] leading-relaxed text-[var(--md-on-surface-variant)]">
                DuitFlow (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;the app&rdquo;) is a
                personal monthly budgeting and cashflow tracker. This Privacy Policy explains what
                information we collect when you sign in with Google and use DuitFlow, how we use
                and protect that information, and how you can export or delete your data.
              </p>

              <Section title="1. Information We Collect">
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong className="text-[var(--md-on-surface)]">Google account details:</strong>{' '}
                    When you sign in using Google Authentication (via Firebase Auth), we receive
                    your basic profile information: your email address, display name, profile photo
                    URL, and a unique user identifier (UID).
                  </li>
                  <li>
                    <strong className="text-[var(--md-on-surface)]">Budget and financial entries:</strong>{' '}
                    Information you choose to enter in DuitFlow, including monthly income, fixed
                    commitments, installment plans, daily expenses, savings goals, external fund
                    balances (such as ASB, Tabung Haji, or EPF/KWSP), monthly snapshots, and
                    display currency or strategy preferences.
                  </li>
                </ul>
              </Section>

              <Section title="2. How We Use Your Information">
                <p>We use your information strictly to provide and operate DuitFlow:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Authenticate your account and keep your financial records private to you.</li>
                  <li>Save, synchronize, and restore your budget across your devices.</li>
                  <li>
                    Calculate monthly summaries, spending category limits, charts, and savings
                    projections directly within the app.
                  </li>
                </ul>
                <p>
                  We do <strong className="text-[var(--md-on-surface)]">not</strong> sell, rent,
                  trade, or share your personal or financial data with advertisers, data brokers,
                  or third-party marketing services.
                </p>
              </Section>

              <Section title="3. Google User Data &amp; Limited Use">
                <p>
                  DuitFlow uses Google Sign-In solely for authentication and requests only basic
                  account identity information (email address, display name, and profile photo).
                  DuitFlow does <strong className="text-[var(--md-on-surface)]">not</strong>{' '}
                  request access to your Gmail, Google Drive, Google Calendar, Contacts, or any
                  other Google Workspace data.
                </p>
                <p>
                  Our use and transfer of information received from Google APIs adhere to the
                  Google API Services User Data Policy, including the Limited Use requirements.
                </p>
              </Section>

              <Section title="4. Data Storage &amp; Security">
                <p>
                  Your budget records are stored in Google Cloud Firestore scoped exclusively to
                  your authenticated account (<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--md-surface-low)] text-[var(--md-on-surface)]">users/&#123;uid&#125;</code>).
                  Firestore security rules enforce that only the signed-in owner can read, create,
                  update, or delete their own records.
                </p>
                <p>
                  While signed in, DuitFlow also caches your state in your browser&rsquo;s local
                  storage for responsiveness. Signing out automatically clears this cached data
                  from your browser.
                </p>
              </Section>

              <Section title="5. Cookies &amp; Local Storage">
                <p>
                  DuitFlow does not use third-party advertising or tracking cookies. We use browser
                  local storage only for essential functionality: remembering your selected light
                  or dark mode, color palette, and caching your signed-in budget workspace.
                </p>
              </Section>

              <Section title="6. Data Retention, Export &amp; Deletion">
                <p>You remain in full control of your data at all times:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong className="text-[var(--md-on-surface)]">Export:</strong> Download a
                    complete JSON backup of your budget from Account Settings.
                  </li>
                  <li>
                    <strong className="text-[var(--md-on-surface)]">Self-service deletion:</strong>{' '}
                    Use <strong>Reset Data</strong> in Account Settings or Savings Plan to
                    permanently erase all budget data stored locally and in Cloud Firestore.
                  </li>
                  <li>
                    <strong className="text-[var(--md-on-surface)]">Account deletion requests:</strong>{' '}
                    If you would like your Firebase Authentication account record removed as well,
                    contact us at the email address below.
                  </li>
                </ul>
              </Section>

              <Section title="7. Third-Party Services">
                <p>
                  DuitFlow relies on Google Firebase (Authentication and Cloud Firestore) to
                  authenticate users and store synced data. Data processed by Firebase is subject
                  to Google&rsquo;s privacy policy and security practices.
                </p>
              </Section>

              <Section title="8. Changes to This Policy">
                <p>
                  We may update this Privacy Policy from time to time to reflect app updates or
                  legal requirements. Any changes will be posted on this page with an updated
                  &ldquo;Last updated&rdquo; date.
                </p>
              </Section>

              <Section title="9. Contact">
                <p>
                  If you have questions about this Privacy Policy or want to request deletion of
                  your account data, please contact:
                </p>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 font-semibold text-[var(--md-primary)] hover:underline"
                >
                  <Mail className="h-4 w-4" />
                  {CONTACT_EMAIL}
                </a>
              </Section>
            </div>
          ) : (
            <div className="space-y-7">
              <p className="text-[14px] sm:text-[15px] leading-relaxed text-[var(--md-on-surface-variant)]">
                Welcome to DuitFlow. By accessing or using DuitFlow, you agree to be bound by
                these Terms of Service. If you do not agree with these terms, please do not use the
                application.
              </p>

              <Section title="1. Description of Service">
                <p>
                  DuitFlow is a personal finance and monthly budgeting application that lets you
                  record monthly income, track recurring bills and installment plans, log daily
                  expenses, monitor savings goals and external funds, and visualize cashflow charts.
                </p>
              </Section>

              <Section title="2. Not Financial Advice">
                <p>
                  DuitFlow is an informational budgeting tool only. Calculations, category limits,
                  dividend estimates, and savings projections displayed in the app are based solely
                  on the figures you enter and do not constitute financial, investment, tax, or
                  legal advice. DuitFlow is not a bank, licensed financial planner, or payment
                  processor.
                </p>
              </Section>

              <Section title="3. Accounts &amp; Google Sign-In">
                <p>
                  You must sign in with a valid Google account to access your personal workspace
                  and cloud synchronization. You are responsible for maintaining the security of
                  your Google account and for the accuracy of the figures you enter into DuitFlow.
                </p>
              </Section>

              <Section title="4. Your Data &amp; Privacy">
                <p>
                  You retain ownership of all financial records and entries you create in DuitFlow.
                  Our collection and handling of your information are governed by our{' '}
                  <a
                    href="/privacy"
                    onClick={handleLink('privacy')}
                    className="font-semibold text-[var(--md-primary)] hover:underline"
                  >
                    Privacy Policy
                  </a>
                  . You may export or permanently delete your budget data at any time from within
                  the app.
                </p>
              </Section>

              <Section title="5. Acceptable Use">
                <p>You agree not to:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Attempt to access, modify, or interfere with another user&rsquo;s data or
                    account.
                  </li>
                  <li>Use DuitFlow for any unlawful purpose or in violation of applicable laws.</li>
                  <li>
                    Disrupt, overload, or bypass security controls protecting the application or
                    its backing cloud services.
                  </li>
                </ul>
              </Section>

              <Section title="6. Open-Source License">
                <p>
                  The DuitFlow source code is made available under the MIT License, Copyright (c)
                  2026 Harith Shariffudin. Any reuse or distribution of the source code is governed
                  by the terms of that license.
                </p>
              </Section>

              <Section title="7. Availability &amp; Disclaimers">
                <p>
                  DuitFlow is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
                  basis without warranties of any kind, whether express or implied, including
                  accuracy, reliability, or uninterrupted availability. We recommend exporting
                  periodic JSON backups of important records.
                </p>
              </Section>

              <Section title="8. Limitation of Liability">
                <p>
                  To the maximum extent permitted by law, DuitFlow and its maintainer shall not be
                  liable for any indirect, incidental, special, consequential, or financial losses
                  arising from your use of, or inability to use, the application or decisions made
                  based on its outputs.
                </p>
              </Section>

              <Section title="9. Changes to These Terms">
                <p>
                  We may update these Terms of Service occasionally. Continued use of DuitFlow
                  after updated terms are posted constitutes acceptance of the revised terms.
                </p>
              </Section>

              <Section title="10. Contact">
                <p>For questions about these Terms of Service, please contact:</p>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 font-semibold text-[var(--md-primary)] hover:underline"
                >
                  <Mail className="h-4 w-4" />
                  {CONTACT_EMAIL}
                </a>
              </Section>
            </div>
          )}
        </article>
      </main>

      {/* Public Footer */}
      <footer className="py-6 px-4 text-center text-xs text-[var(--md-on-surface-variant)] border-t border-[var(--md-outline-variant)]/35">
        <div className="max-w-[820px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; 2026 DuitFlow</span>
          <div className="flex items-center gap-4">
            <a
              href="/privacy"
              onClick={handleLink('privacy')}
              className="hover:text-[var(--md-on-surface)] hover:underline"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={handleLink('terms')}
              className="hover:text-[var(--md-on-surface)] hover:underline"
            >
              Terms of Service
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
