import {init} from './sim.js'
import {start,advance,valid} from './evolution.js'
import {chassis} from './chassis.js'
import {historyDependent} from './diversity.js'
await init()
for(const seed of [29,91,337]){
 const s=start(seed,{randomWiring:1})
 for(let round=0;round<=6;round++){
  if(round)advance(s)
  if(!valid(s))throw Error('Invalid checkpoint')
  const bots=s.pools.flat()
  const shapes=bots.map(chassis)
  const mean=fn=>+(shapes.reduce((n,g)=>n+fn(g),0)/shapes.length).toFixed(4)
  const evidence=Object.fromEntries(['length','width','bevel'].map(k=>[k,s.evidence?.[k]]))
  console.log(JSON.stringify({seed,round,length:mean(g=>2*g.halfLength),width:mean(g=>2*g.halfWidth),
   cut:mean(g=>g.cut),area:mean(g=>g.area),distinct:new Set(shapes.map(g=>JSON.stringify(g.points))).size,
   history:bots.filter(b=>historyDependent(b.gates)).length,evidence}))
 }
}
