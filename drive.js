import {regulate} from './regulator.js'
import {part} from './components.js'
// Illustrative, uncalibrated SI parameters for two virtual brushed drives.
// The historical battery scale is preserved at 20 J per displayed unit.
export const JOULES=20
const K=6/4.2 // equivalent back EMF / tread speed, also force per amp
export function driveModel(g,soc,speeds,commands,temperature){
 const transmission=part('gear',g.gear)
 const effectiveK=K*transmission.ratio
 const voc=5.1+.9*soc
 const resistance=(6*K/(2.5*g.power))*(1+.0039*(temperature-20))
 const internal=.15*(1+(1-soc)**2)/g.capacity
 const duty=Math.min(1,soc/.13)
 const emf=speeds.map((v,i)=>effectiveK*commands[i]*v)
 // Solve both motors on one bus. A coasting motor draws no reverse current.
 // Re-solve after excluding either branch above its applied voltage.
 let bus=voc,amps,current
 const aux=.75
 if(g.field)({bus,amps,current}=regulate(voc,internal,aux,resistance,duty,emf))
 else{
  for(let i=0;i<3;i++){
   let count=0,sum=0
   for(const e of emf)if(e<bus*duty){count++;sum+=e}
   bus=(voc-internal*aux+internal*duty*sum/resistance)/
       (1+internal*duty*duty*count/resistance)
  }
  amps=emf.map(e=>Math.max(0,(bus*duty-e)/resistance))
  current=aux+duty*(amps[0]+amps[1])
 }
 let gearLoss=0,rotorLoss=0
 const forces=amps.map((a,i)=>{
  const ideal=effectiveK*a*commands[i]
  // On backdriving the wheels supply the transmission loss too.
  const delivered=ideal*speeds[i]<0?ideal/transmission.efficiency:ideal*transmission.efficiency
  gearLoss+=(ideal-delivered)*speeds[i]
  // Rotor drag reflected through the gear train scales with speed squared
  // in the loss budget. Larger rotors have more bearing and core losses.
  const drag=g.field ? .22*g.power*transmission.ratio**2*speeds[i]:0
  rotorLoss+=drag*speeds[i]
  return delivered-drag
 })
 const copper=resistance*(amps[0]**2+amps[1]**2)
 return {bus,current,forces,copper,gearLoss,rotorLoss,terminal:bus*current,watts:voc*current,
  internalLoss:internal*current*current,auxiliary:bus*aux}
}
export function motorTemp(temp,loss,dt,insulation=1){
 // Lumped winding temperature. Insulation slows heat exchange with ambient.
 return temp+dt*(loss-(temp-20)*.35/insulation)/9
}
export function directionSensors(ahead,side,distance){
 // Two overlapping forward sectors, each 100 degrees with a 10 degree overlap.
 const bearing=Math.atan2(side,ahead)
 const visible=distance<6&&Math.abs(bearing)<=95*Math.PI/180
 return [visible&&bearing>=-5*Math.PI/180,visible&&bearing<=5*Math.PI/180]
}
