// Pulsed optical ranging. The broad proximity channel and physical contact
// remain independent. Magnetic pickups do not need optical illumination.
export function observe(raw,tick,phase,mode){
 if((tick+phase)%13<5)return raw
 raw[0]=raw[1]=false
 if(mode!=='magnetic'){
  raw[3]=raw[4]=false
  if(mode==='optical')raw[2]=false
 }
 return raw
}
