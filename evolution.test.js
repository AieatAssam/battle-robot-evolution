import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,replay,valid} from './evolution.js'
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
