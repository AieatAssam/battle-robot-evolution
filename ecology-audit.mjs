// node ecology-audit.mjs /tmp/run 17 83 141 266 809 > audit.jsonl
// Match every controller to the same unseen bodies and inputs. The test
// panel never reproduces, and no result feeds back into selection.
import {readFileSync} from 'node:fs'
import {diagnose} from './diagnostics.js'
import {temporal} from './temporal.js'
import {start,random} from './evolution.js'
import {fight,init} from './sim.js'
import {behavioralKey} from './diversity.js'
import {surfaceFor} from './terrain.js'
const [prefix,...seeds]=process.argv.slice(2)
await init()
// Replay the final round in each original environment. Count transitions
// after input conditioning. Constant high and constant low are both static.
function observed(s){
 const changes=Array(8).fill(0),high=Array(8).fill(0)
 let charged=0,n=0
 for(const e of s.events.filter(e=>e.round===s.round)){
  const {bots,seed,w,stats}=e.detail
  const result=fight(...bots,random({seed}),true)
  if(result.winner!==w)throw Error('Replay mismatch '+e.id)
  for(let side=0;side<2;side++){
   n++
   if(stats[side].received>0)charged++
   for(let i=0;i<8;i++){
    const values=result.frames.map(frame=>frame[side].signals[i])
    high[i]+=Number(values.some(Boolean))
    changes[i]+=Number(values.some(x=>x!==values[0]))
   }
  }
 }
 return {n,charged,changes,high}
}
const panel=start(808671,{randomWiring:true}).pools[0]
function holdout(gates){
 const record={wins:0,reset:0,mirror:0,helped:0,hurt:0}
 for(const [j,robot] of panel.entries()){
  const other={...robot,surface:surfaceFor(j,91875)}
  const self={...other,gates}
  for(let seat=0;seat<2;seat++){
   const bots=seat?[other,self]:[self,other]
   const play=(options={})=>Number(fight(...bots,random({seed:695613+15937*j}),false,false,options).winner===seat)
   const win=play(),mirror=play({mirrorHistory:seat})
   record.wins+=win
   record.mirror+=mirror
   record.helped+=Number(win>mirror)
   record.hurt+=Number(win<mirror)
   record.reset+=play({resetHistory:seat})
  }
 }
 return record
}
for(const seed of seeds.map(Number))for(const round of [0,16,32,48,64]){
 const s=JSON.parse(readFileSync(prefix+'-'+seed+'-'+round+'.json'))
 const leaders=s.pools.map(pool=>{
  const b=pool.reduce((a,b)=>a.wins>=b.wins?a:b)
  const {sensory,memory,depth,connected}=diagnose(b)
  const {id,power,gear,wheels,capacity,beacon}=b
  return {id,power,gear,wheels,capacity,beacon,depth,connected,immediate:sensory.filter(Boolean).length,
   ...temporal(b.gates,sensory),recall:memory.score,...(round===64?holdout(b.gates):{})}
 })
 const all=s.pools.flat()
 const types=new Set(all.map(b=>behavioralKey(b.gates))).size
 console.log(JSON.stringify({seed,round,types,observed:round===64?observed(s):undefined,omni:all.filter(b=>b.wheels===.5).length,
  minimum:all.filter(b=>b.power===.5).length,pivots:s.samples?.at(-1)?.pivots,leaders}))
}
