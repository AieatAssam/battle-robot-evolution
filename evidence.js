import {apply,traits,parts} from './harvest.js'

// Preserve only the overwritten loci until the offspring's first battle.
// A restored circuit must also undo every shared input of the transplanted cone.
export function transplant(child,graft){
 const {part,value,from}=graft
 const old=traits.includes(part)?child[part]:value.map(([i])=>[i,child.gates[i]])
 if(JSON.stringify(old)===JSON.stringify(value))return
 child.controlCopy={from,part,value:old}
 apply(child,graft)
}

export function debut(state,bot,won,rerun){
 if(!bot.inherited||bot.wins!==0)return
 state.tested++
 if(won)state.won++
 const copy=bot.controlCopy
 if(!copy)return // older checkpoints have no control circuit
 delete bot.controlCopy
 const control=apply(structuredClone(bot),copy)
 const otherWon=rerun(control)
 state.evidence??={}
 const counts=state.evidence[copy.part]??={helped:0,hurt:0,same:0}
 counts[won===otherWon?'same':won?'helped':'hurt']++
}

// Explore across occupied behavior bins, then favor classes with evidence
// of rescuing offspring. A small prior keeps rare traits in contention.
export function sampleArchive(state,pick,rng){
 const first=pick(state.vault)
 if(!first||rng()<.25)return first
 const other=pick(state.vault)
 function effect(entry){
  const c=state.evidence?.[entry.part]
  return c?(c.helped-c.hurt)/(c.helped+c.hurt+c.same+4):0
 }
 return effect(other)>effect(first)?other:first
}

export function validEvidence(s,uint){
 if(s.evidence===undefined)return true
 if(!s.evidence||typeof s.evidence!=='object'||Array.isArray(s.evidence))return false
 let n=0
 for(const [part,c] of Object.entries(s.evidence)){
  if(!parts.includes(part)||!c||![c.helped,c.hurt,c.same].every(uint))return false
  n+=c.helped+c.hurt+c.same
 }
 return n<=s.tested
}
