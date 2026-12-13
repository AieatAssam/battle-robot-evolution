// Average current-mode PWM. Share the existing cell resistance between the
// motors. A limiting branch is a constant power load on the bus. Negative
// EMF beyond the cap freewheels through the winding at zero supply duty.
export const LIMIT=.76
export function regulate(voc,internal,aux,resistance,duty,emf){
 const source=voc-internal*aux
 let bus=source
 for(let i=0;i<6;i++){
  let a=1,b=source,p=0
  for(const e of emf){
   const required=e+LIMIT*resistance
   if(e>=bus*duty)continue
   if(required<=bus*duty)p+=LIMIT*Math.max(0,required)
   else{
    a+=internal*duty*duty/resistance
    b+=internal*duty*e/resistance
   }
  }
  const next=(b+Math.sqrt(b*b-4*a*internal*p))/(2*a)
  if(next===bus)break
  bus=next
 }
 const duties=emf.map(e=>Math.max(0,Math.min(duty,(e+LIMIT*resistance)/bus)))
 const amps=emf.map((e,i)=>Math.max(0,(bus*duties[i]-e)/resistance))
 return {bus,amps,current:aux+duties[0]*amps[0]+duties[1]*amps[1]}
}
