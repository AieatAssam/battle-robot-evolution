import test from 'node:test';
import assert from 'node:assert/strict';
import { route } from './router.js';

function pad(x, y, net, diameter = 0.9) {
  return { x: x * 1.27, y: y * 1.27, net, diameter };
}

test('routes crossing signals on separate layers and skips the inner-plane nets', () => {
  const result = route([
    pad(1, 3, 'ROW'), pad(5, 3, 'ROW'),
    pad(3, 1, 'COLUMN'), pad(3, 5, 'COLUMN'),
    pad(1, 1, 'GND'), pad(5, 5, 'GND'),
    pad(1, 5, 'VCC'), pad(5, 1, 'VCC'),
  ], 7.62, 7.62);

  assert.deepEqual(result.unrouted, []);
  assert.deepEqual(result.vias, []);
  assert.deepEqual(result.tracks.map(({ net, layer }) => ({ net, layer })), [
    { net: 'ROW', layer: 'F.Cu' },
    { net: 'COLUMN', layer: 'B.Cu' },
  ]);
});

test('maintains trace clearance around NC and plane pads', () => {
  const obstacles = [pad(2, 2, null, 1.2), pad(3, 2, 'GND', 1.2)];
  const result = route([
    pad(1, 2, 'SIGNAL'), pad(4, 2, 'SIGNAL'),
    ...obstacles,
  ], 6.35, 5.08);

  assert.deepEqual(result.unrouted, []);
  assert.ok(result.tracks.length > 1);
  for (const { x1, y1, x2, y2 } of result.tracks) {
    for (const { x, y, diameter } of obstacles) {
      const dx = x - Math.max(Math.min(x1, x2), Math.min(x, Math.max(x1, x2)));
      const dy = y - Math.max(Math.min(y1, y2), Math.min(y, Math.max(y1, y2)));
      assert.ok(Math.hypot(dx, dy) >= diameter / 2 + 0.3 - 1e-8);
    }
  }
});

test('reports a signal that is isolated by pad copper on both layers', () => {
  const wall = [0, 1, 2, 3, 4].map(y => pad(2, y, null, 1.2));
  const result = route([
    pad(1, 2, 'ISOLATED'), pad(3, 2, 'ISOLATED'),
    ...wall,
  ], 5.08, 5.08);

  assert.deepEqual(result, { tracks: [], vias: [], unrouted: ['ISOLATED'] });
});

test('joins two signal layers with a via clear of every through-hole pad', () => {
  const pads = [[2, 4], [5, 8], [7, 7], [3, 8], [2, 1], [2, 6], [1, 7], [5, 4]]
    .map(([x, y], index) => pad(x, y, 'SIGNAL' + Math.floor(index / 2)));
  const result = route(pads, 11.43, 11.43);

  assert.deepEqual(result.unrouted, []);
  assert.ok(result.vias.length > 0);
  for (const { x, y, net } of result.vias) {
    for (const p of pads) {
      assert.ok(Math.hypot(x - p.x, y - p.y) >= p.diameter / 2 + 0.5 - 1e-8);
    }
    for (const layer of ['F.Cu', 'B.Cu']) {
      assert.ok(result.tracks.some(track => track.net === net && track.layer === layer &&
        ((track.x1 === x && track.y1 === y) || (track.x2 === x && track.y2 === y))));
    }
  }
});
