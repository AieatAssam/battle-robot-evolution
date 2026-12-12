import {init} from './sim.js'
import {advance,start,valid} from './evolution.js'
import {options,part} from './components.js'
import {probe} from './cognition.js'
import {cone} from './harvest.js'
await init()
const s=start(29,{randomWiring:1})
const added=['AOI21','OAI21','PARITY3','D_ENABLE_CLEAR','T_CLEAR']
for(let round=0;round<=6;round++){
 if(round)advance(s)
 const bots=s.pools.flat()
 if(!valid(JSON.parse(JSON.stringify(s))))throw Error('Invalid checkpoint')
 const counts={}
 for(const k of Object.keys(options))for(const choice of options[k])
  counts[choice.name]=bots.filter(b=>part(k,b[k])===choice).length
 const live=bots.flatMap(b=>[...cone(b.gates,14,cone(b.gates,15))].map(i=>b.gates[i].op))
 const gates=Object.fromEntries(added.map(op=>[op,live.filter(k=>k===op).length]))
 console.log(JSON.stringify({seed:s.origin,round,counts,gates,recall:bots.filter(b=>probe(b.gates).recall>6).length,
  evidence:Object.fromEntries(Object.keys(options).map(k=>[k,s.evidence?.[k]]))}))
}
