import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CurrencyCode } from '../types/finance';
import { formatCurrency } from '../utils/budget';
import {
  assignCalloutSides,
  buildLeaderPath,
  DONUT_OUTER_RADIUS_RATIO,
  polarToPoint,
  type AssignedCallout,
  type Point,
} from '../utils/pieCallouts';
import { IncomeBreakdownPieChart, type IncomeSlice } from './ChartsPanel';

export interface BreakdownItem {
  key: string;
  label: string;
  subtitle: string;
  amount: number;
  sliceValue: number;
  color: string;
  testId?: string;
  labelColorClass?: string;
  amountColorClass?: string;
}

interface IncomeBreakdownRadialProps {
  currency: CurrencyCode;
  totalIncome: number;
  incomeSourceNote: string;
  items: BreakdownItem[];
  isDeficit?: boolean;
  deficitColor: string;
}

interface MeasuredLine {
  key: string;
  color: string;
  anchor: Point;
  target: Point;
  path: string;
  isZero: boolean;
}

const RADIAL_MEDIA_QUERY = '(min-width: 768px), (orientation: landscape) and (min-width: 560px)';

function useIsRadialLayout(): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia(RADIAL_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(RADIAL_MEDIA_QUERY);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return matches;
}

export function IncomeBreakdownRadial({
  currency,
  totalIncome,
  incomeSourceNote,
  items,
  isDeficit = false,
  deficitColor,
}: IncomeBreakdownRadialProps) {
  const isRadial = useIsRadialLayout();
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [lines, setLines] = useState<MeasuredLine[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pieWrapRef = useRef<HTMLDivElement | null>(null);
  const dotRefs = useRef<Map<string, HTMLSpanElement>>(new Map());

  const setDotRef = useCallback((key: string, node: HTMLSpanElement | null) => {
    if (node) {
      dotRefs.current.set(key, node);
    } else {
      dotRefs.current.delete(key);
    }
  }, []);

  const pieSlices: IncomeSlice[] = useMemo(
    () =>
      items.map((item) => ({
        key: item.key,
        name: item.label,
        value: item.sliceValue,
        color: item.color,
      })),
    [items],
  );

  const callouts = useMemo<AssignedCallout[]>(
    () => assignCalloutSides(items.map((item) => ({ key: item.key, value: item.sliceValue }))),
    [items],
  );

  const itemByKey = useMemo(() => new Map(items.map((item) => [item.key, item])), [items]);

  const leftCallouts = useMemo(() => callouts.filter((c) => c.side === 'left'), [callouts]);
  const rightCallouts = useMemo(() => callouts.filter((c) => c.side === 'right'), [callouts]);

  const hasVisibleSlices = useMemo(() => items.some((i) => i.sliceValue > 0), [items]);

  const measureLines = useCallback(() => {
    const container = containerRef.current;
    const pieWrap = pieWrapRef.current;
    if (!isRadial || !container || !pieWrap) {
      setLines([]);
      return;
    }

    const cRect = container.getBoundingClientRect();
    const pRect = pieWrap.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0 || pRect.width === 0) return;

    const center: Point = {
      x: pRect.left - cRect.left + pRect.width / 2,
      y: pRect.top - cRect.top + pRect.height / 2,
    };
    const outerRadius = (Math.min(pRect.width, pRect.height) / 2) * DONUT_OUTER_RADIUS_RATIO;
    const isCompact = cRect.width < 760;
    const stubLength = isCompact ? 11 : 17;
    const horizontalTail = isCompact ? 10 : 18;

    const nextLines: MeasuredLine[] = [];

    for (const callout of callouts) {
      if (callout.isZero || !hasVisibleSlices) continue;
      const item = itemByKey.get(callout.key);
      const dotEl = dotRefs.current.get(callout.key);
      if (!item || !dotEl) continue;

      const dRect = dotEl.getBoundingClientRect();
      const target: Point = {
        x: dRect.left - cRect.left + dRect.width / 2,
        y: dRect.top - cRect.top + dRect.height / 2,
      };
      const anchor = polarToPoint(center.x, center.y, outerRadius, callout.anchorAngle);
      const color = isDeficit ? deficitColor : item.color;

      nextLines.push({
        key: callout.key,
        color,
        anchor,
        target,
        path: buildLeaderPath(
          anchor,
          target,
          callout.side,
          center,
          outerRadius,
          stubLength,
          horizontalTail,
        ),
        isZero: callout.isZero,
      });
    }

    setCanvasSize({ width: cRect.width, height: cRect.height });
    setLines(nextLines);
  }, [callouts, deficitColor, hasVisibleSlices, isDeficit, isRadial, itemByKey]);

  useLayoutEffect(() => {
    measureLines();
  }, [measureLines]);

  useEffect(() => {
    if (!isRadial) return;
    const container = containerRef.current;
    const pieWrap = pieWrapRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    let rafId = 0;
    const schedule = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measureLines);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(container);
    if (pieWrap) observer.observe(pieWrap);

    window.addEventListener('resize', schedule);
    document.fonts?.ready?.then(schedule).catch(() => {});

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [isRadial, measureLines]);

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      {/* Subtle card header ribbon */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-2.5 border-b m3-divider">
        <span className="text-[13px] font-bold text-[var(--md-on-surface)]">
          Income Breakdown
        </span>
        <span className="text-xs font-medium text-[var(--md-on-surface-variant)]">
          {incomeSourceNote}
        </span>
      </div>

      {isRadial ? (
        <div
          ref={containerRef}
          data-testid="income-radial-layout"
          className="relative w-full max-w-[1040px] mx-auto grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-7 md:gap-x-12 lg:gap-x-16 py-2 md:py-4"
        >
          {/* Dynamic leader line SVG overlay (layered above donut background halo ring) */}
          {canvasSize.width > 0 && canvasSize.height > 0 && lines.length > 0 && (
            <svg
              aria-hidden="true"
              data-testid="income-leader-lines"
              width={canvasSize.width}
              height={canvasSize.height}
              viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`}
              className="pointer-events-none absolute inset-0 z-[2] w-full h-full overflow-visible"
            >
              {lines.map((line) => {
                const isActive = activeKey === line.key;
                const isDimmed = activeKey !== null && !isActive;
                return (
                  <g
                    key={line.key}
                    style={{
                      opacity: isDimmed ? 0.22 : isActive ? 1 : 0.85,
                      transition: 'opacity 180ms ease',
                    }}
                  >
                    <path
                      d={line.path}
                      fill="none"
                      stroke={line.color}
                      strokeWidth={isActive ? 2.5 : 1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={line.anchor.x}
                      cy={line.anchor.y}
                      r={isActive ? 4.8 : 3.8}
                      fill={line.color}
                      stroke="var(--md-surface-lowest)"
                      strokeWidth={2}
                    />
                  </g>
                );
              })}
            </svg>
          )}

          {/* Left Breakdown Column (right-aligned toward center donut) */}
          <ul
            aria-label="Left breakdown items"
            className="flex flex-col justify-center gap-5 md:gap-8 lg:gap-11 min-w-0 z-[3]"
          >
            {leftCallouts.map((callout) => {
              const item = itemByKey.get(callout.key);
              if (!item) return null;
              const isActive = activeKey === item.key;
              const isDimmed = activeKey !== null && !isActive;
              const dotColor = isDeficit ? deficitColor : item.color;
              return (
                <li key={item.key} className="min-w-0">
                  <div
                    role="group"
                    aria-label={item.label}
                    tabIndex={0}
                    onMouseEnter={() => setActiveKey(item.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    onFocus={() => setActiveKey(item.key)}
                    onBlur={() => setActiveKey(null)}
                    className={`group flex items-center justify-end gap-2.5 md:gap-3.5 rounded-2xl px-2 py-1.5 -mx-2 transition-all duration-150 cursor-default outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      isActive ? 'bg-[var(--md-surface-low)]' : 'hover:bg-[var(--md-surface-low)]/70'
                    }`}
                    style={{ opacity: isDimmed ? 0.45 : 1 }}
                  >
                    <div className="min-w-0 text-right">
                      <p
                        className={`text-[12px] md:text-[13.5px] font-semibold leading-tight ${
                          item.labelColorClass ?? 'text-[var(--md-on-surface)]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p
                        data-testid={item.testId}
                        className={`mt-0.5 font-num text-[15px] md:text-[20px] font-bold tracking-[-0.02em] leading-tight ${
                          item.amountColorClass ?? 'text-[var(--md-on-surface)]'
                        }`}
                      >
                        {formatCurrency(item.amount, currency)}
                      </p>
                      <p className="mt-0.5 text-[10.5px] md:text-xs text-[var(--md-on-surface-variant)] leading-snug">
                        {item.subtitle}
                      </p>
                    </div>
                    <span
                      ref={(el) => setDotRef(item.key, el)}
                      aria-hidden="true"
                      className="h-2.5 w-2.5 md:h-3 md:w-3 rounded-full shrink-0 transition-transform duration-150"
                      style={{
                        backgroundColor: callout.isZero ? 'var(--md-outline-variant)' : dotColor,
                        transform: isActive ? 'scale(1.25)' : 'scale(1)',
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Centered Donut Chart */}
          <div ref={pieWrapRef} className="shrink-0">
            <IncomeBreakdownPieChart
              currency={currency}
              totalIncome={totalIncome}
              slices={pieSlices}
              isDeficit={isDeficit}
              activeSliceKey={activeKey}
              onActiveSliceChange={setActiveKey}
              sizeClassName="w-[162px] h-[162px] md:w-[208px] md:h-[208px] lg:w-[248px] lg:h-[248px] [@media(max-height:460px)]:w-[164px] [@media(max-height:460px)]:h-[164px]"
              centerSizeClassName="w-[94px] h-[94px] md:w-[116px] md:h-[116px] lg:w-[138px] lg:h-[138px] [@media(max-height:460px)]:w-[94px] [@media(max-height:460px)]:h-[94px]"
              centerAmountClassName="text-[14px] md:text-[17px] lg:text-[21px] [@media(max-height:460px)]:text-[14px]"
            />
          </div>

          {/* Right Breakdown Column (left-aligned outward from center donut) */}
          <ul
            aria-label="Right breakdown items"
            className="flex flex-col justify-center gap-5 md:gap-8 lg:gap-11 min-w-0 z-[3]"
          >
            {rightCallouts.map((callout) => {
              const item = itemByKey.get(callout.key);
              if (!item) return null;
              const isActive = activeKey === item.key;
              const isDimmed = activeKey !== null && !isActive;
              const dotColor = isDeficit ? deficitColor : item.color;
              return (
                <li key={item.key} className="min-w-0">
                  <div
                    role="group"
                    aria-label={item.label}
                    tabIndex={0}
                    onMouseEnter={() => setActiveKey(item.key)}
                    onMouseLeave={() => setActiveKey(null)}
                    onFocus={() => setActiveKey(item.key)}
                    onBlur={() => setActiveKey(null)}
                    className={`group flex items-center justify-start gap-2.5 md:gap-3.5 rounded-2xl px-2 py-1.5 -mx-2 transition-all duration-150 cursor-default outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      isActive ? 'bg-[var(--md-surface-low)]' : 'hover:bg-[var(--md-surface-low)]/70'
                    }`}
                    style={{ opacity: isDimmed ? 0.45 : 1 }}
                  >
                    <span
                      ref={(el) => setDotRef(item.key, el)}
                      aria-hidden="true"
                      className="h-2.5 w-2.5 md:h-3 md:w-3 rounded-full shrink-0 transition-transform duration-150"
                      style={{
                        backgroundColor: callout.isZero ? 'var(--md-outline-variant)' : dotColor,
                        transform: isActive ? 'scale(1.25)' : 'scale(1)',
                      }}
                    />
                    <div className="min-w-0 text-left">
                      <p
                        className={`text-[12px] md:text-[13.5px] font-semibold leading-tight ${
                          item.labelColorClass ?? 'text-[var(--md-on-surface)]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p
                        data-testid={item.testId}
                        className={`mt-0.5 font-num text-[15px] md:text-[20px] font-bold tracking-[-0.02em] leading-tight ${
                          item.amountColorClass ?? 'text-[var(--md-on-surface)]'
                        }`}
                      >
                        {formatCurrency(item.amount, currency)}
                      </p>
                      <p className="mt-0.5 text-[10.5px] md:text-xs text-[var(--md-on-surface-variant)] leading-snug">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        /* Portrait Mobile: Clean stacked layout */
        <div className="flex flex-col gap-4" data-testid="income-stacked-layout">
          <div className="py-1">
            <IncomeBreakdownPieChart
              currency={currency}
              totalIncome={totalIncome}
              slices={pieSlices}
              isDeficit={isDeficit}
              activeSliceKey={activeKey}
              onActiveSliceChange={setActiveKey}
            />
          </div>

          <ul className="m3-divide-soft">
            {items.map((item) => (
              <li key={item.key} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className="h-3.5 w-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: isDeficit ? deficitColor : item.color }}
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-[14px] font-semibold ${
                        item.labelColorClass ?? 'text-[var(--md-on-surface)]'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-xs text-[var(--md-on-surface-variant)] truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  data-testid={item.testId}
                  className={`font-num text-base font-bold shrink-0 ${
                    item.amountColorClass ?? 'text-[var(--md-on-surface)]'
                  }`}
                >
                  {formatCurrency(item.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
