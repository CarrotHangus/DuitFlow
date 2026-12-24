import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CurrencyCode } from '../types/finance';
import {
  formatCurrency,
  type MonthlyChartPoint,
  type ProjectionPoint,
} from '../utils/budget';
import { PALETTE_CHART_TOKENS, useTheme } from '../lib/theme';

import {
  DONUT_OUTER_RADIUS_RATIO,
  DONUT_PADDING_ANGLE,
  DONUT_START_ANGLE,
} from '../utils/pieCallouts';

export interface IncomeSlice {
  key?: string;
  name: string;
  value: number;
  color: string;
}

export function useM3ChartColors() {
  const { theme, palette } = useTheme();

  return useMemo(() => {
    const tokens = PALETTE_CHART_TOKENS[palette][theme];
    return {
      isDark: theme === 'dark',
      palette,
      ...tokens,
    };
  }, [theme, palette]);
}

interface IncomeBreakdownPieChartProps {
  currency: CurrencyCode;
  totalIncome: number;
  slices: IncomeSlice[];
  isDeficit?: boolean;
  activeSliceKey?: string | null;
  onActiveSliceChange?: (key: string | null) => void;
  sizeClassName?: string;
  centerSizeClassName?: string;
  centerAmountClassName?: string;
}

export function IncomeBreakdownPieChart({
  currency,
  totalIncome,
  slices,
  isDeficit = false,
  activeSliceKey = null,
  onActiveSliceChange,
  sizeClassName = 'w-[204px] h-[204px] sm:w-[254px] sm:h-[254px]',
  centerSizeClassName = 'w-[112px] h-[112px] sm:w-[138px] sm:h-[138px]',
  centerAmountClassName = 'text-[17px] sm:text-[22px]',
}: IncomeBreakdownPieChartProps) {
  const colors = useM3ChartColors();
  const validSlices = slices.filter((s) => s.value > 0);
  const displaySlices =
    validSlices.length > 0
      ? validSlices
      : [{ key: '__empty__', name: 'No data', value: 1, color: colors.surfaceHigh }];

  const outerRadiusPct = `${Math.round(DONUT_OUTER_RADIUS_RATIO * 100)}%`;

  return (
    <div className="flex items-center justify-center">
      <div
        className={`relative ${sizeClassName} rounded-full bg-[var(--md-surface-low)] flex items-center justify-center shrink-0 transition-colors`}
        data-testid="income-breakdown-pie"
        onMouseLeave={() => onActiveSliceChange?.(null)}
      >
        <div className="w-full h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <Pie
                data={displaySlices}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="62%"
                outerRadius={outerRadiusPct}
                paddingAngle={validSlices.length > 1 ? DONUT_PADDING_ANGLE : 0}
                cornerRadius={validSlices.length > 1 ? 10 : 0}
                stroke="none"
                startAngle={DONUT_START_ANGLE}
                endAngle={DONUT_START_ANGLE - 360}
                isAnimationActive={false}
                onMouseEnter={(entry) => {
                  const sliceKey = (entry as IncomeSlice)?.key ?? entry?.name;
                  if (validSlices.length > 0 && sliceKey) {
                    onActiveSliceChange?.(String(sliceKey));
                  }
                }}
              >
                {displaySlices.map((entry) => {
                  const entryKey = entry.key ?? entry.name;
                  const dimmed =
                    validSlices.length > 0 && activeSliceKey !== null && activeSliceKey !== entryKey;
                  return (
                    <Cell
                      key={entryKey}
                      fill={isDeficit ? colors.error : entry.color}
                      fillOpacity={dimmed ? 0.34 : 1}
                      style={{ transition: 'fill-opacity 180ms ease' }}
                    />
                  );
                })}
              </Pie>
              {validSlices.length > 0 && (
                <Tooltip
                  wrapperStyle={{ zIndex: 30 }}
                  contentStyle={{
                    backgroundColor: colors.surfaceLowest,
                    borderRadius: '18px',
                    border: `1px solid ${colors.outlineVariant}`,
                    color: colors.onSurface,
                    fontSize: '12px',
                    fontFamily: 'Google Sans Flex, Roboto Flex, sans-serif',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                  }}
                  itemStyle={{ color: colors.onSurface, fontWeight: 600 }}
                  formatter={(value, name) => {
                    const num = Number(value ?? 0);
                    const pct = totalIncome > 0 ? Math.round((num / totalIncome) * 100) : 0;
                    return [`${formatCurrency(num, currency)} (${pct}%)`, String(name)];
                  }}
                />
              )}
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Expressive center label circle */}
        <div
          className={`pointer-events-none absolute ${centerSizeClassName} rounded-full bg-[var(--md-surface-lowest)] flex flex-col items-center justify-center text-center px-2 sm:px-3 transition-colors`}
        >
          <span className="text-[10px] sm:text-[11px] font-semibold tracking-[0.02em] text-[var(--md-on-surface-variant)] leading-tight">
            Monthly Income
          </span>
          <span
            data-testid="kpi-income"
            className={`mt-0.5 sm:mt-1 font-num ${centerAmountClassName} font-bold tracking-[-0.03em] text-[var(--md-on-surface)]`}
          >
            {formatCurrency(totalIncome, currency)}
          </span>
        </div>
      </div>
    </div>
  );
}

