import {probe, variant} from './cognition.js'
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

export function behavioralKey(gates){
 return episodes.map(episode=>{
  const memory=[]
  return episode.map(sample=>{
   const signals=tickCircuit(gates,sample,memory)
   return Number(signals[23])*2+Number(signals[24])
  }).join('')
 }).join('/')
}

const attempts=12

export function diverseBrood(parentGates,rng=Math.random){
 const visited=new Set([behavioralKey(parentGates)])
 let strongest,exploration
 for(let i=0;i<attempts;i++){
  const gates=variant(parentGates,rng)
  const key=behavioralKey(gates)
  if(visited.has(key))continue
  visited.add(key)
  const candidate={gates,score:probe(gates).score}
  if(!strongest||candidate.score>strongest.score){
   exploration??=strongest
   strongest=candidate
  }else{
   exploration??=candidate
  }
 }
 const brood=[parentGates]
 if(strongest)brood.push(strongest.gates)
 if(exploration)brood.push(exploration.gates)
 return brood
}
