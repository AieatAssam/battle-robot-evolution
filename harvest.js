import {defaults} from './components.js'
import {inputs,pinRefs} from './logic.js'
export const traits=['mass','power','capacity','grip','armour','insulation','length','width','bevel','beacon',...Object.keys(defaults)]
export const parts=[...traits,'left','right']

// Copy a complete output cone. Fixed slot addresses keep internal wires intact.
export function cone(gates,i,seen=new Set()){
 if(i<0||seen.has(i))return seen
 seen.add(i)
 for(const ref of pinRefs(gates[i]))cone(gates,ref-inputs.length,seen)
 return seen
}
export function extract(bot,part){
 if(traits.includes(part))return bot[part]
 return [...cone(bot.gates,part==='left'?14:15)].map(i=>[i,bot.gates[i]])
}
export function apply(bot,{part,value}){
 if(traits.includes(part))bot[part]=value
 else for(const [i,g] of value){
  if(bot.registers!=null&&bot.gates[i].op!==g.op)bot.registers&=~(1<<i)
  bot.gates[i]={...g}
 }
 return bot
}
export function archive(vault,entry,stats){
 // One elite per part and behavior bin, even for unusual losing strategies.
 const bin=entry.part+'-'+Math.min(2,Math.floor(stats.energy*3))+'-'+Math.min(2,Math.floor(stats.control*3))
 const i=vault.findIndex(v=>v.bin===bin)
 if(i>=0&&vault[i].gain>=entry.gain)return
 if(i>=0)vault.splice(i,1)
 vault.unshift({...entry,bin})
}
export function harvest(winner,loser,t,vault,score,ranked=[]){
 if(t.damage>=.65)return
 const options=parts.filter(k=>JSON.stringify(extract(winner,k))!==JSON.stringify(extract(loser,k)))
 if(!options.length)return
 let best
 const baseline=score(loser)
 for(const part of options){
  const replaced=apply(structuredClone(loser),{part,value:extract(winner,part)})
  const gain=baseline-score(replaced)
  if(gain<=0)continue
  const entry={from:loser.id,part,value:extract(loser,part),gain}
  archive(vault,entry,t)
  ranked.push(entry)
  if(!best||gain>best.gain)best=entry
 }
 ranked.sort((a,b)=>b.gain-a.gain)
 return best
}
