// Paired ecological controls for every participant in four complete rounds.
// Only one robot is changed per rerun, starting at encounter entry.
import {readFileSync} from 'node:fs'
import {fight,init} from './sim.js'
import {random} from './evolution.js'
import {usesMemory} from './logic.js'
import {cone} from './harvest.js'
const [prefix,...seeds]=process.argv.slice(2)
await init()
for(const seed of seeds.map(Number))for(const round of [80,96,112,128]){
 const s=JSON.parse(readFileSync(prefix+'-'+seed+'-'+round+'.json'))
 const events=s.events.filter(e=>e.round===round)
 if(events.length!==16)throw Error('Incomplete round')
 const results={seed,round,clock:0,clockHelp:0,clockHurt:0,n:0,wins:0,reset:0,dark:0,mirror:0,helped:0,hurt:0}
 for(const {detail:{bots,seed:draw,w}} of events){
  const play=options=>fight(...bots,random({seed:draw}),false,false,options).winner
  if(play()!==w)throw Error('Could not reproduce encounter')
  for(const [i,{gates}] of bots.entries()){
   const stateful=[...cone(gates,14,cone(gates,15))].some(j=>usesMemory(gates[j].op))
   const win=Number(w===i)
   const trial=key=>stateful?Number(play({[key]:i})===i):win
   const dark=trial('darkHistory')
   const clock=trial('clockHistory')
   results.clock+=clock
   results.clockHelp+=Number(win>clock)
   results.clockHurt+=Number(win<clock)
   results.n++
   results.wins+=win
   results.reset+=trial('resetHistory')
   results.mirror+=trial('mirrorHistory')
   results.dark+=dark
   results.helped+=Number(win>dark)
   results.hurt+=Number(win<dark)
  }
 }
 console.log(JSON.stringify(results))
}
