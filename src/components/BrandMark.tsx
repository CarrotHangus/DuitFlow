export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <div
      className={`rounded-[12px] bg-[var(--md-primary-container)] flex items-center justify-center shrink-0 transition-colors ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-[68%] h-[68%]">
        <rect x="3" y="13" width="4.5" height="7" rx="2.25" fill="var(--md-tertiary)" />
        <rect x="9.75" y="8.5" width="4.5" height="11.5" rx="2.25" fill="var(--md-secondary)" />
        <rect x="16.5" y="4" width="4.5" height="16" rx="2.25" fill="var(--md-primary)" />
      </svg>
    </div>
  );
}
