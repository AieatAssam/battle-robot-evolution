// Independent, never used by selection. All rounds use the same held-out roster.
// Report both seat orders on common chassis, without counting draws as wins.
import {advance,start,random} from './evolution.js'
import {fight,init} from './sim.js'
import {behavioralKey} from './diversity.js'
import {fixedPolicy} from './league.js'
await init()
const hardware={armour:1,insulation:1,mass:1,power:1,capacity:1,grip:1}
const roster=new Map()
for(const b of start(84622).pools.flat()){
 const key=behavioralKey(b.gates)
 if(!roster.has(key))roster.set(key,b.gates)
}
const rivals=[...roster.values()].slice(0,8)
if(rivals.length!==8)throw Error('Need eight distinct held-out circuits')
const fixed=Array.from({length:4},(_,i)=>fixedPolicy(i))
const controls=new Set(fixed.map(behavioralKey))
for(const seed of [19,73,211]){
 const s=start(seed)
 for(let r=0;r<=8;r++){
  if(r)advance(s)
  if(r%4)continue
  const pool=s.pools.flat()
  const keys=pool.map(b=>behavioralKey(b.gates))
  const leaders=s.pools.map(p=>p.reduce((a,b)=>a.wins>=b.wins?a:b))
  const scores=[]
  for(const group of [rivals,fixed]){
   let wins=0,draws=0,losses=0
   for(const bot of leaders)for(const [i,gates] of group.entries()){
    const a={...hardware,gates:bot.gates},b={...hardware,gates}
    for(const side of [0,1]){
     const pair=side?[b,a]:[a,b]
     const match=fight(...pair,random({seed:0x11931f02+7919*i}))
     if(match.winner===null)draws++
     else if(match.winner===side)wins++
     else losses++
    }
   }
   scores.push({wins,draws,losses})
  }
  console.log(JSON.stringify({seed,round:r,distinct:new Set(keys).size,constant:keys.filter(k=>controls.has(k)).length,hall:s.hall?.length??0,heldOut:scores[0],fixed:scores[1]}))
 }
}
