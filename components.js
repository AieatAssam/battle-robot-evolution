// Three discrete alleles per socket. Parameters are illustrative, relative
// to the existing direct drive and tracked chassis.
export const transmissions=[
 {name:'Overdrive',ratio:.8,efficiency:.93,mass:.03,cost:4},
 {name:'Direct',ratio:1,efficiency:1,mass:0,cost:0},
 {name:'Reduction',ratio:1.35,efficiency:.91,mass:.05,cost:6}
]
export const runningGear=[
 {name:'Omni wheels',traction:.82,lateral:.16,drag:.75,mass:-.04,cost:6},
 {name:'Tracks',traction:1,lateral:1,drag:1,mass:0,cost:4},
 {name:'Soft tyres',traction:1.14,lateral:1.1,drag:1.17,mass:-.02,cost:3}
]
export const filters=[
 {name:'220nF',farads:220e-9,cost:1},
 {name:'680nF',farads:680e-9,cost:2},
 {name:'1.5uF',farads:1.5e-6,cost:3}
]
export const defaults={gear:1,wheels:1,filter:.5}
export const options={gear:transmissions,wheels:runningGear,filter:filters}
export const part=(key,value)=>options[key][Math.round((value??defaults[key])*2)-1]

// Active-high contact closes to the positive rail. On release the capacitor
// discharges through both the 47k series resistor and 10k pull-down.
// The two Schmitt inversions restore polarity. Each channel has its own state.
export function conditioner(filter,dt){
 const C=part('filter',filter).farads
 const up=Math.exp(-dt/(47000*C)),down=Math.exp(-dt/(57000*C))
 const voltage=new Float64Array(8),bits=Array(8).fill(false)
 return raw=>{
  for(let i=0;i<8;i++){
   const v=voltage[i]=raw[i]?1-(1-voltage[i])*up:voltage[i]*down
   if(v>=.7)bits[i]=true
   if(v<=.3)bits[i]=false
   raw[i]=bits[i]
  }
  return raw
 }
}
