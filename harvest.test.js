import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,extract,harvest,archive} from './harvest.js'
import {start,valid} from './evolution.js'
const stats={control:.5,energy:.2,damage:.1}
test('all beneficial traits survive a loss, harmful ones do not',()=>{
 const [a,b]=start(42).pools[0]
 Object.assign(b,structuredClone(a),{id:2,mass:1.5,power:.5,capacity:1.5})
 const vault=[]
 const ranked=[]
 const best=harvest(a,b,stats,vault,x=>x.mass+x.power+20*x.capacity,ranked)
 assert.deepEqual(ranked.map(x=>x.part),['capacity','mass'])
 assert.equal(best.part,'capacity')
 assert.deepEqual(vault.map(v=>v.part),['capacity','mass'])
 assert.equal(harvest(a,b,{...stats,damage:.9},vault,()=>assert.fail()),undefined)
 archive(vault,{...best,gain:.001},stats)
 assert.equal(vault[0].gain,best.gain)
 archive(vault,best,{...stats,energy:.99})
 assert.equal(vault.length,3)
})
test('graft includes upstream gates and maintains independent copies',()=>{
 const [a,b]=start(0).pools[0]
 b.gates[14]={op:'MUX',a:0,b:1,c:10}
 b.gates[1]={op:'BUF',a:2,b:2}
 const value=extract(b,'left')
 apply(a,{part:'left',value})
 assert.deepEqual(extract(a,'left'),value)
 assert.notEqual(a.gates[1],b.gates[1])
})
test('shape genes can be harvested and archived',()=>{
 const [a,b]=start(11).pools[0];a.length=1.4;b.length=.6
 const vault=[],best=harvest(a,b,stats,vault,x=>-x.length)
 assert.equal(best.part,'length');assert.equal(vault[0].part,'length')
 assert.equal(apply(structuredClone(a),best).length,.6)
 assert.ok(valid(start(11)))
})
test('seeded founders and checkpoint validation',()=>{
 const s=start(3,{power:1.2})
 assert.deepEqual(s,start(3,{power:1.2}))
 assert.ok(s.pools.flat().every(b=>b.power===1.2))
 s.pools[0][0].gates[0].c=9
 assert.ok(!valid(s))
})
