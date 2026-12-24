export type CalloutSide = 'left' | 'right';

export interface PieDatum {
  key: string;
  value: number;
}

export interface ComputedSliceAngle {
  key: string;
  value: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  sweepAngle: number;
}

export interface AssignedCallout {
  key: string;
  side: CalloutSide;
  /** Angle (degrees, Recharts polar convention: 90 = top, 0 = right, -90 = bottom, -180 = left). */
  anchorAngle: number;
  /** Unit Y coordinate (sin of negative angle, i.e. -1 top to +1 bottom) for top-to-bottom sorting. */
  sortY: number;
  /** Whether the slice is zero-valued (no visible arc segment on the chart). */
  isZero: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export const DONUT_START_ANGLE = 90;
export const DONUT_PADDING_ANGLE = 3;
export const DONUT_OUTER_RADIUS_RATIO = 0.89;

/**
 * Matches Recharts polarToCartesian convention:
 * 90deg = top (0, -r), 0deg = right (+r, 0), -90deg = bottom (0, +r), -180deg = left (-r, 0).
 */
export function polarToPoint(cx: number, cy: number, radius: number, angleDeg: number): Point {
  const rad = (-angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

/**
 * Exact angle calculation matching Recharts <Pie startAngle={90} endAngle={-270} paddingAngle={...} />.
 * Zero-valued items are excluded from the visible ring geometry.
 */
export function computePieSliceAngles(
  items: PieDatum[],
  startAngle = DONUT_START_ANGLE,
  paddingAngle = DONUT_PADDING_ANGLE,
): ComputedSliceAngle[] {
  const positive = items.filter((item) => item.value > 0);
  if (positive.length === 0) return [];

  const sum = positive.reduce((acc, item) => acc + item.value, 0);
  if (sum <= 0) return [];

  const effectivePadding = positive.length > 1 ? paddingAngle : 0;
  const totalPadding = positive.length > 1 ? positive.length * effectivePadding : 0;
  const realTotalAngle = Math.max(0, 360 - totalPadding);

  const result: ComputedSliceAngle[] = [];
  let prevEndAngle = startAngle;

  for (let i = 0; i < positive.length; i += 1) {
    const item = positive[i];
    const percent = item.value / sum;
    const sliceStart = i === 0 ? startAngle : prevEndAngle - effectivePadding;
    const sweep = percent * realTotalAngle;
    const sliceEnd = sliceStart - sweep;
    const midAngle = (sliceStart + sliceEnd) / 2;

    result.push({
      key: item.key,
      value: item.value,
      startAngle: sliceStart,
      endAngle: sliceEnd,
      midAngle,
      sweepAngle: sweep,
    });

    prevEndAngle = sliceEnd;
  }

  return result;
}

function unitCos(angleDeg: number): number {
  return Math.cos((-angleDeg * Math.PI) / 180);
}

function unitSin(angleDeg: number): number {
  return Math.sin((-angleDeg * Math.PI) / 180);
}

/**
 * Pick an anchor angle inside a slice's angular span that sits cleanly on the requested side.
 * Keeps a small inset from slice borders so pointer dots never touch the rounded corners.
 */
function pickAnchorAngleForSide(slice: ComputedSliceAngle, targetSide: CalloutSide): number {
  const inset = Math.min(8, slice.sweepAngle * 0.2);
  const hi = slice.startAngle - inset;
  const lo = slice.endAngle + inset;
  const candidates: number[] = [];
  const steps = 24;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    candidates.push(hi + (lo - hi) * t);
  }

  // Filter candidates already on the target side
  const matching = candidates.filter((a) =>
    targetSide === 'right' ? unitCos(a) > 0.12 : unitCos(a) < -0.12,
  );
  if (matching.length > 0) {
    // Pick the one furthest out horizontally on that side (closest to equator 0° or -180°)
    return matching.reduce((best, curr) => {
      const bestDist = Math.abs(unitSin(best));
      const currDist = Math.abs(unitSin(curr));
      return currDist < bestDist ? curr : best;
    });
  }

  return slice.midAngle;
}

/**
 * Assigns every breakdown item (including zero-valued KPI rows) to 'left' or 'right',
 * balances sides so neither column is empty when >= 2 items exist, and sorts each side
 * top-to-bottom by anchor Y so leader lines stay parallel and never cross.
 */
export function assignCalloutSides(items: PieDatum[]): AssignedCallout[] {
  if (items.length === 0) return [];

  const angles = computePieSliceAngles(items);
  const angleByKey = new Map(angles.map((a) => [a.key, a]));

  const assigned: AssignedCallout[] = items.map((item, idx) => {
    const angle = angleByKey.get(item.key);
    if (!angle) {
      // Zero-valued item: give a deterministic fallback side balanced across indices
      const fallbackSide: CalloutSide = idx % 2 === 0 ? 'right' : 'left';
      return {
        key: item.key,
        side: fallbackSide,
        anchorAngle: fallbackSide === 'right' ? -45 : -135,
        sortY: 1.05 + idx * 0.01,
        isZero: true,
      };
    }

    const side: CalloutSide = unitCos(angle.midAngle) >= 0 ? 'right' : 'left';
    return {
      key: item.key,
      side,
      anchorAngle: angle.midAngle,
      sortY: unitSin(angle.midAngle),
      isZero: false,
    };
  });

  // Ensure balanced sides when >= 2 items exist:
  // 1) Never leave a side empty
  // 2) Avoid 3-vs-1 / 4-vs-0 lopsided layouts when a slice on the heavy side reaches the lighter side
  const getLeft = () => assigned.filter((a) => a.side === 'left');
  const getRight = () => assigned.filter((a) => a.side === 'right');

  const canReachSide = (slice: ComputedSliceAngle | undefined, side: CalloutSide): boolean => {
    if (!slice) return false;
    const inset = Math.min(6, slice.sweepAngle * 0.2);
    const hi = slice.startAngle - inset;
    const lo = slice.endAngle + inset;
    for (let i = 0; i <= 24; i += 1) {
      const a = hi + (lo - hi) * (i / 24);
      if (side === 'right' ? unitCos(a) > 0.08 : unitCos(a) < -0.08) return true;
    }
    return false;
  };

  if (assigned.length >= 2) {
    let leftItems = getLeft();
    let rightItems = getRight();

    while (Math.abs(leftItems.length - rightItems.length) >= 2 || leftItems.length === 0 || rightItems.length === 0) {
      const heavySide: CalloutSide = leftItems.length > rightItems.length ? 'left' : 'right';
      const lightSide: CalloutSide = heavySide === 'left' ? 'right' : 'left';
      const heavyList = heavySide === 'left' ? leftItems : rightItems;
      const isEmptyLight = (lightSide === 'left' ? leftItems.length : rightItems.length) === 0;

      // Prefer slices that physically extend into the lighter side
      const reachable = heavyList.filter((item) => {
        if (item.isZero) return true;
        return canReachSide(angleByKey.get(item.key), lightSide);
      });

      const candidates = reachable.length > 0 ? reachable : isEmptyLight ? heavyList : [];
      if (candidates.length === 0) break;

      const movable = [...candidates].sort((a, b) => {
        if (a.isZero !== b.isZero) return a.isZero ? -1 : 1;
        const sliceA = angleByKey.get(a.key);
        const sliceB = angleByKey.get(b.key);
        const spanA = sliceA ? sliceA.sweepAngle : 0;
        const spanB = sliceB ? sliceB.sweepAngle : 0;
        if (spanA > 140 && spanB <= 140) return -1;
        if (spanB > 140 && spanA <= 140) return 1;
        return Math.abs(unitCos(a.anchorAngle)) - Math.abs(unitCos(b.anchorAngle));
      })[0];

      if (!movable) break;

      movable.side = lightSide;
      const slice = angleByKey.get(movable.key);
      if (slice) {
        movable.anchorAngle = pickAnchorAngleForSide(slice, lightSide);
        movable.sortY = unitSin(movable.anchorAngle);
      } else {
        movable.anchorAngle = lightSide === 'right' ? -45 : -135;
      }

      leftItems = getLeft();
      rightItems = getRight();
      if (Math.abs(leftItems.length - rightItems.length) <= 1) break;
    }
  }

  // Sort each side strictly top-to-bottom by anchor Y so leader lines never cross
  const sortGroup = (group: AssignedCallout[]) =>
    group.sort((a, b) => {
      if (a.isZero !== b.isZero) return a.isZero ? 1 : -1;
      return a.sortY - b.sortY;
    });

  return [
    ...sortGroup(getLeft()),
    ...sortGroup(getRight()),
  ];
}

/**
 * Builds an SVG path string with a clean radial stub outward from the slice edge,
 * a smooth bend/diagonal toward the label's vertical center, and a horizontal landing
 * segment straight into the item's dot marker.
 */
export function buildLeaderPath(
  anchor: Point,
  target: Point,
  side: CalloutSide,
  center: Point,
  outerRadius: number,
  stubLength = 16,
  horizontalTail = 18,
): string {
  // Direction vector from center through anchor
  const dx = anchor.x - center.x;
  const dy = anchor.y - center.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;

  // Radial stub point outside the donut outer edge
  let elbowX = anchor.x + ux * stubLength;
  const elbowY = anchor.y + uy * stubLength;

  // Ensure the elbow always stays on the label's horizontal side of the center
  const minSideOffset = outerRadius * 0.25;
  if (side === 'right' && elbowX < center.x + minSideOffset) {
    elbowX = center.x + minSideOffset;
  } else if (side === 'left' && elbowX > center.x - minSideOffset) {
    elbowX = center.x - minSideOffset;
  }

  // Horizontal landing point right before target dot
  const landX = side === 'right' ? target.x - horizontalTail : target.x + horizontalTail;

  // Keep horizontal bend sane when viewport is compact
  const clampedLandX =
    side === 'right'
      ? Math.max(elbowX + 4, Math.min(target.x - 4, landX))
      : Math.min(elbowX - 4, Math.max(target.x + 4, landX));

  return `M ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)} L ${elbowX.toFixed(1)} ${elbowY.toFixed(1)} L ${clampedLandX.toFixed(1)} ${target.y.toFixed(1)} L ${target.x.toFixed(1)} ${target.y.toFixed(1)}`;
}
