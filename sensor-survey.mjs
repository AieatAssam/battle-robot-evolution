// Survey every living controller, avoiding the bias of longest-streak samples.
// Only the outputs of the paired perturbation matter. This never breeds a bot.
import {readFileSync} from 'node:fs'
import {diagnose} from './diagnostics.js'
import {temporal} from './temporal.js'
import {beaconMode} from './senses.js'
import {cone} from './harvest.js'
import {pinRefs} from './logic.js'
const [prefix,...seeds]=process.argv.slice(2)
for(const seed of seeds.map(Number))for(const round of [0,32,64]){
 const s=JSON.parse(readFileSync(prefix+'-'+seed+'-'+round+'.json'))
 const bots=s.pools.flat()
 const wired=Array(8).fill(0),direct=Array(8).fill(0)
 let responsive=0,delayed=0,interaction=0,recall=0,beacons=0
 for(const b of bots){
  const live=cone(b.gates,14,cone(b.gates,15))
  const refs=new Set([...live].flatMap(i=>pinRefs(b.gates[i])))
  const {sensory,memory}=diagnose(b)
  const response=temporal(b.gates,sensory)
  for(let i=0;i<8;i++){
   wired[i]+=Number(refs.has(i))
   direct[i]+=Number(sensory[i]>0)
  }
  responsive+=response.channels
  delayed+=response.delayed
  interaction+=Number(response.context>0)
  recall+=Number(memory.score>0)
  beacons+=Number(!!beaconMode(b))
 }
 console.log(JSON.stringify({seed,round,n:bots.length,wired,direct,responsive,delayed,interaction,recall,beacons}))
}
