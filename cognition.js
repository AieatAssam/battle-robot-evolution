import {tickCircuit,mutateCircuit} from './logic.js'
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

// Paired mutations let symmetric circuits change together. Sample a register
// motif on homologous signal paths, preserving the rest of the evolved graph.
export function variant(parent,rng){
 const gates=structuredClone(parent)
 const draw=rng()
 if(draw<.12){
  // A gate may select an existing drive input and an alternate
  // source while power flows. Outputs still reference only earlier wires.
  const i=rng()<.5?14:15
  const g=gates[i]
  gates[i]={op:'MUX',a:7,b:Math.floor(rng()*(9+i)),c:rng()<.5?g.a:g.b}
 }else if(draw<.37){
  const i=[2,5,7,9,11][Math.floor(rng()*5)]
  const op=['SET_RESET','SAMPLE','DELAY','LATCH'][Math.floor(rng()*4)]
  const offset=rng()<.8?0:1
  for(let j=0;j<2;j++){
   const a=j^offset
   gates[i+j]={op,a,b:op==='SET_RESET'?1-a:gates[i+j].b}
  }
 }else{
  // Avoid spending most mutation attempts on disconnected or unused pins.
  const before=JSON.stringify(parent)
  for(let n=0;n<5;n++){
   mutateCircuit(gates,rng)
   if(JSON.stringify(gates)!==before)break
  }
 }
 return gates
}
