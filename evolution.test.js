import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,replay,valid,upgrade} from './evolution.js'
import {init} from './sim.js'
test('checkpoint, replay, migration and survival',async()=>{
 await init()
 const s=start(19)
 for(let i=0;i<5;i++){
  const b=advance(s)
  assert.ok(valid(s))
  const ids=s.pools.flat().map(x=>x.id)
  assert.equal(new Set(ids).size,32)
  assert.ok(ids.includes(b.bots[b.w].id))
  assert.ok(!ids.includes(b.bots[1-b.w].id))
  assert.equal(replay(b).at(-1)[0].energy,b.stats[0].energy)
 }
 const copy=JSON.parse(JSON.stringify(s))
 assert.deepEqual(advance(copy),advance(s))
 copy.pools[0][0].gates[0].a=100
 assert.ok(!valid(copy))
 console.log('vault',s.vault.length,s.history)
})

test('random founders retain wiring mode across saves while old saves remain valid',()=>{
 const s=start(29,{randomWiring:1})
 assert.equal(s.randomWiring,true)
 assert.deepEqual(s,start(29,{randomWiring:1}))
 assert.equal(new Set(s.pools.flat().map(b=>JSON.stringify(b.gates))).size,32)
 assert.ok(valid(JSON.parse(JSON.stringify(s))))
 assert.notDeepEqual(s.pools[0][0].gates,start(29).pools[0][0].gates)
 s.randomWiring='yes'
 assert.ok(!valid(s))
 delete s.randomWiring
 assert.ok(valid(s))
})
test('physical genes seed, migrate, and validate',()=>{
 const legacy=start(7), random=start(7,{randomWiring:true}), custom=start(7,{length:1.4,width:.7,bevel:1.2})
 assert.ok(legacy.pools.flat().every(b=>b.length===1&&b.width===1&&b.bevel===1))
 assert.ok(random.pools.flat().every(b=>[b.length,b.width,b.bevel].every(n=>n>=.5&&n<=1.5)))
 assert.ok(custom.pools.flat().every(b=>b.length===1.4&&b.width===.7&&b.bevel===1.2))
 const old=JSON.parse(JSON.stringify(legacy));for(const b of old.pools.flat())for(const k of ['length','width','bevel'])delete b[k]
 upgrade(old);assert.ok(old.pools.flat().every(b=>b.length===1&&b.width===1&&b.bevel===1));assert.ok(valid(old))
 old.pools[0][0].bevel=2;assert.ok(!valid(old))
})

test('branch completion order preserves ancestry, transfers, RNG and replay',async()=>{
 const {planRound,solveIsland,finishRound}=await import('./evolution.js')
 await init()
 const state=start(29,{groups:8,randomWiring:1})
 const {jobs,seed}=planRound(state)
 const results=jobs.map(solveIsland)
 const second=structuredClone(state)
 finishRound(state,seed,results)
 finishRound(second,seed,structuredClone(results).reverse())
 assert.deepEqual(state,second)
 assert.equal(state.events.length,32)
 assert.equal(new Set(state.events.flatMap(e=>e.parents)).size,64)
 assert.equal(new Set(state.pools.flat().map(b=>b.id)).size,64)
 const checkpoint=JSON.parse(JSON.stringify(state))
 assert.ok(valid(checkpoint))
 for(const event of checkpoint.events.slice(0,4)){
  const d=event.detail
  assert.deepEqual(d.bots.map(b=>b.id),event.parents)
  assert.equal(d.w===null?null:d.bots[d.w].id,event.winner)
  assert.equal(replay(d).at(-1)[0].energy,d.stats[0].energy)
 }
 checkpoint.events[0].detail.bots[0].gates[0].a=99
 assert.equal(valid(checkpoint),false)
})
