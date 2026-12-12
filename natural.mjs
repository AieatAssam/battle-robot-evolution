import {init} from './sim.js'
import {start,advance,valid} from './evolution.js'
import {probe} from './cognition.js'
import {historyDependent,behavioralKey} from './diversity.js'
await init()
for(const seed of [29,91,337]){
 const s=start(seed,{randomWiring:1})
 for(let round=0;round<=6;round++){
  if(round)advance(s)
  if(!valid(s))throw Error('Invalid checkpoint')
  const bots=s.pools.flat()
  const keys=bots.map(b=>behavioralKey(b.gates))
  const tests=bots.map(b=>probe(b.gates))
  console.log(JSON.stringify({seed,round,distinct:new Set(keys).size,
   constant:keys.filter(k=>new Set(k.replaceAll('/','')).size===1).length,
   history:bots.filter(b=>historyDependent(b.gates)).length,evidence:s.evidence,memory:tests.filter(p=>p.cells>0).length,recall:tests.filter(p=>p.recall>6).length,
   inherited:s.transfers,tested:s.tested,won:s.won}))
 }
}
