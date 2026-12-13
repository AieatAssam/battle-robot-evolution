import {defaults,part} from './components.js'
import {planRoam} from './roaming.js'
import {remember,selectSibling,fixedPolicy,packageCount} from './league.js'
import {debut,sampleArchive,validEvidence} from './evidence.js'
import {makeCircuit,mutateCircuit,ops} from './logic.js'
import {probe,randomCircuit,driftSpareGate} from './cognition.js'
import {fight} from './sim.js'
import {traits,parts,harvest,apply,cone} from './harvest.js'
export const names=['Kite','Lynx','Pike','Rook','Volt','Moth','Ibex','Wasp']
export const label=b=>names[b.family]+'-'+String(b.id).padStart(3,'0')
export function random(s){
 return ()=>{s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296}
}
function founder(s,rng,family,initial={}){
   const b={id:s.next++,family,wins:0,score:0,gates:s.randomWiring?randomCircuit(rng):makeCircuit(rng)}
   for(const k of traits){
    if(initial[k]!=null)b[k]=initial[k]
    else if(k==='beacon'||k in defaults)b[k]=s.randomWiring?(1+Math.floor(rng()*3))*.5:defaults[k]??.5
    else b[k]=!s.randomWiring&&['length','width','bevel'].includes(k)?1:.5+rng()
   }
   if(!s.randomWiring)for(let n=0;n<family%4;n++)mutateCircuit(b.gates,rng)
   return b
}
export function upgrade(s){
 if(s?.version===2&&Array.isArray(s.pools)){
  const migrate=b=>{
   if(!b||typeof b!=='object')return
   b.beacon??=.5
   for(const [key,value] of Object.entries(defaults))b[key]??=value
   for(const k of ['armour','insulation','length','width','bevel'])if(b[k]===undefined)b[k]=1
  }
  for(const pool of s.pools)if(Array.isArray(pool))pool.forEach(migrate)
  if(Array.isArray(s.events))for(const e of s.events){
   if(Array.isArray(e?.detail?.bots))e.detail.bots.forEach(migrate)
   migrate(e?.detail?.offspring)
  }
 }
 return s
}
export function start(seed,initial={}){
 const s={version:2,pulsed:!!initial.pulsed,randomWiring:!!initial.randomWiring,transfers:0,tested:0,won:0,seed,origin:seed,next:1,round:0,vault:[],pools:[],history:[]}
 const rng=random(s)
 for(let i=0;i<(initial.groups===8?8:4);i++){
  const pool=[]
  for(let family=0;family<8;family++){
   const b=founder(s,rng,family,initial)
   pool.push(b)
  }
  s.pools.push(pool)
 }
 return s
}
export function valid(s){
 const uint=n=>Number.isSafeInteger(n)&&n>=0&&n<=4294967295
 const gate=(g,i)=>ops.includes(g.op)&&[g.a,g.b].every(n=>uint(n)&&n<9+i)&&(g.c===undefined||uint(g.c)&&g.c<9+i)
 const trait=(k,v)=>Number.isFinite(v)&&v>=.5&&v<=1.5&&(!(k in defaults)||Number.isInteger(2*v))
 const patch=v=>uint(v.from)&&parts.includes(v.part)&&(traits.includes(v.part)?
  trait(v.part,v.value):
  Array.isArray(v.value)&&v.value.length>0&&v.value.length<=16&&v.value.every(([i,g])=>uint(i)&&i<16&&gate(g,i))&&new Set(v.value.map(([i])=>i)).size===v.value.length)
 const robot=b=>(b.field===undefined||b.field===1||b.field===2)&&(b.surface===undefined||Number.isFinite(b.surface)&&b.surface>=0&&b.surface<=1)&&(b.registers===undefined||uint(b.registers)&&b.registers<=65535)&&(b.arrival===undefined||Number.isFinite(b.arrival)&&b.arrival>=0&&b.arrival<=18)&&uint(b.id)&&uint(b.family)&&b.family<8&&traits.every(k=>trait(k,b[k]))&&b.gates.length===16&&b.gates.every(gate)
 const event=e=>{
  const d=e.detail
  return typeof e.id==='string'&&uint(e.island)&&uint(e.round)&&e.parents.length===2&&e.parents.every(uint)&&
   e.children.every(uint)&&uint(d.seed)&&[null,0,1].includes(d.w)&&d.bots.length===2&&d.bots.every(robot)&&
   d.m.length===2&&d.m.every(m=>uint(m.cost)&&Number.isFinite(m.logic))&&
   (d.w===null||robot(d.offspring)&&/^[WDL]{6}$/.test(d.record))
 }
 const sample=x=>uint(x.round)&&uint(x.pivots)&&Array.isArray(x.leaders)&&x.leaders.length===s.pools.length&&x.leaders.every(b=>
  ['responsive','delayed','interaction'].every(k=>b[k]===undefined||uint(b[k])&&b[k]<=8)&&
  (b.surface===undefined||Number.isFinite(b.surface)&&b.surface>=0&&b.surface<=1)&&
  ['id','wins','depth','connected','channels'].every(k=>uint(b[k]))&&
  ['capacity','power','gear','wheels','causal','distance'].every(k=>Number.isFinite(b[k]))&&trait('gear',b.gear)&&trait('wheels',b.wheels))
 try{return (s.pulsed===undefined||typeof s.pulsed==="boolean")&&(s.samples===undefined||Array.isArray(s.samples)&&s.samples.length<=60&&s.samples.every(sample))&&(s.events===undefined||Array.isArray(s.events)&&s.events.length<=256&&s.events.every(event))&&s.version===2&&(s.randomWiring===undefined||typeof s.randomWiring==="boolean")&&(s.hall===undefined||Array.isArray(s.hall)&&s.hall.length<=16&&s.hall.every(h=>uint(h.round)&&uint(h.id)&&Array.isArray(h.gates)&&h.gates.length===16&&h.gates.every(gate)))&&validEvidence(s,uint)&&(s.recallHistory===undefined||Array.isArray(s.recallHistory)&&s.recallHistory.length<=60&&s.recallHistory.every(n=>uint(n)&&n<=s.pools.length*8))&&uint(s.transfers)&&uint(s.tested)&&uint(s.won)&&s.won<=s.tested&&s.tested<=s.transfers&&[s.seed,s.origin,s.next,s.round].every(uint)&&s.history.length<=60&&s.history.every(Number.isFinite)&&s.vault.length<=parts.length*9&&s.vault.every(v=>patch(v)&&Number.isFinite(v.gain)&&v.gain>0&&typeof v.bin==='string')&&[4,8].includes(s.pools.length)&&s.pools.every(p=>p.length===8&&p.every(b=>(!b.home||[b.home.x,b.home.y,b.home.angle].every(Number.isFinite))&&(b.controlCopy===undefined||b.wins===0&&b.inherited===true&&patch(b.controlCopy))&&robot(b)&&uint(b.wins)&&Number.isFinite(b.score)))}catch{return false}
}
export function metrics(b,t){
 const live=cone(b.gates,14,cone(b.gates,15))
 const equipment=Object.keys(defaults).reduce((n,k)=>n+part(k,b[k]).cost,0)
 const cost=Math.round(equipment+20*b.mass+30*b.power+25*b.capacity+15*b.grip+12*b.armour+6*b.insulation+live.size+packageCount(b.gates))
 const thrift=1/(1+t.used/6)
 const logic=probe(b.gates).score
 return {cost,logic,merit:Math.round(40*t.control+20*thrift+20*logic+20*(1-t.damage)-cost/7)}
}
// A loss is measured in ticks survived. A winner always ranks above a loss.
// The 0.19125 minimum idle draw and maximum 18 + 1.7 received units bound a life to 3091 ticks.
export function survival(outcome,i){
 return outcome.winner===i ? 4096+Math.round(1000*outcome.stats[i].energy) : outcome.elapsed
}
// Freeze the generation before dispatch. Each branch owns its RNG, ID range
// and archive copy. Neither worker count nor arrival order affects selection.
export function planRound(s){
 const tour=planRoam(s.pools,s.seed,{pulsed:s.pulsed})
 const current=s.pools.map(p=>p.map(b=>b.gates))
 const stream={seed:s.seed},draw=random(stream)
 const jobs=s.pools.map((pool,island)=>{
  draw()
  const local={round:s.round+1,seed:Math.imul(stream.seed^island,0x9e3779b1)>>>0,
   next:s.next+8*island,randomWiring:s.randomWiring,hall:s.hall??[],
   transfers:0,tested:0,won:0,evidence:structuredClone(s.evidence??{}),vault:s.vault.slice()}
  const p=tour.pairs[island].flat().map(id=>{
   const bot=structuredClone(pool.find(b=>b.id===id))
   bot.home=tour.positions[id]
   bot.field=s.pulsed?1:2
   bot.surface=tour.sites[island].softness
   bot.arrival=tour.remaining[id]
   bot.registers=tour.registers[id]
   return bot
  })
  return {s:local,current,island,p,encounters:tour.encounters[island]}
 })
 return {jobs,tour,seed:stream.seed}
}

