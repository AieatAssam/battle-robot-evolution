import {test} from 'node:test'
import assert from 'node:assert/strict'
import {groundDrag,groundYaw,surfaceFor} from './terrain.js'
import {start,planRound,valid} from './evolution.js'
import {sampleLeaders} from './diagnostics.js'

test('surface reverses rolling efficiency and dissipates wheel motion during pivots',()=>{
 const omni={wheels:.5},tracks={wheels:1}
 assert.ok(groundDrag(omni)<groundDrag(tracks))
 assert.ok(groundDrag(omni,.7)>groundDrag(tracks,.7))
 assert.equal(groundYaw(omni,.3,2,.18),0)
 for(const surface of [0,.1,.8]){
  const k=groundDrag(omni,surface)
  assert.ok(Math.abs(groundYaw({...omni,surface},.3,2,.18)-k)<1e-12)
 }
})
test('weather is seeded and common across a range, with no inherited terrain',()=>{
 const s=start(827),{jobs,tour}=planRound(s)
 assert.notEqual(surfaceFor(3,827),surfaceFor(3,828))
 assert.equal(surfaceFor(0,827),0)
 for(const {p,island} of jobs){
  assert.ok(p.every(b=>b.surface===tour.sites[island].softness))
  assert.ok(s.pools[island].every(b=>b.surface===undefined))
 }
 s.samples=[sampleLeaders(s,tour)]
 assert.ok(valid(s))
 s.samples[0].leaders[0].interaction=9
 assert.ok(!valid(s))
 s.samples=[]
 s.pools[0][0].surface=-1
 assert.ok(!valid(s))
})

import {disperse} from './evolution.js'
import {runningContact} from './terrain.js'
test('loose material resists lateral roller motion without mutating component definitions',()=>{
 const robot={wheels:.5}
 const dry=runningContact(robot,0).lateral
 assert.ok(dry<runningContact(robot,.8).lateral)
 assert.equal(runningContact(robot,0).lateral,dry)
})
test('young migrants occupy local nests and established adults remain in place',()=>{
 const pools=start(23).pools
 pools.forEach((pool,g)=>pool.forEach((b,i)=>{
  b.home={x:g,y:i,angle:0}
  b.wins=i%2
 }))
 const before=structuredClone(pools)
 disperse(pools,5)
 assert.equal(new Set(pools.flat().map(b=>b.id)).size,32)
 for(const [g,pool] of pools.entries()){
  assert.equal(pool.filter(b=>!before[g].some(x=>x.id===b.id)).length,1)
  for(const [i,b] of pool.entries()){
   assert.deepEqual(b.home,before[g][i].home)
   if(b.wins)assert.deepEqual(b,before[g][i])
  }
 }
})
