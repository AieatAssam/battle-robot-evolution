import {inputs,mutateCircuit,ops,pinRefs,tickCircuit,usesMemory} from './logic.js'
import {cone} from './harvest.js'

// Paired histories end on identical inputs. A timer alone cannot distinguish them.
// The probe also checks reversing a decision and responding to a boundary.
export function probe(gates){
 const live=cone(gates,14,cone(gates,15))
 const cells=[...live].filter(i=>usesMemory(gates[i].op)).length
 let recall=0,recovery=0,edge=0,tracking=0
 for(const side of [0,1])for(const gap of [2,5,7])for(const charging of [false,true]){
  const memory=[]
  function step(cue,rim=false){
   const s=tickCircuit(gates,[cue===0,cue===1,true,rim,rim,false,false,charging,true],memory)
   return Number(s[23])*2+Number(s[24])
  }
  const turn=side+1
  for(let i=0;i<3;i++)tracking+=Number(step(side)===turn)
  let out
  for(let i=0;i<gap;i++)out=step(-1)
  recall+=Number(out===turn)
  step(1-side)
  recovery+=Number(step(1-side)===3-turn)
  edge+=Number(step(-1,true)===0)
 }
 // A constant left or right choice scores at most chance on recall.
 const memory=Math.max(0,recall/6-1)
 const response=(tracking/36+recovery/12+edge/12)/3
 return {cells,live:live.size,recall,tracking,recovery,edge,score:response*(.45+.55*memory)}
}

const pinNames=['a','b','c']
const pick=(rng,n)=>Math.min(n-1,Math.floor(rng()*n))
const gateCount=16

function randomGate(i,rng){
 const op=ops[pick(rng,ops.length)]
 const limit=inputs.length+i
 const gate={op,a:pick(rng,limit),b:pick(rng,limit)}
 if(pinRefs(gate).length===3)gate.c=pick(rng,limit)
 return gate
}

// Let unused hardware accumulate changes while keeping both motor cones
// byte-for-byte intact. A later duplication or wire insertion can recruit it.
export function driftSpareGate(gates,rng=Math.random){
 const live=cone(gates,14,cone(gates,15))
 const spare=gates.map((_,i)=>i).filter(i=>!live.has(i))
 if(!spare.length)return gates
 const i=spare[pick(rng,spare.length)]
 gates[i]=randomGate(i,rng)
 return gates
}

export function randomCircuit(rng=Math.random){
 return Array.from({length:gateCount},(_,i)=>randomGate(i,rng))
}

// Copy a gate and up to two of its dependencies to later slots. Preserve
// external inputs and redirect internal wires to the corresponding copies.
function duplicate(gates,rng){
 const source=pick(rng,gates.length-2)
 const slots=[...cone(gates,source)].sort((a,b)=>b-a).slice(0,Math.min(3,gates.length-2-source)).reverse()
 const size=slots.length
 const start=source+1+pick(rng,gates.length-1-source-size)
 const copies=new Map(slots.map((index,offset)=>[inputs.length+index,inputs.length+start+offset]))
 for(const [offset,index] of slots.entries()){
  const gate={...gates[index]}
  for(const pin of pinNames){
   if(copies.has(gate[pin]))gate[pin]=copies.get(gate[pin])
  }
  gates[start+offset]=gate
 }
 const target=gates[start+size+pick(rng,gates.length-start-size)]
 target[pinNames[pick(rng,pinRefs(target).length)]]=inputs.length+start+size-1
}

// Splice a random operator into a live wire using a spare slot. All other
// paths to the two outputs keep their original gates and wiring.
function insertOnWire(gates,rng){
 const live=cone(gates,14,cone(gates,15))
 const edges=[]
 for(const target of live){
  for(const [pin,ref] of pinRefs(gates[target]).entries()){
   const slots=[]
   for(let i=Math.max(0,ref-inputs.length+1);i<target;i++){
    if(!live.has(i))slots.push(i)
   }
   if(slots.length)edges.push({target,pin,ref,slots})
  }
 }
 if(!edges.length)return mutateCircuit(gates,rng)
 const {target,pin,ref,slots}=edges[pick(rng,edges.length)]
 const slot=slots[pick(rng,slots.length)]
 const gate=randomGate(slot,rng)
 gate[pinNames[pick(rng,pinRefs(gate).length)]]=ref
 gates[slot]=gate
 const consumer=gates[target]
 // A legacy MUX can use b as the implicit c. Preserve that third wire.
 if(consumer.op==='MUX' && consumer.c==null)consumer.c=consumer.b
 consumer[pinNames[pin]]=inputs.length+slot
}

export function variant(parent,rng=Math.random){
 const gates=structuredClone(parent)
 const draw=rng()
 if(draw<.2){
  duplicate(gates,rng)
 }else if(draw<.35){
  insertOnWire(gates,rng)
 }else if(draw<.5){
  const i=pick(rng,gates.length)
  gates[i]=randomGate(i,rng)
 }else{
  mutateCircuit(gates,rng)
 }
 return gates
}