export function solveIsland({s,current,island,p,encounters}){
 const rng=random(s),pick=a=>a[Math.floor(rng()*a.length)]
 const events=[]
 function rememberEvent(detail,children){
  const {bots,w,graft}=detail
  const event={id:[s.round,island,events.length].join('-'),round:s.round,island,
   parents:bots.map(b=>b.id),winner:w===null?null:bots[w].id,children,donor:graft?.from??null,
   location:encounters[events.length],detail}
  events.push(event)
 }
  for(let i=0;i<8;i+=2){
   const bots=p.slice(i,i+2), seed=s.seed
   const outcome=fight(...bots,rng)
   const {winner:w,stats,reason}=outcome
   const m=bots.map((b,j)=>metrics(b,stats[j]))
   const a=bots[w],l=bots[1-w],t=stats[1-w]
   for(const [j,bot] of bots.entries()){
    debut(s,bot,j===w,control=>{
     const pair=bots.slice()
     pair[j]=control
     return fight(...pair,random({seed})).winner===j
    })
   }
   if(w===null){
    p[i]=founder(s,rng,Math.floor(rng()*8))
    p[i+1]=founder(s,rng,Math.floor(rng()*8))
    rememberEvent({rank:0,bots,seed,stats,reason,w,m,island,round:s.round},[p[i].id,p[i+1].id])
    continue
   }
   a.score=m[w].merit+50;a.wins++
   // Matched trials restore positions, opponent and starting random stream.
   function trial(j,bot){
    if(bot===bots[j])return survival(outcome,j)
    const pair=bots.slice();pair[j]=bot
    const result=fight(...pair,random({seed}))
    return survival(result,j)
   }
   const offers=[]
   const donor=harvest(a,l,t,s.vault,bot=>trial(1-w,bot),offers)
   if(!donor&&s.vault.length&&rng()<.10)offers.push(sampleArchive(s,pick,rng))
   let graft
   // A strong donor module may be incompatible. Try the next two before
   // discarding all of this rival's evidence. The vault still saves every hit.
   for(const candidate of offers.slice(0,3)){
    const hybrid=apply(structuredClone(a),candidate)
    if(JSON.stringify(hybrid)===JSON.stringify(a))continue
    const delta=trial(w,hybrid)-survival(outcome,w)
    if(donor?delta>=0:delta>0){
     graft={...candidate,delta}
     break
    }
   }
   const child=structuredClone(a)
   // Drift before grafting so the matched control shares the same spare wiring.
   if(rng()<.35)driftSpareGate(child.gates,rng)
   delete child.registers
   delete child.arrival
   child.home={...l.home,angle:a.home.angle+Math.PI/2}
   child.id=s.next++;child.wins=child.score=0

   // Mutation rate is independent of display scores.
   const k=pick(traits)
   child[k]=k==='beacon'||k in defaults?pick([.5,1,1.5].filter(n=>n!==child[k])):mutateScalar(child[k],rng())
   child.inherited=false
   const mode=(s.round+island+i/2)%4
   const currentRival=pick(current[(island+1)%current.length])
   const past=s.hall.length?pick(s.hall).gates:pick(current[(island+2)%current.length])
   const {selected,trialWins,record,tested,contested,independent,decisive}=selectSibling(child,graft,
    [currentRival,past,fixedPolicy(mode)],rng,(left,right,seed,options)=>fight(left,right,random({seed}),false,false,options))
   if(selected.controlCopy){
    selected.inherited=true
    s.transfers++
   }else graft=undefined
   p[i+1-w]=selected
   const rank=a.score+Math.min(10,a.wins)*3
   rememberEvent({rank,bots,seed,stats,reason,w,m,island,trialWins,record,tested,contested,independent,decisive,mode,donor,graft,child:child.id,offspring:selected,round:s.round},[selected.id])
  }
 return {island,p,events,vault:s.vault,evidence:s.evidence,transfers:s.transfers,tested:s.tested,won:s.won}
}

