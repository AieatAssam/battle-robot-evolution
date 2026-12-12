import {inputs,mutateCircuit,ops,tickCircuit} from './logic.js'
import {cone} from './harvest.js'

const registers=new Set(['SET_RESET','TOGGLE','DELAY','RISING','FALLING','PULSE','LATCH','SAMPLE'])
// Paired histories end on identical inputs. A timer alone cannot distinguish them.
// The probe also checks reversing a decision and responding to a boundary.
export function probe(gates){
 const live=cone(gates,14,cone(gates,15))
 const cells=[...live].filter(i=>registers.has(gates[i].op)).length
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
const unary=new Set(['NOT','BUF','TOGGLE','DELAY','RISING','FALLING','PULSE'])
const activePins=op=>unary.has(op)?1:['MUX','MAJ'].includes(op)?3:2
const pick=(rng,n)=>Math.min(n-1,Math.floor(rng()*n))
const gateCount=16

function randomGate(i,rng){
 const op=ops[pick(rng,ops.length)]
 const limit=inputs.length+i
 const gate={op,a:pick(rng,limit),b:pick(rng,limit)}
 if(activePins(op)===3)gate.c=pick(rng,limit)
 return gate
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
 target[pinNames[pick(rng,activePins(target.op))]]=inputs.length+start+size-1
}

export function variant(parent,rng=Math.random){
 const gates=structuredClone(parent)
 const draw=rng()
 if(draw<.2){
  duplicate(gates,rng)
 }else if(draw<.4){
  const i=pick(rng,gates.length)
  gates[i]=randomGate(i,rng)
 }else{
  mutateCircuit(gates,rng)
 }
 return gates
}