interface MonthlyCashflowChartProps {
  currency: CurrencyCode;
  monthlySeries: MonthlyChartPoint[];
}

export function MonthlyCashflowChart({ currency, monthlySeries }: MonthlyCashflowChartProps) {
  const colors = useM3ChartColors();

  return (
    <div className="w-full h-[250px] sm:h-[290px] lg:flex-1 lg:min-h-[250px]" data-testid="monthly-cashflow-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={monthlySeries}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          barCategoryGap="32%"
        >
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={colors.outlineVariant} strokeOpacity={0.5} />
          <XAxis
            dataKey="label"
            axisLine={{ stroke: colors.outlineVariant }}
            tickLine={false}
            tick={{
              fill: colors.onSurfaceVariant,
              fontSize: 12,
              fontFamily: 'Google Sans Flex, Roboto Flex, sans-serif',
              fontWeight: 500,
            }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={58}
            tick={{
              fill: colors.onSurfaceVariant,
              fontSize: 11,
              fontFamily: 'Google Sans Flex, Roboto Flex, sans-serif',
              fontWeight: 500,
            }}
            tickFormatter={(v) => formatCurrency(Number(v), currency, true)}
          />
          <Tooltip
            cursor={{ fill: colors.surfaceHigh, opacity: 0.45 }}
            contentStyle={{
              backgroundColor: colors.surfaceLowest,
              borderRadius: '18px',
              border: `1px solid ${colors.outlineVariant}`,
              color: colors.onSurface,
              fontSize: '12px',
              fontFamily: 'Google Sans Flex, Roboto Flex, sans-serif',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            }}
            labelStyle={{ color: colors.onSurface, fontWeight: 700, marginBottom: '4px' }}
            formatter={(value, name) => [
              formatCurrency(Number(value ?? 0), currency),
              name === 'commitments'
                ? 'Commitments'
                : name === 'spending'
                ? 'Spending'
                : 'Savings',
            ]}
          />
          <Bar
            isAnimationActive={false}
            dataKey="commitments"
            stackId="cashflow"
            fill={colors.commit}
            stroke={colors.surfaceLowest}
            strokeWidth={2}
            radius={[8, 8, 8, 8]}
            maxBarSize={38}
          />
          <Bar
            isAnimationActive={false}
            dataKey="spending"
            stackId="cashflow"
            fill={colors.tertiary}
            stroke={colors.surfaceLowest}
            strokeWidth={2}
            radius={[8, 8, 8, 8]}
            maxBarSize={38}
          />
          <Bar
            isAnimationActive={false}
            dataKey="savings"
            stackId="cashflow"
            fill={colors.primary}
            stroke={colors.surfaceLowest}
            strokeWidth={2}
            radius={[8, 8, 8, 8]}
            maxBarSize={38}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface SavingsTrajectoryChartProps {
  currency: CurrencyCode;
  savingsProjection: ProjectionPoint[];
}

export function SavingsTrajectoryChart({
  currency,
  savingsProjection,
}: SavingsTrajectoryChartProps) {
  const colors = useM3ChartColors();
  const gradientId = `m3SavingsFill-${colors.palette}-${colors.isDark ? 'd' : 'l'}`;

  return (
    <div className="w-full h-[126px]" data-testid="savings-projection-chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={savingsProjection}
          margin={{ top: 6, right: 6, left: 2, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.primary} stopOpacity={0.28} />
              <stop offset="95%" stopColor={colors.primary} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="monthLabel"
            axisLine={false}
            tickLine={false}
            interval={2}
            tick={{
              fill: colors.onSurfaceVariant,
              fontSize: 10,
              fontFamily: 'Google Sans Flex, Roboto Flex, sans-serif',
              fontWeight: 500,
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: colors.surfaceLowest,
              borderRadius: '14px',
              border: `1px solid ${colors.outlineVariant}`,
              color: colors.onSurface,
              fontSize: '11px',
              fontFamily: 'Google Sans Flex, Roboto Flex, sans-serif',
              boxShadow: '0 6px 18px rgba(0,0,0,0.1)',
            }}
            labelStyle={{ color: colors.onSurfaceVariant }}
            formatter={(val) => [formatCurrency(Number(val ?? 0), currency), 'Projected']}
          />
          <Area
            isAnimationActive={false}
            type="monotone"
            dataKey="projectedTotal"
            stroke={colors.primary}
            strokeWidth={3}
            fillOpacity={1}
            fill={`url(#${gradientId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
