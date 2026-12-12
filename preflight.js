import {part} from './components.js'
import {checkCopper} from './copper.js'
import {tickCircuit} from './logic.js'

// Read package pins, independently of the simulated gate compiler. Exercises
// settled input levels only, not the analogue transient while contacts bounce.
export function checkPins(gates,parts,filter){
 const nands=[],ffs=[],inverters=new Map(),nets=new Map([['VCC',true],['GND',false]])
 const read=n=>{
  if(!nets.has(n))throw Error('Undefined signal '+n)
  return nets.get(n)
 }
 for(const u of parts.filter(p=>p.ref.startsWith('U'))){
  const pin=n=>u.pins[n-1]
  if(pin(14)!=='VCC'||pin(7)!=='GND')throw Error(u.ref+' supply pin mismatch')
  if(u.value==='SN74HC00N'){
   for(const [i,j,k] of [[1,2,3],[4,5,6],[9,10,8],[12,13,11]])
    if(pin(k))nands.push([pin(i),pin(j),pin(k)])
  }else if(u.value==='SN74HC74N'){
   for(const [clr,d,clk,pre,q] of [[1,2,3,4,5],[13,12,11,10,9]])if(pin(q)){
    if(pin(clr)!=='RESET_N'||pin(pre)!=='VCC'||pin(clk)!=='TICK')throw Error(u.ref+' timing pins')
    ffs.push([pin(d),pin(q)]);nets.set(pin(q),false)
   }
  }else if(u.value==='SN74HC14N'){
   for(const [a,b] of [[1,2],[3,4],[5,6],[9,8],[11,10],[13,12]])
    if(pin(b))inverters.set(pin(a),pin(b))
  }else throw Error('Unknown IC '+u.ref)
 }
 const ports=parts.find(p=>p.ref==='J1').pins.slice(2)
 if(ports.length!==10)throw Error('Missing test inputs')
 for(const [i,raw] of ports.entries()){
  const target=i===9?'RESET_N':i===8?'TICK':'IN'+i
  const rc='RC_'+target
  const has=(value,a,b)=>parts.some(p=>p.value===value&&p.pins[0]===a&&p.pins[1]===b)
  if(!has('10k',raw,i===9?'VCC':'GND')||!has('47k',raw,rc)||
    !has(i===9?'1uF':i===8?'220nF':part('filter',filter).name,rc,'GND')||inverters.get(inverters.get(rc))!==target)
   throw Error('Input conditioning failed on '+raw)
 }
 const led=['LED0','LED1'].map((net,i)=>{
  const d=parts.find(p=>p.ref==='D'+(i+1))
  if(d.pins[0]!=='GND'||d.pins[1]!==net)throw Error('LED polarity')
  return parts.find(p=>p.value==='2.2k'&&p.pins[1]===net).pins[0]
 })
 const memory=[]
 for(let t=0;t<256;t++){
  const bits=Array.from({length:8},(_,b)=>!!(((t*157)>>>b)&1))
  bits.forEach((bit,i)=>nets.set('IN'+i,bit))
  for(const [a,b,y] of nands)nets.set(y,!(read(a)&&read(b)))
  const expected=tickCircuit(gates,bits,memory)
  if(read(led[0])!==expected[23]||read(led[1])!==expected[24])throw Error('LED mismatch at step '+t)
  const next=ffs.map(([d])=>read(d))
  ffs.forEach(([,q],i)=>nets.set(q,next[i]))
 }
}
export function preflight(gates,layout,routing,filter){
 const parts=layout.components
 const checks=[]
 function check(name,run){
  try{run();checks.push({name,ok:true})}
  catch(e){checks.push({name,ok:false,detail:e.message})}
 }
 check('256 logic vectors · 10 filtered inputs',()=>checkPins(gates,parts,filter))
 check('Supply pins and local bypassing',()=>{
  const caps=new Set(parts.filter(p=>p.value==='100nF'&&p.pins.join()==='VCC,GND'))
  for(const u of parts.filter(p=>p.ref.startsWith('U'))){
   const v=u.pads[13]
   const match=[...caps].find(c=>Math.hypot(c.pads[0].x-v.x,c.pads[0].y-v.y)<5.2)
   if(!match)throw Error('Missing bypass at '+u.ref)
   caps.delete(match)
  }
  if(!parts.some(p=>p.value==='10uF 10V'&&p.pins.join()==='VCC,GND'))throw Error('Missing bulk capacitor')
 })
 check('Signal continuity and copper spacing',()=>{
  const errors=checkCopper(layout,routing)
  if(errors.length)throw Error(errors.slice(0,3).join(' · '))
 })
 return checks
}
