import {part} from './components.js'
// Educational indicator board. Pin numbers are 1-based, top view of TI N packages.
import {lower} from './lower.js'
const dip='Package_DIP:DIP-14_W7.62mm'
const axial='Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal'
const header='Connector_PinHeader_2.54mm:PinHeader_1x12_P2.54mm_Vertical'
export function board(gates,filter){
 const network=lower(gates)
 const {nands,ffs,signals}=network
 const parts=[],nets=new Map(),counts={}
 function component(prefix,value,footprint,pins){
  counts[prefix]=(counts[prefix]??0)+1
  const ref=prefix+counts[prefix]
  parts.push({ref,value,footprint,pins})
  pins.forEach((net,i)=>{
   if(net==null)return
   if(!nets.has(net))nets.set(net,[])
   nets.get(net).push({ref,pin:i+1})
  })
 }
 function chip(value,pins){
  component('U',value,dip,pins)
  component('C','100nF','Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm',['VCC','GND'])
 }
 for(let i=0;i<nands.length;i+=4){
  const [a,b,c,d]=nands.slice(i,i+4)
  chip('SN74HC00N',[a.a,a.b,a.y,b?.a??'GND',b?.b??'GND',b?.y,'GND',
   c?.y,c?.a??'GND',c?.b??'GND',d?.y,d?.a??'GND',d?.b??'GND','VCC'])
 }
 for(let i=0;i<ffs.length;i+=2){
  const a=ffs[i],b=ffs[i+1]
  chip('SN74HC74N',['RESET_N',a.d,'TICK','VCC',a.q,null,'GND',
   null,b?.q,'VCC',b?'TICK':'GND',b?.d??'GND',b?'RESET_N':'VCC','VCC'])
 }
 const ports=[...signals.slice(0,8),'TICK','RESET_N']
 const cap='Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm'
 component('J','BENCH',header,['VCC','GND',...ports.map(n=>'RAW_'+n)])
 component('C','10uF 10V','Capacitor_THT:CP_Radial_D6.3mm_P2.50mm',['VCC','GND'])
 // A filtered contact must never feed a plain CMOS clock input directly.
 // Two Schmitt inversions preserve polarity on each manually stepped input.
 for(let i=0;i<ports.length;i+=3){
  const pins=Array(14).fill(null)
  pins[6]='GND';pins[13]='VCC'
  const pairs=[[1,2],[3,4],[5,6],[9,8],[11,10],[13,12]]
  for(let j=0;j<3;j++){
   const n=ports[i+j],first=pairs[2*j],last=pairs[2*j+1]
   pins[first[0]-1]=n?'RC_'+n:'GND'
   pins[last[0]-1]=n?'INV_'+n:'GND'
   if(!n)continue
   pins[first[1]-1]='INV_'+n
   pins[last[1]-1]=n
   component('R','10k',axial,['RAW_'+n,n==='RESET_N'?'VCC':'GND'])
   component('R','47k',axial,['RAW_'+n,'RC_'+n])
   component('C',n==='RESET_N'?'1uF':n==='TICK'?'220nF':part('filter',filter).name,cap,['RC_'+n,'GND'])
  }
  chip('SN74HC14N',pins)
 }
 signals.slice(-2).forEach((net,i)=>{
  component('R','2.2k',axial,[net,'LED'+i])
  component('D','Red','LED_THT:LED_D3.0mm',['GND','LED'+i])
 })
 return {parts,nets,network}
}
export function bom({parts}){
 return ['Reference,Value,Footprint',...parts.map(p=>[p.ref,p.value,p.footprint].join(','))].join('\r\n')
}
export function netlist({parts,nets}){
 const components=parts.map(p=>'(comp (ref '+p.ref+') (value "'+p.value+'") (footprint "'+p.footprint+'"))')
 const wiring=[...nets].map(([net,nodes],i)=>'(net (code '+(i+1)+') (name "'+net+'")\n    '+nodes.map(n=>'(node (ref '+n.ref+') (pin '+n.pin+'))').join(' ')+')')
 return '(export (version D)\n (design (source "Relay indicator bench"))\n (components\n  '+components.join('\n  ')+')\n (nets\n  '+wiring.join('\n  ')+'))\n'
}

// A reproducible stimulus table, independent of replay frame decimation.
export function vectors(gates,evaluate){
 const state=[],rows=['cycle,IN0,IN1,IN2,IN3,IN4,IN5,IN6,IN7,D1_before_tick,D2_before_tick']
 for(let i=0;i<256;i++){
  const bits=Array.from({length:8},(_,b)=>((i*157)>>>b)&1)
  const leds=evaluate(gates,bits,state).slice(-2).map(Number)
  rows.push([i,...bits,...leds].join(','))
 }
 return rows.join('\r\n')
}
