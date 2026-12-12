import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCircuit, ops, tickCircuit } from './logic.js';
import { lower } from './lower.js';

function compareCycles(gates, sensorFrames) {
  const { nands, ffs, signals } = lower(gates);
  const memory = [];
  let state = ffs.map(() => false);
  for (const sensors of sensorFrames) {
    const nets = new Map([['VCC', true]]);
    for (let i = 0; i < 8; i++) nets.set(`IN${i}`, Boolean(sensors[i]));
    ffs.forEach(({ q }, i) => {
      assert.equal(nets.has(q), false, `duplicate driver for ${q}`);
      nets.set(q, state[i]);
    });
    const read = (name) => {
      assert.ok(nets.has(name), `unavailable net ${name}`);
      return nets.get(name);
    };
    for (const { a, b, y } of nands) {
      assert.equal(nets.has(y), false, `duplicate driver for ${y}`);
      const left = read(a), right = read(b);
      nets.set(y, !(left && right));
    }
    assert.deepEqual(signals.map(read), tickCircuit(gates, sensors, memory));
    state = ffs.map(({ d }) => read(d));
  }
}

test('all lowered operations agree with the logic bench across input transitions', () => {
  const frames = Array.from({ length: 64 }, (_, i) => {
    const row = ((i >> 3) + i) & 7;
    return [Boolean(row & 4), Boolean(row & 2), Boolean(row & 1)];
  });
  for (const op of ops) {
    compareCycles([{ op, a: 0, b: 1, c: 2 }], frames);
    compareCycles([{ op, a: 0, b: 1 }], frames);
  }
});

test('lowered circuits agree on every signal across mixed randomized cycles', () => {
  let seed = 42;
  const pick = (size) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * size);
  };
  const frames = Array.from({ length: 32 }, () => Array.from({ length: 8 }, () => Boolean(pick(2))));
  compareCycles(makeCircuit(), frames);
  for (let circuit = 0; circuit < 32; circuit++) {
    const gates = Array.from({ length: 16 }, (_, i) => {
      const gate = { op: ops[pick(ops.length)], a: pick(9 + i), b: pick(9 + i) };
      if (pick(2)) gate.c = pick(9 + i);
      return gate;
    });
    compareCycles(gates, frames);
  }
});

test('lowering shares identical NANDs and maps buffer outputs directly', () => {
  const gates = [
    { op: 'NAND', a: 0, b: 1 },
    { op: 'NAND', a: 1, b: 0 },
    { op: 'BUF', a: 9 },
  ];
  const { nands, ffs, signals } = lower(gates);
  assert.equal(nands.length, 1);
  assert.equal(ffs.length, 0);
  assert.deepEqual(signals.slice(9), Array(3).fill(nands[0].y));
});
