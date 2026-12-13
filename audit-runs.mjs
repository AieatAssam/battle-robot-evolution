import {readFileSync} from 'node:fs'
import {diagnose} from './diagnostics.js'
import {behavioralKey} from './diversity.js'
import {pathToFileURL} from 'node:url'
const {planRoam}=await import(pathToFileURL(process.argv[3]+'/roaming.js'))
import {start} from './evolution.js'
import {cone} from './harvest.js'
const prefix=process.argv[2]
for(const seed of [29,91,337])for(const round of [0,4,8,12]){
 const s=JSON.parse(readFileSync(prefix+'-'+seed+'-'+round+'.json'))
 const leaders=s.pools.map(p=>p.reduce((a,b)=>a.wins>=b.wins?a:b))
 const bots=s.pools.flat()
 // Independent geography, identical mechanics for all controller comparisons.
 const panel=start(61723,{randomWiring:1})
 panel.pools.flat().forEach((b,i)=>b.gates=bots[i].gates)
 const {frames}=planRoam(panel.pools,932128)
 const motion=bots.map((_,i)=>{
  const track=frames.map(f=>f[i])
  const path=track.slice(1).reduce((n,b,j)=>n+Math.hypot((b.x-track[j].x)*70,(b.y-track[j].y)*50),0)
  const rotation=track.slice(1).reduce((n,b,j)=>n+Math.abs(b.angle-track[j].angle),0)
  return {path,spin:path<.5&&rotation>2*Math.PI}
 })
 const actual=planRoam(s.pools,s.seed).frames
 const ownSpin=bots.filter((b,i)=>{
  const track=actual.map(f=>f[i])
  return track.slice(1).reduce((n,b,j)=>n+Math.hypot((b.x-track[j].x)*70,(b.y-track[j].y)*50),0)<.5&&
    track.slice(1).reduce((n,b,j)=>n+Math.abs(b.angle-track[j].angle),0)>2*Math.PI
 }).length
 const keys=bots.map(b=>behavioralKey(b.gates))
 const entries=leaders.map(b=>{
  const {depth,sensory,memory,connected}=diagnose(b)
  const {id,wins,gear,wheels,beacon,filter,mass,capacity,power}=b
  const gates=[...cone(b.gates,14,cone(b.gates,15))].sort((a,b)=>a-b).map(i=>[i,b.gates[i]])
  return {id,wins,gear,wheels,beacon,filter,mass,capacity,power,depth,connected,sensors:sensory.filter(Boolean).length,recall:memory.score,gates}
 })
 console.log(JSON.stringify({seed,round,ownSpin,distinct:new Set(keys).size,spin:motion.filter(m=>m.spin).length,stationary:motion.filter(m=>m.path<.5).length,fixed:keys.filter(k=>new Set(k.replaceAll('/','')).size===1).length,leaders:entries}))
}
