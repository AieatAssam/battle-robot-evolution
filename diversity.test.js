import test from 'node:test'
import assert from 'node:assert/strict'
import {behavioralKey,diverseBrood} from './diversity.js'
import {makeCircuit} from './logic.js'
import {probe} from './cognition.js'

test('motor signatures ignore silent edits and exercise cue-sensitive outputs',()=>{
 const parent=makeCircuit()
 const silent=structuredClone(parent)
 silent[13]={op:'TOGGLE',a:8,b:0}
 assert.equal(behavioralKey(parent),behavioralKey(silent))

 const buffer=(input,op='BUF')=>{
  const gates=structuredClone(parent)
  gates[14]={op,a:input,b:0}
  gates[15]={op:'NOT',a:8,b:0}
  return behavioralKey(gates)
 }
 const keys=[...Array.from({length:8},(_,i)=>buffer(i)),buffer(0,'DELAY')]
 assert.equal(new Set(keys).size,keys.length)
})

test('a brood keeps the parent and returns distinct deterministic alternatives',()=>{
 const random=()=>{
  let state=812
  return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/2**32)
 }
 const parent=makeCircuit()
 const before=structuredClone(parent)
 const brood=diverseBrood(parent,random())
 assert.equal(brood[0],parent)
 assert.equal(brood.length,3)
 assert.deepEqual(brood,diverseBrood(parent,random()))
 assert.equal(new Set(brood.map(behavioralKey)).size,brood.length)
 assert.ok(probe(brood[1]).score>=probe(brood[2]).score)
 assert.deepEqual(parent,before)
})

test('repeated mutations terminate without adding equivalent motor outputs',()=>{
 const parent=makeCircuit()
 let draws=0
 const brood=diverseBrood(parent,()=>{
  draws++
  return .99
 })
 assert.ok(draws<300)
 assert.equal(brood.length,1)
 assert.equal(brood[0],parent)
 const repeated=diverseBrood(parent,()=>0)
 assert.equal(repeated.length,2)
 assert.notEqual(behavioralKey(repeated[0]),behavioralKey(repeated[1]))
})
