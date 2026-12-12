import {makeCircuit,mutateCircuit,ops} from './logic.js'
import {probe,variant} from './cognition.js'
import {fight} from './sim.js'
import {traits,parts,harvest,apply,cone} from './harvest.js'
export const names=['Kite','Lynx','Pike','Rook','Volt','Moth','Ibex','Wasp']
export const label=b=>names[b.family]+'-'+String(b.id).padStart(3,'0')
export function random(s){
 return ()=>{s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296}
}
export function start(seed,initial={}){
 const s={version:2,transfers:0,tested:0,won:0,seed,origin:seed,next:1,round:0,vault:[],pools:[],history:[]}
 const rng=random(s)
 for(let i=0;i<4;i++){
  const pool=[]
  for(let family=0;family<8;family++){
   const b={id:s.next++,family,wins:0,score:0,gates:makeCircuit(rng)}
   for(const k of traits)b[k]=initial[k]??(.5+rng())
   for(let n=0;n<family%4;n++)mutateCircuit(b.gates,rng)
   pool.push(b)
  }
  s.pools.push(pool)
 }
 return s
}
export function valid(s){
 const uint=n=>Number.isSafeInteger(n)&&n>=0&&n<=4294967295
 const gate=(g,i)=>ops.includes(g.op)&&[g.a,g.b].every(n=>uint(n)&&n<9+i)&&(g.c===undefined||uint(g.c)&&g.c<9+i)
 try{return s.version===2&&(s.recallHistory===undefined||Array.isArray(s.recallHistory)&&s.recallHistory.length<=60&&s.recallHistory.every(n=>uint(n)&&n<=32))&&uint(s.transfers)&&uint(s.tested)&&uint(s.won)&&s.won<=s.tested&&s.tested<=s.transfers&&[s.seed,s.origin,s.next,s.round].every(uint)&&s.history.length<=60&&s.history.every(Number.isFinite)&&s.vault.length<=54&&s.vault.every(v=>uint(v.from)&&parts.includes(v.part)&&Number.isFinite(v.gain)&&v.gain>0&&typeof v.bin==='string'&&(traits.includes(v.part)?Number.isFinite(v.value)&&v.value>=.5&&v.value<=1.5:Array.isArray(v.value)&&v.value.length<=16&&v.value.every(([i,g])=>uint(i)&&i<16&&gate(g,i))))&&s.pools.length===4&&s.pools.every(p=>p.length===8&&p.every(b=>uint(b.id)&&uint(b.family)&&b.family<8&&uint(b.wins)&&Number.isFinite(b.score)&&traits.every(k=>Number.isFinite(b[k])&&b[k]>=.5&&b[k]<=1.5)&&b.gates.length===16&&b.gates.every(gate)))}catch{return false}
}
export function metrics(b,t){
 const live=cone(b.gates,14,cone(b.gates,15))
 const cost=Math.round(20*b.mass+30*b.power+25*b.capacity+15*b.grip+live.size)
 const thrift=1/(1+t.used/6)
 const logic=probe(b.gates).score
 return {cost,logic,merit:Math.round(40*t.control+20*thrift+20*logic+20*(1-t.damage)-cost/7)}
}
export function advance(s){
 const rng=random(s), pick=a=>a[Math.floor(rng()*a.length)]
 let best
 s.round++
 for(const [island,p] of s.pools.entries()){
  for(let i=7;i>0;i--){const j=Math.floor(rng()*(i+1));[p[i],p[j]]=[p[j],p[i]]}
  for(let i=0;i<8;i+=2){
   const bots=p.slice(i,i+2), seed=s.seed
   const {winner:w,stats,reason}=fight(...bots,rng)
   const m=bots.map((b,j)=>metrics(b,stats[j]))
   const a=bots[w],l=bots[1-w],t=stats[1-w]
   for(const bot of bots){
    if(bot.inherited&&bot.wins===0){s.tested++;if(bot===a)s.won++}
   }
   a.score=m[w].merit+50;a.wins++
   // Matched trials restore positions, opponent and starting random stream.
   function trial(j,bot){
    if(bot===bots[j])return m[j].merit+50*Number(w===j)
    const pair=bots.slice();pair[j]=bot
    const result=fight(...pair,random({seed}))
    return metrics(bot,result.stats[j]).merit+50*Number(result.winner===j)
   }
   const donor=harvest(a,l,t,s.vault,bot=>trial(1-w,bot))
   const candidate=donor??(s.vault.length&&rng()<.35?pick(s.vault):null)
   let graft
   if(candidate){
    const hybrid=apply(structuredClone(a),candidate)
    const delta=trial(w,hybrid)-a.score
    if(delta>=0&&JSON.stringify(hybrid)!==JSON.stringify(a)){
     graft={...candidate,delta};s.transfers++
    }
   }
   const child=structuredClone(a)
   child.id=s.next++;child.wins=child.score=0



   // Economical, responsive winners transmit traits with less drift.
   const k=pick(traits)
   child[k]=Math.max(.5,Math.min(1.5,child[k]+(rng()-.5)*(a.score>=95?.22:.46)))
   child.inherited=!!graft
   // Local tournament among siblings. Each shares one chassis and the same
   // donated module. Carry an unmutated circuit as a control.
   const brood=[child,...Array.from({length:5},()=>({...child,gates:variant(a.gates,rng)}))]
   for(const b of brood)if(graft)apply(b,graft)
   const challenger=s.pools[(island+1)%4][Math.floor(rng()*8)]
   const trialSeed=Math.floor(rng()*4294967296)
   const candidates=brood.slice(1).sort((x,y)=>probe(y.gates).score-probe(x.gates).score)
   const finalists=[child,candidates[0],pick(candidates.slice(1))]
   let high=-Infinity,selected
   const scores=new Map()
   for(const b of finalists){
    const key=JSON.stringify(b.gates)
    if(scores.has(key))continue
    const duel=fight(b,challenger,random({seed:trialSeed}))
    const score=metrics(b,duel.stats[0]).merit+Number(duel.winner===0)*35
    scores.set(key,score)
    if(score>high||score===high&&rng()<.5){high=score;selected=b.gates}
   }
   child.gates=selected
   p[i+1-w]=child
   const rank=a.score+Math.min(10,a.wins)*3
   if(!best||rank>best.rank)best={rank,bots,seed,stats,reason,w,m,island,donor,graft,child:child.id,round:s.round}
  }
 }
 if(s.round%5===0){
  const elites=s.pools.map(p=>p.reduce((a,b)=>a.score>b.score?a:b))
  s.pools.forEach((p,i)=>p[p.indexOf(elites[i])]=elites[(i+1)%4])
 }
 s.history.push(best.rank);if(s.history.length>60)s.history.shift()
 return best
}
export function replay(b){return fight(...b.bots,random({seed:b.seed}),true).frames}
