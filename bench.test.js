import test from 'node:test';
import assert from 'node:assert/strict';
import { bench, inputs, makeCircuit } from './logic.js';

test('bench exports a connected, indexed schematic for every input and gate pin', () => {
  const gates = makeCircuit();
  gates[0] = { op: 'MUX', a: 2, b: 1, c: 8 };
  const svg = bench(gates);
  assert.match(svg, /^<svg .*<\/svg>$/);
  for (let i = 0; i < inputs.length; i++) assert.match(svg, new RegExp(`${i}: ${inputs[i]}`));
  gates.forEach((g, i) => {
    assert.match(svg, new RegExp(`${inputs.length + i}: ${g.op}`));
  });
  assert.match(svg, /<path /);
  assert.match(svg, /2, 1, 8/);
  assert.match(svg, /viewBox="0 0 \d+ \d+"/);
});

test('bench handles an empty circuit', () => {
  assert.match(bench([]), /No gate outputs/);
});