export function finishRound(s,seed,results,onGroup){
 const prior=s.evidence??{}
 const evidence=structuredClone(prior)
 let best
 s.seed=seed
 s.round++
 s.next+=8*s.pools.length
 s.hall??=[]
 s.events??=[]
 for(const r of [...results].sort((a,b)=>a.island-b.island)){
  s.pools[r.island]=r.p
  for(const key of ['transfers','tested','won'])s[key]+=r[key]
  for(const [part,counts] of Object.entries(r.evidence)){
   const total=evidence[part]??={helped:0,hurt:0,same:0}
   for(const k of ['helped','hurt','same'])total[k]+=counts[k]-(prior[part]?.[k]??0)
  }
  for(const entry of r.vault.slice().reverse()){
   const i=s.vault.findIndex(v=>v.bin===entry.bin)
   if(i>=0&&s.vault[i].gain>=entry.gain)continue
   if(i>=0)s.vault.splice(i,1)
   s.vault.unshift(entry)
  }
  for(const event of r.events){
   s.events.push(event)
   if(!best||event.detail.rank>best.rank)best=event.detail
  }
  onGroup?.(r.island+1,best)
 }
 s.events=s.events.slice(-256)
 s.evidence=evidence
 remember(s.hall,s.pools,s.round)
 if(s.round%5===0)disperse(s.pools,s.round)
 s.history.push(best.rank);if(s.history.length>60)s.history.shift()
 return best
}
export function advance(s,onGroup){
 const {jobs,seed}=planRound(s)
 return finishRound(s,seed,jobs.map(solveIsland),onGroup)
}
export function replay(b){return fight(...b.bots,random({seed:b.seed}),true).frames}

// A single young migrant per range. Established lineages can keep adapting
// locally. Use the receiving nest instead of clamping foreign map coordinates
// to a wall. Clone because event records retain the original offspring.
export function disperse(pools,round){
 const emigrants=pools.map(pool=>{
  const young=pool.filter(b=>!b.wins)
  return young[(round/5)%young.length]
 })
 pools.forEach((pool,i)=>{
  const nest=emigrants[i]
  const migrant=structuredClone(emigrants[(i+1)%pools.length])
  migrant.home=nest.home
  delete migrant.surface
  pool[pool.indexOf(nest)]=migrant
 })
}

// Reflect a bounded step at either end. Clamping used to turn half of all
// attempted edits of an endpoint into exact copies.
export function mutateScalar(value,draw){
 const next=value+(draw-.5)*.34
 return next<.5?1-next:next>1.5?3-next:next
}
