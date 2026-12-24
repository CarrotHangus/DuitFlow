import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignCalloutSides,
  buildLeaderPath,
  computePieSliceAngles,
  polarToPoint,
} from './pieCallouts';

test('computePieSliceAngles excludes zero values and matches Recharts clockwise sweep', () => {
  const slices = computePieSliceAngles([
    { key: 'commitments', value: 1200 },
    { key: 'spent', value: 0 },
    { key: 'remaining', value: 1200 },
    { key: 'savings', value: 1200 },
  ]);

  assert.equal(slices.length, 3);
  assert.deepEqual(
    slices.map((s) => s.key),
    ['commitments', 'remaining', 'savings'],
  );
  // First slice starts at 90 degrees (top)
  assert.equal(slices[0].startAngle, 90);
  // Equal 3 slices with 3deg padding: (360 - 9) / 3 = 117deg each
  assert.ok(Math.abs(slices[0].sweepAngle - 117) < 0.001);
  assert.ok(Math.abs(slices[0].endAngle - -27) < 0.001);
  assert.ok(Math.abs(slices[1].startAngle - -30) < 0.001);
  assert.ok(Math.abs(slices[2].endAngle - -267) < 0.001);
});

test('computePieSliceAngles uses full 360 degrees for a single slice', () => {
  const slices = computePieSliceAngles([{ key: 'only', value: 5000 }]);
  assert.equal(slices.length, 1);
  assert.equal(slices[0].startAngle, 90);
  assert.equal(slices[0].endAngle, -270);
  assert.equal(slices[0].sweepAngle, 360);
});

test('polarToPoint places 90deg top, 0deg right, -90deg bottom, -180deg left', () => {
  const top = polarToPoint(100, 100, 50, 90);
  const right = polarToPoint(100, 100, 50, 0);
  const bottom = polarToPoint(100, 100, 50, -90);
  const left = polarToPoint(100, 100, 50, -180);

  assert.ok(Math.abs(top.x - 100) < 0.01 && Math.abs(top.y - 50) < 0.01);
  assert.ok(Math.abs(right.x - 150) < 0.01 && Math.abs(right.y - 100) < 0.01);
  assert.ok(Math.abs(bottom.x - 100) < 0.01 && Math.abs(bottom.y - 150) < 0.01);
  assert.ok(Math.abs(left.x - 50) < 0.01 && Math.abs(left.y - 100) < 0.01);
});

test('assignCalloutSides splits 4 typical slices cleanly across left and right sorted top-to-bottom', () => {
  const result = assignCalloutSides([
    { key: 'commitments', value: 1203.55 },
    { key: 'spent', value: 420 },
    { key: 'remaining', value: 910 },
    { key: 'savings', value: 846.45 },
  ]);

  const left = result.filter((r) => r.side === 'left');
  const right = result.filter((r) => r.side === 'right');

  assert.equal(left.length, 2);
  assert.equal(right.length, 2);
  assert.deepEqual(
    right.map((r) => r.key),
    ['commitments', 'spent'],
  );
  assert.deepEqual(
    left.map((r) => r.key),
    ['savings', 'remaining'],
  );
  // Top-to-bottom sort order prevents crossing lines on each side
  assert.ok(left[0].sortY <= left[1].sortY);
  assert.ok(right[0].sortY <= right[1].sortY);
});

test('assignCalloutSides rebalances 45/20/7/27 demo split to 2 left and 2 right', () => {
  const result = assignCalloutSides([
    { key: 'commitments', value: 3184 },
    { key: 'spent', value: 1405 },
    { key: 'remaining', value: 503 },
    { key: 'savings', value: 1908 },
  ]);

  const left = result.filter((r) => r.side === 'left');
  const right = result.filter((r) => r.side === 'right');

  assert.equal(left.length, 2);
  assert.equal(right.length, 2);
  assert.deepEqual(
    right.map((r) => r.key),
    ['commitments', 'spent'],
  );
  assert.deepEqual(
    left.map((r) => r.key),
    ['savings', 'remaining'],
  );
});

test('assignCalloutSides never leaves a side empty even with extreme skewed slices', () => {
  const result = assignCalloutSides([
    { key: 'commitments', value: 960 },
    { key: 'remaining', value: 20 },
    { key: 'savings', value: 20 },
  ]);

  const left = result.filter((r) => r.side === 'left');
  const right = result.filter((r) => r.side === 'right');

  assert.ok(left.length >= 1, 'Expected at least 1 item on the left');
  assert.ok(right.length >= 1, 'Expected at least 1 item on the right');
});

test('buildLeaderPath starts at anchor point and ends at target point', () => {
  const center = { x: 300, y: 150 };
  const outerRadius = 100;
  const anchor = polarToPoint(center.x, center.y, outerRadius, 25);
  const target = { x: 470, y: 95 };

  const path = buildLeaderPath(anchor, target, 'right', center, outerRadius, 16, 18);
  assert.ok(path.startsWith(`M ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)}`));
  assert.ok(path.endsWith(`L ${target.x.toFixed(1)} ${target.y.toFixed(1)}`));
});
