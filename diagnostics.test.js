import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCircuit } from './logic.js';
import { diagnose } from './diagnostics.js';

test('diagnose returns compact deterministic circuit behavior metrics', () => {
  const gates = makeCircuit(() => 0);
  const a = diagnose({ gates });
  const b = diagnose(gates);
  assert.deepEqual(a, b);
  assert.deepEqual(Object.keys(a), ['depth', 'sensory', 'memory', 'spin', 'constant', 'connected']);
  assert.equal(a.sensory.length, 8);
  assert.deepEqual(a.memory.lags, [2, 5, 7]);
  assert.equal(a.memory.causal.length, 3);
  assert.ok(a.connected > 0 && a.connected <= gates.length);
  for (const value of [...a.sensory, ...a.memory.causal, a.memory.score, a.spin, a.constant])
    assert.ok(value >= 0 && value <= 1);
});

test('disconnected gates do not affect active depth or connected count', () => {
  const gates = makeCircuit(() => 0);
  const before = diagnose(gates);
  gates[0] = { op: 'AND', a: 0, b: 1 };
  const after = diagnose(gates);
  assert.equal(after.connected, before.connected);
  assert.equal(after.depth, before.depth);
});

import {observeMotion} from './diagnostics.js'
test('a closed path is not a pivot, and a timer cannot retain a directional cue',()=>{
 const frames=Array.from({length:11},(_,i)=>[
  {id:1,x:.5,y:.5,angle:i},{id:2,x:i%2*.02,y:.5,angle:i}
 ])
 const m=observeMotion(frames)
 assert.equal(m.get(1).pivot,true)
 assert.equal(m.get(2).pivot,false)
 const g=makeCircuit()
 g[14]={op:'TOGGLE',a:8,b:0}
 g[15]={op:'BUF',a:8,b:0}
 assert.equal(diagnose(g).memory.score,0)
 g[14]={op:'SET_RESET',a:0,b:1}
 assert.ok(diagnose(g).memory.score>0)
})
