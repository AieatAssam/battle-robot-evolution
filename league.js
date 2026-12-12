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

// Compare wins first, then the worst survival margin. An efficient single
// victory cannot outweigh repeated failures. Equal trials prefer fewer chips.
export function rankTrials(results,packages){
 const margins=results.map(({winner,stats},j)=>{
  const side=j%2
  return winner===null?0:winner===side?stats[side].energy:-stats[1-side].energy
 })
 return [results.filter((r,j)=>r.winner===j%2).length,
  Math.min(...margins),margins.reduce((x,y)=>x+y,0),-packages]
}
export function compareTrials(a,b){
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
 return 0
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
  const trials=rivals.flatMap((opponent,j)=>{
   // Give both sides the offspring's exact physical traits.
   const other={...b,gates:opponent}
   return [play(b,other,seeds[j]),play(other,b,seeds[j])]
  })
  const rank=rankTrials(trials,packageCount(b.gates))
  const cmp=best?compareTrials(rank,best.rank):1
  if(cmp>0||cmp===0&&rng()<.5)best={bot:b,rank,record:trials.map((r,i)=>r.winner===null?'D':r.winner===i%2?'W':'L').join('')}
 }
 return {selected:best.bot,trialWins:best.rank[0],record:best.record,tested:visited.size}
}
