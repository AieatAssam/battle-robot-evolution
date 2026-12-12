import {variant} from './cognition.js'
import {tickCircuit} from './logic.js'

function sensors({left=false, right=false, near=false, edgeL=false, edgeR=false,
 low=false, contact=false, charging=false}={}){
 return [left,right,near,edgeL,edgeR,low,contact,charging,true]
}

const unseen=sensors()
const close=sensors({near:true})
const episodes=[]
for(const side of ['left','right']){
 const opposite=side==='left'?'right':'left'
 const edge=side==='left'?'edgeL':'edgeR'
 const distant=sensors({[side]:true})
 const target=sensors({[side]:true,near:true})
 const reversed=sensors({[opposite]:true,near:true})
 // Opposite approaches share the same occluded tail before reacquisition.
 episodes.push([unseen,distant,target,target,close,close,close,close,close,close,reversed,reversed])
 episodes.push([unseen,distant,target,target,unseen,unseen,unseen,reversed,reversed])

 const touching=sensors({[side]:true,near:true,contact:true})
 const jammed=sensors({near:true,contact:true,edgeL:true,edgeR:true})
 episodes.push([unseen,target,touching,touching,jammed,jammed,close,close,reversed,reversed])
 episodes.push([unseen,target,sensors({[side]:true,near:true,[edge]:true}),close,close,unseen])

 const depleted=sensors({near:true,low:true})
 const drawing=sensors({near:true,low:true,charging:true})
 const charged=sensors({near:true,charging:true})
 // Both charging histories end with the same cue absent and battery low.
 episodes.push([depleted,drawing,drawing,drawing,depleted,depleted,reversed])
 episodes.push([depleted,depleted,depleted,depleted,depleted,depleted,reversed])
 episodes.push([unseen,sensors({[side]:true,charging:true}),charged,charged,close,reversed])
}

// Use circuit contents because mutation and grafting can edit gates in place.
const signatures=new Map()
export function behavioralKey(gates){
 const circuit=JSON.stringify(gates)
 const hit=signatures.get(circuit)
 if(hit!==undefined)return hit
 const signature=episodes.map(episode=>{
  const memory=[]
  return episode.map(sample=>{
   const signals=tickCircuit(gates,sample,memory)
   return Number(signals[23])*2+Number(signals[24])
  }).join('')
 }).join('/')
 if(signatures.size>=2048)signatures.delete(signatures.keys().next().value)
 signatures.set(circuit,signature)
 return signature
}

const attempts=12

function distance(a,b){
 let count=0
 for(let i=0;i<a.length;i++)count+=Number(a[i]!==b[i])
 return count
}

export function diverseBrood(parentGates,rng=Math.random){
 const parentKey=behavioralKey(parentGates)
 const visited=new Set([parentKey])
 const candidates=[]
 for(let i=0;i<attempts;i++){
  const gates=variant(parentGates,rng)
  const key=behavioralKey(gates)
  if(visited.has(key))continue
  visited.add(key)
  candidates.push({gates,key,distance:distance(key,parentKey)})
 }
 const brood=[parentGates]
 if(!candidates.length)return brood

 // Pick the furthest response from the parent, then maximize distance to
 // the closer of the two already selected responses.
 const first=candidates.reduce((best,candidate)=>candidate.distance>best.distance?candidate:best)
 brood.push(first.gates)
 let second,bestDistance=0
 for(const candidate of candidates){
  const separation=Math.min(candidate.distance,distance(candidate.key,first.key))
  if(separation<=bestDistance)continue
  second=candidate
  bestDistance=separation
 }
 if(second)brood.push(second.gates)
 return brood
}

// At the same tick, vary a past sensor history but hold the last inputs
// identical. Compare actual outputs, so free-running clocks alone cannot pass.
const matched=[]
const firstOccurrence=new Map()
let offset=0
for(const episode of episodes){
 for(const [tick,sample] of episode.entries()){
  const key=tick+'|'+sample.join(',')
  if(firstOccurrence.has(key))matched.push([firstOccurrence.get(key),offset])
  else firstOccurrence.set(key,offset)
  offset++
 }
 offset++ // episode separator in behavioralKey
}

export function historyDependent(gates){
 const signature=behavioralKey(gates)
 return matched.some(([a,b])=>signature[a]!==signature[b])
}
