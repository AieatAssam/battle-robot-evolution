import test from 'node:test';
import assert from 'node:assert/strict';
import { inputs, ops, makeCircuit, tickCircuit, mutateCircuit, bench, verilog } from './logic.js';

const seq = (n) => () => ((n = (n + 1) % 97) / 97);

test('circuit has 16 ordered gates and always avoids detected edges', () => {
  const gates = makeCircuit(seq(0));
  assert.equal(gates.length, 16);
  gates.forEach((g, i) => {
    assert.ok(ops.includes(g.op));
    assert.ok(g.a < inputs.length + i);
    assert.ok(g.b < inputs.length + i);
  });
  for (const sensors of [
    [true,false,true,false,false,false,false,false],
    [false,true,true,false,false,false,false,false],
    [true,true,true,true,false,false,false,false],
    [true,true,true,false,true,false,false,false],
  ]) {
    const signals = tickCircuit(gates, sensors, []);
    // Positive side edge must produce negative torque, and vice versa.
    if (sensors[3]) assert.deepEqual(signals.slice(-2), [true,false]);
    if (sensors[4]) assert.deepEqual(signals.slice(-2), [false,true]);
  }
});

test('outputs pursue close targets and contact, while true sensor is fixed', () => {
  const gates = makeCircuit();
  let s = tickCircuit(gates, [true,false,true,false,false,false,false,false], []);
  assert.deepEqual(s.slice(-2), [false,true]);
  s = tickCircuit(gates, [false,true,true,false,false,false,false,false], []);
  assert.deepEqual(s.slice(-2), [true,false]);
  s = tickCircuit(gates, [false,false,true,false,false,false,true,false], []);
  assert.deepEqual(s.slice(-2), [true,true]);
  assert.equal(s[8], true);
});

test('combinational primitives implement their truth tables', () => {
  // Input rows count in binary from 000 to 111, with a as the high bit.
  const truthTables = {
    AND: '00000011', OR: '00111111', XOR: '00111100',
    NAND: '11111100', NOR: '11000000', XNOR: '11000011',
    NOT: '11110000', BUF: '00001111', MUX: '01010011',
    PARITY3: '01101001', AOI21: '10101000', OAI21: '11101010',
    MAJ: '00010111', IMPLIES: '11110011', NIMPLIES: '00001100',
  };
  for (const [op, expected] of Object.entries(truthTables)) {
    const actual = [];
    for (let row = 0; row < 8; row++) {
      const sensors = [Boolean(row & 4), Boolean(row & 2), Boolean(row & 1)];
      actual.push(Number(tickCircuit([{ op, a: 0, b: 1, c: 2 }], sensors)[9]));
    }
    assert.equal(actual.join(''), expected, op);
  }
  assert.equal(tickCircuit([{ op: 'MAJ', a: 0, b: 1 }], [true, false])[9], true);
  assert.equal(tickCircuit([{ op: 'MUX', a: 0, b: 1 }], [false, true])[9], true);
});

test('clocked primitives expose stored state and sample on a shared edge', () => {
  const storedOps = ['SET_RESET', 'TOGGLE', 'DELAY', 'LATCH', 'SAMPLE'];
  const gates = storedOps.map(op => ({ op, a: 0, b: 1 }));
  gates.push({ op: 'DELAY', a: 9 }, { op: 'BUF', a: 9 });
  const memory = [];
  const step = (a, b) => tickCircuit(gates, [a, b], memory).slice(9).map(Number).join('');

  assert.equal(step(true, true), '0000000');
  assert.equal(step(false, false), '1111101');
  assert.equal(step(false, true), '1101111');
  assert.equal(step(false, false), '0101010');
  assert.equal(step(false, false), '0101000');
});

test('edge detectors emit one cycle for each selected transition', () => {
  const gates = ['RISING', 'FALLING', 'PULSE'].map(op => ({ op, a: 0 }));
  const memory = [];
  const result = [false, true, true, false, false, true].map(a =>
    tickCircuit(gates, [a], memory).slice(9).map(Number).join(''));
  assert.deepEqual(result, ['000', '101', '000', '011', '000', '101']);
});

test('exports show distinct input pins and common-edge state updates', () => {
  const gates = [
    { op: 'MUX', a: 0, b: 1, c: 2 },
    { op: 'MAJ', a: 0, b: 1 },
    { op: 'SET_RESET', a: 9, b: 10 },
    { op: 'DELAY', a: 11 },
    { op: 'PULSE', a: 11 },
  ];
  const svg = bench(gates);
  assert.match(svg, /^<svg/);
  assert.match(svg, />0, 1, 2</);
  assert.match(svg, />0, 1, 8</);

  const rtl = verilog(gates);
  assert.match(rtl, /module virtual_sumo/);
  assert.ok(rtl.includes('assign s[9] = (s[0] ? s[1] : s[2]);'));
  assert.ok(rtl.includes('assign s[11] = state[2];'));
  assert.ok(rtl.includes('always @(posedge tick) state[2] <= (s[9] | (state[2] & ~s[10]));'));
  assert.ok(rtl.includes('assign s[12] = state[3];'));
  assert.ok(rtl.includes('always @(posedge tick) state[3] <= s[11];'));
  assert.ok(rtl.includes('assign s[13] = (s[11] ^ state[4]);'));
});

test('mutation is in place and preserves valid earlier references', () => {
  const gates = makeCircuit(), ref = gates;
  mutateCircuit(gates, () => 0.99);
  assert.equal(gates, ref);
  gates.forEach((g, i) => {
    assert.ok(ops.includes(g.op));
    assert.ok(g.a >= 0 && g.a < inputs.length + i);
    assert.ok(g.b >= 0 && g.b < inputs.length + i);
  });
});

test('consensus holds on disagreement and JK toggles on simultaneous inputs', () => {
  const gates = ['CONSENSUS', 'JK'].map(op => ({op, a: 0, b: 1}));
  const memory = [];
  const trace = [[1,1],[1,0],[0,1],[1,1],[1,1],[0,0],[0,0]].map(row =>
    tickCircuit(gates, row, memory).slice(9).map(Number).join(''));
  assert.deepEqual(trace, ['00','11','11','10','11','10','00']);
});

test('synchronous clear overrides capture and toggle at the sampling edge', () => {
  const gates = [{ op: 'D_ENABLE_CLEAR', a: 0, b: 1, c: 2 }, { op: 'T_CLEAR', a: 0, b: 2 }];
  const memory = [];
  const trace = [[1,1,0],[0,0,0],[1,1,1],[0,0,0]].map(row =>
    tickCircuit(gates, row, memory).slice(9));
  assert.deepEqual(trace, [[false,false],[true,true],[true,true],[false,false]]);
});
