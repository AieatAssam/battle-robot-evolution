// Reproducible, offline drivetrain comparison. Run with: node motor-survey.mjs
import {driveModel,JOULES} from './drive.js'
import {groundDrag} from './terrain.js'
import {totalMass} from './damage.js'

const DT=1/30, TICKS=240, INITIAL_ENERGY=12, MAX_ENERGY=12
const motors=[.5,1,1.5], gears=[.5,1,1.5], grounds=[0,.8]
const modes={forward:t=>[1,1], reversal:t=>((Math.floor(t/30)%2)===0?[1,1]:[-1,-1])}
function run(power,gear,field,softness,mode){
 const g={mass:1,power,gear,wheels:1,capacity:1,grip:1,armour:1,insulation:.5,...(field?{field}:{}),surface:softness}
 const mass=totalMass(g), drag=groundDrag(g,softness), accelerationLimit=9.81*g.grip
 let x=0,path=0,speeds=[0,0],energy=Math.min(INITIAL_ENERGY,MAX_ENERGY),temp=20,used=0
 for(let t=0;t<TICKS;t++){
  const cmd=mode(t), supply=driveModel(g,energy/(g.capacity*12),speeds,cmd,temp)
  const requested=DT*supply.watts/JOULES
  const fraction=requested>0?Math.min(1,energy/requested):0
  speeds=supply.forces.map((force,i)=>{
   const a=Math.max(-accelerationLimit,Math.min(accelerationLimit,2*force*fraction/mass))
   return (speeds[i]+DT*a)/(1+DT*drag)
  })
  const travel=(speeds[0]+speeds[1])*.5*DT
  x+=travel;path+=Math.abs(travel)
  const draw=requested*fraction; energy=Math.max(0,energy-draw);used+=draw
 }
 return {distance:x,path,used,mass}
}
const rows=[]
for(const field of [undefined,1])for(const power of motors)for(const gear of gears)for(const softness of grounds)for(const [mode,fn] of Object.entries(modes)){
 const r=run(power,gear,field,softness,fn)
 rows.push({field:field??'undefined',power,gear,ground:softness?'soft(.8)':'firm',load:mode,...r,mPerJ:r.path/(r.used*JOULES)})
}
console.log('field power gear ground load net_m path_m energy_J mass_kg path_m_per_J')
for(const r of rows)console.log(`${r.field} ${r.power} ${r.gear} ${r.ground} ${r.load} ${r.distance.toFixed(3)} ${r.path.toFixed(3)} ${(r.used*JOULES).toFixed(3)} ${r.mass.toFixed(3)} ${r.mPerJ.toFixed(3)}`)
for(const [ground,load] of [['firm','forward'],['firm','reversal'],['soft(.8)','forward'],['soft(.8)','reversal']]){
 const candidates=rows.filter(r=>r.ground===ground&&r.load===load)
 const top=[...candidates].sort((a,b)=>b.path-a.path).slice(0,3)
 const efficient=[...candidates].sort((a,b)=>b.mPerJ-a.mPerJ).slice(0,3)
 console.log(`\nTop path length: ${ground}, ${load}`)
 for(const r of top)console.log(` field=${r.field} power=${r.power} gear=${r.gear}: ${r.path.toFixed(3)} m path, ${r.distance.toFixed(3)} m net, ${(r.used*JOULES).toFixed(2)} J`)
 console.log(`Top path length per joule: ${ground}, ${load}`)
 for(const r of efficient)console.log(` field=${r.field} power=${r.power} gear=${r.gear}: ${r.mPerJ.toFixed(3)} m/J, ${r.path.toFixed(3)} m path`)
}
