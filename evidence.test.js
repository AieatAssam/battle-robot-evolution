import test from 'node:test'
import assert from 'node:assert/strict'
import {start,valid} from './evolution.js'
import {debut,transplant,sampleArchive} from './evidence.js'

test('matched control restores all altered gates, preserves unrelated changes, and runs once',()=>{
 const s=start(7)
 const child=s.pools[1][2]
 const before=structuredClone(child.gates)
 transplant(child,{part:'left',from:1,value:[[14,{op:'BUF',a:8,b:1}],[2,{op:'NOT',a:0,b:0}]]})
 child.inherited=true
 s.transfers++
 assert.ok(valid(JSON.parse(JSON.stringify(s))))
 const original=structuredClone(child.gates)
 debut(s,child,true,copy=>{
  assert.deepEqual(copy.gates,before)
  return false
 })
 assert.deepEqual(child.gates,original)
 assert.equal(child.controlCopy,undefined)
 assert.deepEqual(s.evidence.left,{helped:1,same:0,hurt:0})
 child.wins++
 debut(s,child,true,()=>assert.fail())
 assert.ok(valid(s))
 s.evidence.left.helped=2
 assert.ok(!valid(s))
})

test('identical grafts are ignored and a harmful physical transfer is recorded',()=>{
 const s=start(77),b=s.pools[0][0],prior=b.mass
 transplant(b,{part:'mass',value:prior,from:99})
 assert.equal(b.controlCopy,undefined)
 transplant(b,{part:'mass',value:1.5,from:99})
 b.inherited=true
 s.transfers++
 debut(s,b,false,c=>c.mass===prior)
 assert.equal(s.evidence.mass.hurt,1)
 s.vault=[{part:'mass'},{part:'grip'}]
 let i=0
 assert.equal(sampleArchive(s,a=>a[i++],()=>.5).part,'grip')
 assert.equal(sampleArchive(s,a=>a[0],()=>0).part,'mass')
})

test('invalid restoration patches cannot introduce forward references',()=>{
 const s=start(19),b=s.pools[0][0]
 b.inherited=true
 b.controlCopy={part:'left',from:9,value:[[1,{op:'BUF',a:99,b:0}]]}
 assert.ok(!valid(s))
})
