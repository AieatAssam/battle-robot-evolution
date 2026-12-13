import {test} from 'node:test'
import assert from 'node:assert/strict'
import {init,fight} from './sim.js'
import {start,random} from './evolution.js'
import {fixedPolicy} from './league.js'
import {replayStudy} from './replay-study.js'

test('replay controls preserve the checkpoint and leave stateless policies unchanged',async()=>{
 await init()
 const bots=start(15).pools[0].slice(0,2).map((b,i)=>({...b,gates:fixedPolicy(3*i),field:1}))
 const seed=334
 const w=fight(...bots,random({seed})).winner
 const detail={bots,seed,w},prior=structuredClone(detail)
 assert.deepEqual(replayStudy(detail),bots.map(()=>({reset:w,clock:w,dark:w,mirror:w})))
 assert.deepEqual(detail,prior)
 assert.equal(replayStudy({...detail,w:w===0?1:0}),null)
})
