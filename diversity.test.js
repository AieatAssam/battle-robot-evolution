import test from 'node:test'
import assert from 'node:assert/strict'
import {historyDependent,behavioralKey,diverseBrood} from './diversity.js'
import {makeCircuit} from './logic.js'
import {variant} from './cognition.js'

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
 const rng=random()
 const [parentKey,firstKey,secondKey]=brood.map(behavioralKey)
 const keys=Array.from({length:12},()=>behavioralKey(variant(parent,rng)))
 const distance=(a,b)=>[...a].filter((value,i)=>value!==b[i]).length
 assert.equal(distance(firstKey,parentKey),Math.max(...keys.map(key=>distance(key,parentKey))))
 const alternatives=keys.filter(k=>k!==parentKey&&k!==firstKey)
 assert.equal(distance(secondKey,parentKey),Math.min(...alternatives.map(k=>distance(k,parentKey))))
 assert.deepEqual(parent,before)
})

test('repeated mutations terminate without adding equivalent motor outputs',()=>{
 const parent=makeCircuit()
 let draws=0
 // Every signal feeding the final gate is high, including the mutated pin.
 const constant=Array.from({length:16},()=>({op:'BUF',a:8,b:0}))
 const brood=diverseBrood(constant,()=>{
  draws++
  return .99
 })
 assert.ok(draws<300)
 assert.equal(brood.length,1)
 assert.equal(brood[0],constant)
 const repeated=diverseBrood(parent,()=>0)
 assert.equal(repeated.length,2)
 assert.notEqual(behavioralKey(repeated[0]),behavioralKey(repeated[1]))
})

test('history dependence requires different commands on matched present inputs',()=>{
 const gates=Array.from({length:16},()=>({op:'BUF',a:0,b:0}))
 assert.equal(historyDependent(gates),false)
 gates[15]={op:'TOGGLE',a:8,b:0}
 assert.equal(historyDependent(gates),false)
 gates[15]={op:'DELAY',a:0,b:0}
 assert.equal(historyDependent(gates),true)
})

test('rare simultaneous cues and long pipelines survive the duplicate filter',()=>{
 const base=makeCircuit()
 base[14]={op:'NOT',a:8,b:0}
 const rare=structuredClone(base)
 rare[14]={op:'AND',a:5,b:3}
 assert.notEqual(behavioralKey(rare),behavioralKey(base))
 const pipeline=structuredClone(base)
 for(let i=0;i<=14;i++)pipeline[i]={op:'DELAY',a:i?8+i:0,b:0}
 assert.notEqual(behavioralKey(pipeline),behavioralKey(base))
})
