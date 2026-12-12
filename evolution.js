import {remember,selectSibling,fixedPolicy,packageCount} from './league.js'
import {debut,sampleArchive,validEvidence} from './evidence.js'
import {makeCircuit,mutateCircuit,ops} from './logic.js'
import {probe,randomCircuit} from './cognition.js'
import {fight} from './sim.js'
import {traits,parts,harvest,apply,cone} from './harvest.js'
export const names=['Kite','Lynx','Pike','Rook','Volt','Moth','Ibex','Wasp']
export const label=b=>names[b.family]+'-'+String(b.id).padStart(3,'0')
export function random(s){
 return ()=>{s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296}
}
function founder(s,rng,family,initial={}){
   const b={id:s.next++,family,wins:0,score:0,gates:s.randomWiring?randomCircuit(rng):makeCircuit(rng)}
   for(const k of traits)b[k]=initial[k]??(['length','width','bevel'].includes(k)&&!s.randomWiring?1:.5+rng())
   if(!s.randomWiring)for(let n=0;n<family%4;n++)mutateCircuit(b.gates,rng)
   return b
}
export function upgrade(s){
 if(s?.version===2&&Array.isArray(s.pools)){
  for(const pool of s.pools)if(Array.isArray(pool))for(const b of pool){
   if(b&&typeof b==='object'){
    for(const k of ['armour','insulation','length','width','bevel'])if(b[k]===undefined)b[k]=1
   }
  }
 }
 return s
}
export function start(seed,initial={}){
 const s={version:2,randomWiring:!!initial.randomWiring,transfers:0,tested:0,won:0,seed,origin:seed,next:1,round:0,vault:[],pools:[],history:[]}
 const rng=random(s)
 for(let i=0;i<4;i++){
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
 const patch=v=>uint(v.from)&&parts.includes(v.part)&&(traits.includes(v.part)?
  Number.isFinite(v.value)&&v.value>=.5&&v.value<=1.5:
  Array.isArray(v.value)&&v.value.length>0&&v.value.length<=16&&v.value.every(([i,g])=>uint(i)&&i<16&&gate(g,i))&&new Set(v.value.map(([i])=>i)).size===v.value.length)
 try{return s.version===2&&(s.randomWiring===undefined||typeof s.randomWiring==="boolean")&&(s.hall===undefined||Array.isArray(s.hall)&&s.hall.length<=16&&s.hall.every(h=>uint(h.round)&&uint(h.id)&&Array.isArray(h.gates)&&h.gates.length===16&&h.gates.every(gate)))&&validEvidence(s,uint)&&(s.recallHistory===undefined||Array.isArray(s.recallHistory)&&s.recallHistory.length<=60&&s.recallHistory.every(n=>uint(n)&&n<=32))&&uint(s.transfers)&&uint(s.tested)&&uint(s.won)&&s.won<=s.tested&&s.tested<=s.transfers&&[s.seed,s.origin,s.next,s.round].every(uint)&&s.history.length<=60&&s.history.every(Number.isFinite)&&s.vault.length<=parts.length*9&&s.vault.every(v=>patch(v)&&Number.isFinite(v.gain)&&v.gain>0&&typeof v.bin==='string')&&s.pools.length===4&&s.pools.every(p=>p.length===8&&p.every(b=>(b.controlCopy===undefined||b.wins===0&&b.inherited===true&&patch(b.controlCopy))&&uint(b.id)&&uint(b.family)&&b.family<8&&uint(b.wins)&&Number.isFinite(b.score)&&traits.every(k=>Number.isFinite(b[k])&&b[k]>=.5&&b[k]<=1.5)&&b.gates.length===16&&b.gates.every(gate)))}catch{return false}
}
export function metrics(b,t){
 const live=cone(b.gates,14,cone(b.gates,15))
 const cost=Math.round(20*b.mass+30*b.power+25*b.capacity+15*b.grip+12*b.armour+6*b.insulation+live.size+packageCount(b.gates))
 const thrift=1/(1+t.used/6)
 const logic=probe(b.gates).score
 return {cost,logic,merit:Math.round(40*t.control+20*thrift+20*logic+20*(1-t.damage)-cost/7)}
}
// A loss is measured in ticks survived. A winner always ranks above a loss.
// The 0.19125 minimum idle draw and maximum 18 + 1.7 received units bound a life to 3091 ticks.
export function survival(outcome,i){
 return outcome.winner===i ? 4096+Math.round(1000*outcome.stats[i].energy) : outcome.elapsed
}
export function advance(s,onGroup){
 const rng=random(s), pick=a=>a[Math.floor(rng()*a.length)]
 let best
 s.hall??=[]
 // Every group draws from the same pre-round population.
 const current=s.pools.map(p=>p.map(b=>b.gates))
 s.round++
 for(const [island,p] of s.pools.entries()){
  for(let i=7;i>0;i--){const j=Math.floor(rng()*(i+1));[p[i],p[j]]=[p[j],p[i]]}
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
    if(!best)best={rank:0,bots,seed,stats,reason,w,m,island,round:s.round}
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
   const donor=harvest(a,l,t,s.vault,bot=>trial(1-w,bot))
   const candidate=donor??(s.vault.length&&rng()<.10?sampleArchive(s,pick,rng):null)
   let graft
   if(candidate){
    const hybrid=apply(structuredClone(a),candidate)
    const delta=trial(w,hybrid)-survival(outcome,w)
    if((donor?delta>=0:delta>0)&&JSON.stringify(hybrid)!==JSON.stringify(a)){
     graft={...candidate,delta}
    }
   }
   const child=structuredClone(a)
   child.id=s.next++;child.wins=child.score=0

   // Mutation rate is independent of display scores.
   const k=pick(traits)
   child[k]=Math.max(.5,Math.min(1.5,child[k]+(rng()-.5)*.34))
   child.inherited=false
   const mode=(s.round+island+i/2)%4
   const currentRival=pick(current[(island+1)%4])
   const past=s.hall.length?pick(s.hall).gates:pick(current[(island+2)%4])
   const {selected,trialWins,record,tested,contested,independent,decisive}=selectSibling(child,graft,
    [currentRival,past,fixedPolicy(mode)],rng,(left,right,seed,options)=>fight(left,right,random({seed}),false,false,options))
   if(selected.controlCopy){
    selected.inherited=true
    s.transfers++
   }else graft=undefined
   p[i+1-w]=selected
   const rank=a.score+Math.min(10,a.wins)*3
   if(!best||rank>best.rank)best={rank,bots,seed,stats,reason,w,m,island,trialWins,record,tested,contested,independent,decisive,mode,donor,graft,child:child.id,offspring:selected,round:s.round}
  }
  onGroup?.(island+1,best)
 }
 remember(s.hall,s.pools,s.round)
 if(s.round%5===0){
  const elites=s.pools.map(p=>p.reduce((a,b)=>a.wins>b.wins?a:b))
  s.pools.forEach((p,i)=>p[p.indexOf(elites[i])]=elites[(i+1)%4])
 }
 s.history.push(best.rank);if(s.history.length>60)s.history.shift()
 return best
}
export function replay(b){return fight(...b.bots,random({seed:b.seed}),true).frames}
