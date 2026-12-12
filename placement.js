// Integer placement units of 0.05 inch. All pad coordinates in mm on output.
export function place({parts}){
 const unit=1.27,components=[]
 function add(p,x,y,w,h,offsets,dia=1.6,drill=.8){
  const pads=offsets.map(([dx,dy],i)=>({x:(x+dx)*unit,y:(y+dy)*unit,
   pin:i+1,net:p.pins[i]??null,diameter:dia,drill}))
  components.push({...p,x:x*unit,y:y*unit,w,h,pads})
 }
 let logic=0,filter=0,led=0
 const dippins=Array.from({length:14},(_,i)=>i<7?[-3,2*i-6]:[3,20-2*i])
 const axial=[[-4,0],[4,0]],cap=[[-2,0],[2,0]],pair=[[-1,0],[1,0]]
 for(const [idx,p] of parts.entries()){
  if(p.ref.startsWith('U')){
   const input=p.value==='SN74HC14N'
   const x=input?16+30*filter++:11+20*(logic%6)
   const y=input?23:60+26*Math.floor(logic++/6)
   add(p,x,y,6.4,19.4,dippins,1.6,.9)
   add(parts[idx+1],x+5,y-10,6,2.5,cap)
  }else if(p.ref==='J1'){
   add(p,48,5,2.54,30.48,Array.from({length:12},(_,i)=>[0,i*2-11]),1.75,1)
   // Rotate the single row at the top edge without altering pin numbering.
   const j=components.at(-1)
   j.w=30.48;j.h=2.54
   j.pads.forEach((pad,i)=>{pad.x=(37+2*i)*unit;pad.y=5*unit})
  }else if(p.value==='10uF 10V')add(p,29,5,6.3,6.3,pair,1.7)
  else if(p.value==='10k'){
   const port=Number(p.ref.slice(1))-1
   const x=16+30*Math.floor(port/6),y=35+5*(port/2%3)
   add(p,x-9,y,6.3,2.5,axial)
   add(parts[idx+1],x+2,y,6.3,2.5,axial)
   add(parts[idx+2],x+11,y,6,2.5,cap)
  }else if(p.value==='2.2k'){
   add(p,82+20*led,5,6.3,2.5,axial)
   add(parts[idx+1],91+20*led++,5,3.8,3.8,pair,1.7,.9)
  }
 }
 if(components.length!==parts.length)throw Error('Missing footprint')
 return {components,width:122*unit,height:(50+26*Math.ceil(logic/6))*unit}
}
