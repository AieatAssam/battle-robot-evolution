// Compare the same evolved controllers on unfamiliar bodies in both seats.
// Preserve the clock when suppressing optical writes. Run controls only in
// this offline study, never as part of a breeding decision.
import {readFileSync} from 'node:fs'
import {fight,init} from './sim.js'
import {start,random} from './evolution.js'
import {surfaceFor} from './terrain.js'
import {diagnose} from './diagnostics.js'
import {temporal} from './temporal.js'
import {usesMemory} from './logic.js'
import {cone} from './harvest.js'
await init()
const [prefix,...seeds]=process.argv.slice(2)
const panel=start(7522141,{randomWiring:true}).pools[0]
function intervention(gates){
 const record={wins:0,reset:0,dark:0,mirror:0,helped:0,hurt:0}
 const cells=[...cone(gates,14,cone(gates,15))].some(i=>usesMemory(gates[i].op))
 for(const [j,body] of panel.entries())for(const seat of [0,1]){
  const rival={...body,surface:surfaceFor(j,13581),field:1}
  const candidate={...rival,gates}
  const pair=seat?[rival,candidate]:[candidate,rival]
  const play=options=>Number(fight(...pair,random({seed:129938+j*100003}),false,false,options).winner===seat)
  const win=play(),dark=cells?play({darkHistory:seat}):win
  record.wins+=win
  record.dark+=dark
  record.reset+=cells?play({resetHistory:seat}):win
  record.mirror+=cells?play({mirrorHistory:seat}):win
  record.helped+=Number(win>dark)
  record.hurt+=Number(win<dark)
 }
 return record
}
for(const seed of seeds.map(Number))for(const round of [64,80,96,112,128]){
 const state=JSON.parse(readFileSync(prefix+'-'+seed+'-'+round+'.json'))
 const all=state.pools.flat()
 const leaders=state.pools.map(pool=>{
  const b=pool.reduce((a,b)=>a.wins>=b.wins?a:b)
  const {sensory,memory,depth,connected}=diagnose(b)
  const {id,power,wheels,gear}=b
  return {id,power,wheels,gear,depth,connected,...temporal(b.gates,sensory),recall:memory.score,
   ...(round===128?intervention(b.gates):{})}
 })
 // At the endpoint test all actual opponents in the recorded final round.
 // Keep arrival energy and carried bits, intervening only after arrival.
 const actual={wins:0,dark:0,reset:0,helped:0,hurt:0}
 if(round===128)for(const {detail:d} of state.events.filter(e=>e.round===round)){
  const play=options=>fight(...d.bots,random({seed:d.seed}),false,false,options).winner
  if(play()!==d.w)throw Error('Replay mismatch')
  for(const i of [0,1]){
   const win=Number(d.w===i),dark=Number(play({darkHistory:i})===i)
   actual.wins+=win
   actual.dark+=dark
   actual.reset+=Number(play({resetHistory:i})===i)
   actual.helped+=Number(win>dark)
   actual.hurt+=Number(win<dark)
  }
 }
 const sample=state.samples.at(-1)
 console.log(JSON.stringify({seed,round,leaders,pivots:sample.pivots,
  travel:sample.leaders.map(b=>b.distance),power:all.map(b=>+b.power.toFixed(4)),
  gears:[.5,1,1.5].map(g=>all.filter(b=>b.gear===g).length),
  ...(round===128?{actual}:{})}))
}
