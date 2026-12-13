import test from 'node:test';
import assert from 'node:assert/strict';
import { temporal } from './temporal.js';

const blank = () => Array.from({ length: 16 }, () => ({ op: 'BUF', a: 8 }));

test('constant clocks do not count as sensor channels', () => {
  const gates = blank();
  gates[14] = { op: 'TOGGLE', a: 8 };
  gates[15] = { op: 'TOGGLE', a: 8 };
  assert.deepEqual(temporal(gates), { channels: 0, delayed: 0, context: 0 });
});

test('counts present and delayed-only sensor effects', () => {
  const gates = blank();
  gates[14] = { op: 'BUF', a: 0 };
  gates[15] = { op: 'BUF', a: 0 };
  assert.deepEqual(temporal(gates), { channels: 1, delayed: 0, context: 0 });

  gates[0] = { op: 'DELAY', a: 0 };
  gates[14] = { op: 'BUF', a: 9 };
  gates[15] = { op: 'BUF', a: 9 };
  assert.deepEqual(temporal(gates), { channels: 1, delayed: 1, context: 0 });
});

test('detects a distant cue whose effect depends on a later independent cue', () => {
  const gates = blank();
  gates[0] = { op: 'LATCH', a: 0, b: 8 };
  gates[1] = { op: 'LATCH', a: 1, b: 8 };
  gates[14] = { op: 'AND', a: 9, b: 10 };
  gates[15] = { op: 'BUF', a: 14 + 9 };
  assert.deepEqual(temporal(gates), { channels: 2, delayed: 2, context: 2 });
});
