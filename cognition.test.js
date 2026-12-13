import test from 'node:test'
import assert from 'node:assert/strict'
import {probe,randomCircuit,variant,driftSpareGate} from './cognition.js'
import {inputs,makeCircuit,ops,tickCircuit} from './logic.js'
test('identical inputs with opposite histories require retained direction',()=>{
 const g=makeCircuit()
 const basic=probe(g)
 assert.equal(basic.recall,0)
 g[7]={op:'SET_RESET',a:0,b:1}
 g[8]={op:'SET_RESET',a:1,b:0}
 const retained=probe(g)
 assert.equal(retained.recall,12)
 assert.equal(retained.recovery,12)
 assert.ok(retained.score>basic.score)
})
test('constant turns stay at chance and mutation leaves parents intact',()=>{
 const g=makeCircuit()
 g[14]={op:'BUF',a:8,b:0}
 g[15]={op:'NOT',a:8,b:0}
 assert.equal(probe(g).recall,6)
 const before=structuredClone(g)
 variant(g,()=>.1)
 assert.deepEqual(g,before)
})

function assertLegal(gates){
 assert.equal(gates.length,16)
 for(const [index,gate] of gates.entries()){
  assert.ok(ops.includes(gate.op))
  for(const pin of ['a','b','c'].filter(pin=>pin in gate)){
   assert.ok(Number.isInteger(gate[pin])&&gate[pin]>=0&&gate[pin]<inputs.length+index)
  }
 }
}

test('random founders use legal feedforward wiring and vary by seed',()=>{
 const seeded=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)
 const first=randomCircuit(seeded(1))
 assert.deepEqual(first,randomCircuit(seeded(1)))
 assert.notDeepEqual(first,randomCircuit(seeded(2)))
 for(let seed=1;seed<=20;seed++){
  const rng=seeded(seed)
  const parent=randomCircuit(rng)
  assertLegal(parent)
  for(const gate of parent.filter(gate=>['MUX','MAJ'].includes(gate.op)))assert.ok('c' in gate)
  for(let trial=0;trial<20;trial++)assertLegal(variant(parent,rng))
 }
})

test('duplication keeps external wires, remaps copied dependencies, and reconnects downstream',()=>{
 const parent=makeCircuit()
 parent[1]={op:'MAJ',a:9,b:6,c:9}
 const before=structuredClone(parent)
 const draws=[0,.08,0,0,0]
 const child=variant(parent,()=>draws.shift())
 assert.deepEqual(child[2],parent[0])
 assert.deepEqual(child[3],{op:'MAJ',a:11,b:6,c:11})
 assert.equal(child[4].a,12)
 assert.deepEqual(parent,before)
})

test('wire insertion recruits a spare gate and preserves an implicit MUX branch',()=>{
 const parent=Array.from({length:16},()=>({op:'BUF',a:0,b:0}))
 parent[15]={op:'MUX',a:1,b:2}
 const draws=[.25,.3,0,0,0,0,0]
 const child=variant(parent,()=>draws.shift())
 assert.deepEqual(child[0],{op:'AND',a:2,b:0})
 assert.deepEqual(child[15],{op:'MUX',a:1,b:9,c:2})
 assert.deepEqual(child[14],parent[14])
})

test('neutral drift edits a disconnected gate without changing either output',()=>{
 const parent=Array.from({length:16},()=>({op:'BUF',a:0,b:0}))
 parent[0]={op:'NOT',a:1,b:0}
 const child=structuredClone(parent)
 let draws=0
 driftSpareGate(child,()=>{draws++;return 0})
 assert.notDeepEqual(child[0],parent[0])
 assert.deepEqual(child.slice(1),parent.slice(1))
 for(let mask=0;mask<256;mask++){
  const sensors=Array.from({length:8},(_,i)=>Boolean(mask&(1<<i)))
  const before=[],after=[]
  for(let tick=0;tick<4;tick++){
   const sample=[...sensors,true]
   const a=tickCircuit(parent,sample,before)
   const b=tickCircuit(child,sample,after)
   assert.deepEqual(b.slice(23,25),a.slice(23,25))
  }
 }
 assert.ok(draws>=2)
})
