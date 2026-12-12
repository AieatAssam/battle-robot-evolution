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
