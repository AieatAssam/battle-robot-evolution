import {init} from './sim.js'
import {start,advance,valid} from './evolution.js'
import {historyDependent,behavioralKey} from './diversity.js'
import {probe} from './cognition.js'
import {beaconMode} from './senses.js'
await init()
const s=start(29,{randomWiring:1})
for(let round=0;round<=12;round++){
 if(round)advance(s)
 const bots=s.pools.flat()
 const count=fn=>bots.filter(fn).length
 const json=JSON.stringify(s)
 if(!valid(JSON.parse(json)))throw Error('Invalid checkpoint')
 console.log(JSON.stringify({round,seed:s.origin,bytes:json.length,
   crossing:s.events?.slice(-16).filter(e=>e.location.contact).length??0,
   optical:count(b=>beaconMode(b)==='optical'),magnetic:count(b=>beaconMode(b)==='magnetic'),
   distinct:new Set(bots.map(b=>behavioralKey(b.gates))).size,
   history:count(b=>historyDependent(b.gates)),recall:count(b=>probe(b.gates).recall>6),
   transfers:s.transfers,tested:s.tested}))
}
