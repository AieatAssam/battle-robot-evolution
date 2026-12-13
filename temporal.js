import {compile} from './lower.js'

// Factorial pulse experiment. The first sensor changes at tick 0 and a
// different one at tick 6. Even the second pulse is gone at readout.
// Packed commands let each motor be tested independently by XOR.
export function temporal(gates,immediate=[]){
 const evaluate=compile(gates)
 const frames=Array.from({length:256},(_,mask)=>Array.from({length:8},(_,i)=>!!(mask&1<<i)))
 const now=new Set(),later=new Set(),interactions=new Set()
 immediate.forEach((value,i)=>{if(value)now.add(i)})
 for(const bg of [0,4,32,255]){
  function run(first,second){
   const memory=[],path=[]
   for(let tick=0;tick<=12;tick++){
    const frame=frames[bg^(tick===0?first:tick===6?second:0)]
    const out=evaluate(frame,memory)
    path.push(2*Number(out[23])+Number(out[24]))
   }
   return path
  }
  const base=run(0,0)
  const early=[],late=[]
  for(let i=0;i<8;i++){
   early.push(run(1<<i,0))
   late.push(run(0,1<<i))
   if(early[i][0]!==base[0])now.add(i)
   if(early[i].some((x,t)=>t>0&&x!==base[t]))later.add(i)
  }
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   if(i===j)continue
   const both=run(1<<i,1<<j)
   if(base[12]^early[i][12]^late[j][12]^both[12]){
    interactions.add(i)
    later.add(i)
    later.add(j)
   }
  }
 }
 return {channels:new Set([...now,...later]).size,
  delayed:[...later].filter(i=>!now.has(i)).length,context:interactions.size}
}
