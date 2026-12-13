import {approachPair} from './roaming.js'
import {behavioralKey,diverseBrood} from './diversity.js'
import {transplant} from './evidence.js'
import {lower} from './lower.js'
import {makeCircuit} from './logic.js'

// Historical opponents are circuit snapshots, never living members or parents.
export function remember(hall,pools,round){
 const keys=new Set(hall.map(entry=>behavioralKey(entry.gates)))
 for(const pool of pools){
  for(const b of [...pool].sort((a,b)=>b.wins-a.wins)){
   if(!b.wins)break
   const key=behavioralKey(b.gates)
   if(keys.has(key))continue
   hall.push({round,id:b.id,gates:structuredClone(b.gates)})
   keys.add(key)
   break
  }
 }
 if(hall.length>16)hall.splice(0,hall.length-16)
}

export function fixedPolicy(mode){
 const gates=makeCircuit()
 for(let i=0;i<2;i++)gates[14+i]={op:mode&(1<<i)?'BUF':'NOT',a:8,b:0}
 return gates
}

export function packageCount(gates){
 const {nands,ffs}=lower(gates)
 return Math.ceil(nands.length/4)+Math.ceil(ffs.length/2)
}

// Compare wins first, then earned contest and sensing credits. A single
// victory cannot outweigh repeated failures. Equal trials prefer fewer chips.
export function rankTrials(results,packages,{contested=0,decisive=0,independent=0}={}){
 const margins=results.map(({winner,stats},j)=>{
  const side=j%2
  return winner===null?0:winner===side?stats[side].energy:-stats[1-side].energy
 })
 return [results.filter((r,j)=>r.winner===j%2).length,
  contested,decisive,independent,Math.min(...margins),margins.reduce((x,y)=>x+y,0),-packages]
}
export function compareTrials(a,b){
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
 return 0
}

// Replay only wins. A pad-dependent result cannot earn sensing credit.
// Both controls keep the rival, starting pose and charge identical.
export function verifyWin(result,side,rerun){
 if(result.winner!==side)return {independent:0,decisive:0}
 const drewPower=result.stats.some(s=>s.received>0||s.magnetic)
 if(drewPower&&rerun({emptyPad:true}).winner!==side)return {independent:0,decisive:0}
 const masked=rerun({emptyPad:true,maskRival:side})
 return {independent:1,decisive:Number(masked.winner!==side)}
}

export function selectSibling(child,graft,rivals,rng,play){
 const options=diverseBrood(child.gates,rng)
 const seeds=rivals.map(()=>Math.floor(rng()*4294967296))
 const visited=new Set()
 let best
 for(const gates of options){
  const b={...child,gates:structuredClone(gates)}
  if(graft)transplant(b,graft)
  // A graft can overwrite a mutation. Collapse duplicates after grafting.
  const key=behavioralKey(b.gates)
  if(visited.has(key))continue
  visited.add(key)
  let independent=0,decisive=0,contested=0
  const trials=[],winsToVerify=[]
  const trialCount=rivals.length*2
  for(let j=0;j<rivals.length;j++){
   // Match a spread of starting reserves. Both chassis get the same energy.
   const fresh={...b,registers:0,arrival:Math.min(b.capacity*12,8+6*seeds[j]/4294967296)}
   const rival={...fresh,gates:rivals[j]}
   // Historical trials include approach costs. Keep the current rival and
   // the fixed reference cold to expose controllers reliant on one start.
   for(const side of [0,1]){
    const seats=side?[rival,fresh]:[fresh,rival]
    const [left,right]=j===1?approachPair(...seats,seeds[j]):seats
    const run=options=>play(left,right,seeds[j],options)
    const result=run()
    trials.push(result)
    if(result.winner===side)winsToVerify.push({result,side,run})
   }
   if(best&&winsToVerify.length+trialCount-trials.length<best.rank[0])break
  }
  // Only candidates that can still match the leading win count need controls.
  if(best&&winsToVerify.length<best.rank[0])continue
  for(const {result,side,run} of winsToVerify){
   const proof=verifyWin(result,side,run)
   independent+=proof.independent
   decisive+=proof.decisive
   if(proof.independent&&result.stats[side].challenged)contested++
  }
  const rank=rankTrials(trials,packageCount(b.gates),{contested,decisive,independent})
  const cmp=best?compareTrials(rank,best.rank):1
  if(cmp>0||cmp===0&&rng()<.5)best={bot:b,rank,independent,decisive,contested,record:trials.map((r,i)=>r.winner===null?'D':r.winner===i%2?'W':'L').join('')}
 }
 return {selected:best.bot,contested:best.contested,independent:best.independent,decisive:best.decisive,trialWins:best.rank[0],record:best.record,tested:visited.size}
}
