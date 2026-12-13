import {FIELD_RATE,PAD_RATE} from './energy.js'
import {analyzeBench} from './bench-analysis.js'
import {options,part} from './components.js'
import {drawHabitat} from './habitat.js'
import {renderAncestry} from './ancestry.js'
import {beaconMode} from './senses.js'
import {board,bom,netlist,vectors} from './hardware.js'
import {probe} from './cognition.js'
import {chassis} from './chassis.js'
import {totalMass} from './damage.js'
import {draw,drawPortrait} from './arena.js'
import {label,valid,upgrade} from './evolution.js'
import {inputs,pinRefs,bench,verilog,tickCircuit} from './logic.js'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas')
for(const [key,items] of Object.entries(options)){
 const label=document.createElement('label')
 label.textContent={gear:'Transmission',wheels:'Running gear',filter:'Sensor capacitor'}[key]
 const field=document.createElement('select')
 field.name=key
 field.add(new Option('Vary by founder',''))
 items.forEach(({name},i)=>field.add(new Option(name,String((i+1)/2))))
 label.append(field)
 $('sockets').append(label)
}
function equipment(b){
 return [part('gear',b.gear).name,part('wheels',b.wheels).name,part('filter',b.filter).name].join(' · ')
}
let layoutJob,worker,state,best,frames=[],paused=false,busy=false,index=0,last=0,chosen=14,until=0
let lastSelected,displayed=[],tour,robots,selectedEvent,started=0,roamTime=0,lastPaint=0,requestTime=0,priorPause=false
const lanes=Math.max(1,Math.min(matchMedia('(pointer:coarse)').matches?2:6,(navigator.hardwareConcurrency||2)-1))
function mode(replaying){
 for(const id of ['lab','encounter','again','back','seek','speed','padReserve'])$(id).hidden=!replaying
 for(const id of ['compute','forestInfo','paceLabel'])$(id).hidden=replaying
 $('viewTitle').textContent=replaying?'Encounter':'Woodland reserve'
}
function tree(){
 renderAncestry($('ancestry'),state?.events??[],openConflict,lastSelected)
}
function openConflict(event){
 priorPause=paused
 clearLayout()
 lastSelected=event.id
 selectedEvent=event
 best=event.detail
 $('padRate').textContent=best.bots[0].field?FIELD_RATE:PAD_RATE
 $('studyResults').replaceChildren()
 $('study').disabled=false
 frames=[]
 mode(true)
 pause(false)
 $('result').hidden=true
 $('duel').replaceChildren();$('lineage').hidden=true;$('probe').replaceChildren()
 $('match').textContent='Replaying '+event.parents.join(' × ')
 worker.postMessage({conflict:event.id,detail:best})
 $('viewTitle').scrollIntoView({block:'start'})
}
$('back').onclick=()=>{
 selectedEvent=null;frames=[];best=null;clearLayout()
 mode(false);pause(priorPause);tree()
 $('result').hidden=true
 $('match').textContent='Round '+state.round
 $('vault').textContent='Select a crossing to inspect its donor.'
 paintHabitat()
}
function paintHabitat(){
 if(!tour)return
 const t=Math.min(50,roamTime/Math.max(650,Number($('pace').value),requestTime||1000)*50)
 const a=tour.frames[Math.floor(t)],b=tour.frames[Math.ceil(t)],f=t%1
 displayed=a.map((p,i)=>({...p,bot:robots.get(p.id),
  x:p.x+(b[i].x-p.x)*f,y:p.y+(b[i].y-p.y)*f,angle:p.angle+(b[i].angle-p.angle)*f}))
 drawHabitat(canvas,displayed,tour.sites,roamTime,Math.floor(t))
}
canvas.onclick=e=>{
 if(selectedEvent||!tour)return
 const box=canvas.getBoundingClientRect()
 const dist=p=>Math.hypot((p.x-(e.clientX-box.left)/box.width)*1400,(p.y-(e.clientY-box.top)/box.height)*1000)
 const winner=displayed.slice().sort((a,b)=>dist(a)-dist(b))[0]
 if(!winner||dist(winner)>50)return
 const filter=$('ancestry').querySelector('select')
 filter.value=String(winner.id)
 if(!filter.value){$('match').textContent='#'+winner.id+' · first round in progress';return}
 pause(true)
 filter.dispatchEvent(new Event('change'))
 $('forestInfo').scrollIntoView({block:'start'})
}
const key='relay-checkpoint-2'
function download(name,text){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function begin(load,initial={randomWiring:1},seed){
 lastSelected=null;selectedEvent=null;mode(false);tour=null;requestTime=0;started=0;roamTime=0
 clearLayout()
 $("lineage").hidden=true
 worker?.terminate()
 worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
 busy=true;frames=[];best=null;state=null;until=0;pause(false)
 for(const id of ['patterns','dependent','recall','fixed','hall','trialWins'])$(id).textContent='–'
 $('legs').replaceChildren()
 $('proof').textContent=''
 $('challenge').textContent='Comparing circuits on identical chassis…'
 $('result').hidden=true;$('duel').replaceChildren();$('probe').replaceChildren()
 $('match').textContent='Simulating first battles…'
 $('vault').textContent='Testing survivors and donor traits…'
 worker.onerror=()=>{$('match').textContent='Simulation failed to start'}
 worker.onmessage=({data})=>{
  if(data.tour){
   tour=data.tour;robots=new Map(data.robots.map(b=>[b.id,b]));roamTime=0
   if(!selectedEvent)paintHabitat()
   return
  }
  if(data.conflict&&data.conflict!==selectedEvent?.id)return
  if('study' in data){
   $('study').disabled=false
   const results=$('studyResults')
   if(!data.study){results.textContent='Original outcome could not be reproduced.';return}
   const name=w=>w===null?'Double shutdown':label(best.bots[w])
   results.textContent='Original winner · '+name(best.w)
   data.study.forEach(({reset,clock,dark,mirror},i)=>{
    const p=document.createElement('p'),title=document.createElement('b')
    title.textContent='Testing '+label(best.bots[i])
    p.append(title,document.createElement('br'),'Cleared · '+name(reset),
     document.createElement('br'),'All sensor writes blocked · '+name(clock),
     document.createElement('br'),'Optical writes blocked · '+name(dark),
     document.createElement('br'),'Bearings swapped · '+name(mirror))
    results.append(p)
   })
   return
  }
  if(data.progress){
   $('roundProgress').textContent='Evaluated '+data.progress+' / '+state.pools.length+' ranges'
   return
  }
  if(!data.conflict)busy=false
  if(data.error)return alert(data.error)
  if(!data.conflict){
  state=data.state
  const size=state.pools.length*8
  const picker=$('sampleRound')
  const previous=picker.selectedIndex>0?picker.value:null
  picker.replaceChildren(...(state.samples??[]).slice().reverse().map(x=>new Option('Round '+x.round,x.round)))
  if(previous&&state.samples?.some(x=>String(x.round)===previous))picker.value=previous
  showSample()
  const population=state.pools.flat()
  const modes=population.map(beaconMode)
  $('inventory').replaceChildren(...Object.entries(options).flatMap(([key,choices])=>choices.map(choice=>{
   const count=population.filter(b=>part(key,b[key])===choice).length
   const row=document.createElement('div')
   const bar=document.createElement('progress')
   bar.max=size;bar.value=count;bar.setAttribute('aria-label',choice.name)
   row.append(choice.name,bar,String(count))
   return row
  })))
  $('sensors').textContent=(state.pulsed?'Pulsed optics · ':'Continuous optics · ')+['optical','magnetic',null].map(mode=>modes.filter(m=>m===mode).length+' '+(mode??'standard')).join(' · ')
  $('compute').textContent=data.lanes+' simulation worker'+(data.lanes===1?'':'s')
  if(!selectedEvent){
   $('match').textContent='Round '+state.round+' · '+size+' robots'
   $('vault').textContent=state.transfers+' inherited traits across '+state.round+' rounds.'
   tree()
  }
  if(started&&data.diversity){
   requestTime=performance.now()-started
   $('speedInfo').textContent=(requestTime/1000).toFixed(2)+' s / round'
  }
  $('roundProgress').textContent='Round '+state.round+' complete'
  try{localStorage.setItem(key,JSON.stringify(state))}catch{}
  $('summary').innerHTML=['Round','Matches','Groups'].map((t,i)=>'<div><small>'+t+'</small><b>'+[state.round,state.round*size/2,state.pools.length][i]+'</b></div>').join('')
  $('score').textContent=state.history.at(-1)??'–'
  $('trend').innerHTML='<polyline fill="none" stroke="#ccf764" stroke-width="2" points="'+state.history.map((v,i)=>[i*5+2,50-(v-40)*.5].join(',')).join(' ')+'"/>'
  $('branches').innerHTML=state.pools.map((p,i)=>'<span><small>GROUP '+(i+1)+'</small>'+Math.max(...p.map(b=>b.score))+'</span>').join('')
  $('counts').textContent=state.vault.length+' niches · '+state.transfers+' transfers · '+state.won+'/'+state.tested+' debut wins'
  $('chips').innerHTML=state.vault.slice(0,8).map(v=>'<span title="Robot '+v.from+' · replacement cost '+v.gain+' points">'+v.part+' +'+v.gain+'</span>').join('')
  $('fresh').title='Current seed '+state.origin
  if($('archive').open)showArchive()
  $('hall').textContent=state.hall?.length??0
  if(data.diversity){
   $('patterns').textContent=data.diversity.distinct
   $('fixed').textContent=data.diversity.constant
  }
  if(data.memory){
   $('recall').textContent=data.memory.strong+'/'+size
   $('dependent').textContent=data.memory.dependent+'/'+size
   $('memoryTrend').innerHTML='<polyline fill="none" stroke="#43dfeb" stroke-width="2" points="'+data.memory.history.map((v,i)=>[i*5+2,49-v*45/size].join(',')).join(' ')+'"/>'
  }
  const rows=Object.entries(state.evidence??{})
  $('effects').replaceChildren(...rows.map(([part,e])=>{
   const row=document.createElement('div')
   for(const v of [part,e.helped,e.same,e.hurt]){
    const cell=document.createElement('span')
    cell.textContent=v
    row.append(cell)
   }
   return row
  }))
  $('noTests').hidden=rows.length>0
  }
  if(data.frames){
   frames=data.frames;index=0;until=0
   $('trialWins').textContent=best.w===null?'–':best.trialWins+'/6 wins'
   $('proof').textContent=best.w===null?'':best.contested+' contested wins · '+best.decisive+' sensing-dependent · '+best.independent+' held without charging'
   const tactic=['reverse','clockwise spin','counterclockwise spin','forward'][best.mode]
   $('challenge').textContent=best.w===null?'Double shutdown. Neither robot reproduced.':
     'Round '+best.round+' · Child '+best.child+' · '+best.tested+' distinct candidate'+(best.tested===1?'':'s')+' · Fixed tactic · '+tactic+'.'
   $('legs').replaceChildren()
   if(best.record){
    const opponents=['Current',best.round===1?'Other group':'Past', 'Fixed']
    opponents.forEach((name,j)=>{
     const row=document.createElement('div')
     row.textContent=name
     for(const result of best.record.slice(2*j,2*j+2)){
      const mark=document.createElement('span')
      mark.className='leg'+result
      mark.textContent=result
      row.append(mark)
     }
     $('legs').append(row)
    })
   }
   $('seek').max=frames.length-1
   $('match').textContent='R'+best.round+' · '+(selectedEvent.location?.contact?'Path crossing':'Closest approach')
   $('vault').textContent=best.w===null?'Both shut down. Two new founders enter the population.':'Round '+best.round+' · '+(best.donor?'Robot '+best.donor.from+' donated '+best.donor.part+' (+'+best.donor.gain+')'+'. ':'No new donation. ')+(best.graft?'Child '+best.child+' inherited '+best.graft.part+' (replay +'+best.graft.delta+')'+' from '+best.graft.from+'.':'Child '+best.child+' used mutation alone.')
   $('duel').innerHTML=best.bots.map((b,j)=>'<article><div class="row">'+label(b)+'<small id="pct'+j+'"></small></div><progress id="bar'+j+'" max="1"></progress><div id="hull'+j+'" class="hull"></div><div class="hull" id="supply'+j+'"></div><small>'+equipment(b)+'<br>Armour '+b.armour.toFixed(2)+' · Thermal insulation '+b.insulation.toFixed(2)+'<br>Cost '+best.m[j].cost+' · Drive '+b.power.toFixed(2)+' · Logic '+best.m[j].logic.toFixed(2)+'</small><div class="pickup" id="pickup'+j+'"></div></article>').join('')
   best.bots.forEach((b,i)=>$('bot').options[i].text=label(b))
   showBodies(best)
   gates();paint()
  }
 }
 worker.postMessage(load?{load,lanes}:{initial,lanes,seed:seed??crypto.getRandomValues(new Uint32Array(1))[0]})
}
function selected(){return best?.bots[$('bot').selectedIndex]}
function clearLayout(){
 layoutJob?.terminate()
 $('layout').disabled=false
 $('getBoard').hidden=true
 $('getBoard').onclick=null
 $('checks').replaceChildren()
 $('routing').textContent=''
}
function gates(){
 clearLayout()
 if(!best)return
 const report=probe(selected().gates)
 const circuit=board(selected().gates,selected().filter)
 const info=analyzeBench(circuit)
 const timing=info.filters.IN0
 $('equipment').textContent=equipment(selected())
 $('timing').textContent=info.depth+' NAND stages · ~'+info.logicDelayNs+' ns · peak data fan-out '+info.fanOut+
  (info.fanOutNet?' on '+info.fanOutNet:'')+'\nSensor rise '+timing.chargeMs+' ms · release '+timing.dischargeMs+' ms'
 $('assumptions').textContent=info.assumptions
 const {nands,ffs}=circuit.network
 $('parts').textContent=nands.length+' NAND gates · '+ffs.length+' flip-flops · '+circuit.parts.filter(p=>p.ref.startsWith('U')).length+' DIP chips'
 const sensor=beaconMode(selected())
 $('report').textContent=(sensor?sensor+' pad · pins 3–5 read pad near, left, right':'Standard · rival proximity and boundary')+' · '+report.cells+' connected memory cells · '+report.recall+'/12 recall · '+report.recovery+'/12 reversals'
 $('probe').replaceChildren(...selected().gates.map((g,i)=>{
  const el=document.createElement('button');el.textContent=g.op
  el.onclick=()=>{chosen=i;paint()};return el
 }))
}
function paint(){
 if(!frames.length)return
 const pair=frames[index]
 draw(canvas,pair,best.bots,frames.slice(Math.max(0,index-32),index))
 $('seek').value=index
 $('result').hidden=index<frames.length-1
 $('result').textContent=best.w===null?'Double shutdown · no survivor':label(best.bots[best.w])+' wins · '+best.reason
 $('padReserve').textContent='Pad '+Math.round(pair[0].reserve*100)+'% · '+(index/15).toFixed(1)+' s'
 pair.forEach((p,j)=>{
  $('pickup'+j).textContent=(p.charging?'Charging':'Collected')+' +'+p.received.toFixed(2)
  $('pct'+j).textContent=Math.round(p.energy*100)+'%';$('bar'+j).value=p.energy;$('hull'+j).textContent='Hull '+Math.round(100*p.integrity)+'%'+ ' · '+p.temperature.toFixed(1)+' °C';$('supply'+j).textContent=p.voltage.toFixed(2)+' V · '+p.current.toFixed(2)+' A'})
 const sample=pair[$('bot').selectedIndex]
 const signals=sample.signals
 $('conditioned').textContent='Raw       '+sample.raw.map(Number).join(' ')+'\nFiltered  '+signals.slice(0,8).map(Number).join(' ')
 const pins=inputs.slice()
 if(beaconMode(selected()))pins.splice(2,3,'padNear','padLeft','padRight')
 const g=selected().gates[chosen],name=n=>pins[n]??'G'+(n-8)
 Array.from($('probe').children).forEach((el,j)=>el.className=(signals[j+9]?'on ':'')+(j===chosen?'selected':''))
 const trace=$('trace').getContext('2d')
 trace.clearRect(0,0,600,128)
 const series=frames.slice(Math.max(0,index-59),index+1)
 ;[0,1,chosen+9,23,24].forEach((pin,row)=>{
  trace.strokeStyle=row===2?'#ccf764':'#43dfeb'
  trace.fillStyle='#c3cdd4';trace.font='18px monospace'
  trace.fillText(['LEFT','RIGHT','G'+(chosen+1),'OUT L','OUT R'][row],2,20+row*25)
  trace.beginPath()
  series.forEach((frame,i)=>{
   const x=600-8.6*(series.length-i), y=21+row*25-15*Number(frame[$('bot').selectedIndex].signals[pin])
   trace.lineTo(x,y);trace.lineTo(x+8.6,y)
  })
  trace.lineWidth=2;trace.stroke()
 })
 $('inspect').textContent='G'+(chosen+1)+' · '+g.op+' ('+pinRefs(g).map(name).join(', ')+') → '+Number(!!signals[chosen+9])+'   ·   G15 / G16 drive left / right'
}
function pause(value){
 paused=value;$('pause').textContent=value?'▶ Run':'Ⅱ Pause';$('live').textContent=value?'Ⅱ PAUSED':selectedEvent?'▶ REPLAY':'● RUNNING'
}
$('pause').onclick=()=>{if(paused&&until){index=0;until=0}pause(!paused)}
$('again').onclick=()=>{index=0;until=0;pause(false);paint()}
$('seek').oninput=e=>{pause(true);index=+e.target.value;until=0;paint()}
$('bot').onchange=()=>{gates();paint()}
$('save').onclick=()=>state&&download('relay-'+state.round+'.json',JSON.stringify(state))
$('load').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{if(f.size>4000000)throw Error()
 const s=JSON.parse(await f.text());if(!valid(upgrade(s)))throw Error();begin(s)}
 catch{alert('Invalid Relay checkpoint')}finally{e.target.value=''}
}
let wasPaused
$('fresh').onclick=()=>{wasPaused=paused;pause(true);$('setup').showModal()}
$('cancel').onclick=()=>$('setup').close()
$('setup').onclose=()=>pause(wasPaused)
$('params').onsubmit=e=>{
 e.preventDefault()
 const {seed,...initial}=Object.fromEntries([...new FormData(e.target)].filter(([,v])=>v!=='').map(([k,v])=>[k,Number(v)]))
 wasPaused=false;$('setup').close();begin(null,initial,seed)
}
$('diagram').onclick=()=>best&&download(label(selected())+'.svg',bench(selected().gates))
$('hdl').onclick=()=>best&&download(label(selected())+'.v',verilog(selected().gates))
let saved
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
begin(valid(upgrade(saved))?saved:null)
setInterval(()=>{
 if(!busy&&!paused&&!selectedEvent&&(!document.hidden||$('pace').value==='-1')&&(!tour||roamTime>=Number($('pace').value))){
  busy=true;started=performance.now();worker.postMessage({advance:true})
 }
},60)
function animate(now){
 if(!selectedEvent&&!paused&&!document.hidden&&tour&&now-lastPaint>=33){
  roamTime+=Math.min(100,now-lastPaint);lastPaint=now
  paintHabitat()
 }
 if(!paused&&frames.length&&!until&&now-last>=1000/(15*parseInt($('speed').value))){
  index=Math.min(index+1,frames.length-1);paint();last=now
  if(index===frames.length-1){until=now+1500;pause(true)}
 }
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)

function showArchive(){
 $('entries').replaceChildren(...state.vault.map(v=>{
  const row=document.createElement('p')
  const value=Array.isArray(v.value)?v.value.length+' gates':v.value.toFixed(3)
  row.textContent='#'+v.from+'  ·  '+v.part+'  '+value+'  ·  +'+v.gain+' points'
  return row
 }))
}
$('archive').ontoggle=()=>{if(state)showArchive()}

$('pcb').onclick=()=>best&&download(label(selected())+'.net',netlist(board(selected().gates,selected().filter)))
$('bom').onclick=()=>best&&download(label(selected())+'-bom.csv',bom(board(selected().gates,selected().filter)))
$('vectors').onclick=()=>best&&download(label(selected())+'-test.csv',vectors(selected().gates,tickCircuit))

$('layout').onclick=()=>{
 if(!best)return
 pause(true)
 const name=label(selected())
 clearLayout()
 const job=layoutJob=new Worker(new URL('./pcb-worker.js',import.meta.url),{type:'module'})
 $('layout').disabled=true
 $('routing').textContent='Routing '+name+'…'
 function finish(message){
  $('routing').textContent=message
  $('layout').disabled=false
  job.terminate()
 }
 job.onerror=()=>finish('Layout worker failed. The netlist is still available.')
 job.onmessage=({data})=>{
  if(data.error)return finish(data.error)
  for(const check of data.checks){
   const line=document.createElement('p')
   line.textContent=(check.ok?'✓ ':'✕ ')+check.name+(check.detail?' · '+check.detail:'')
   line.className=check.ok?'pass':'fail'
   $('checks').append(line)
  }
  if(!data.text)return finish('Export blocked. Review the failed checks.')
  $('getBoard').hidden=false
  $('getBoard').onclick=()=>download(name+'.kicad_pcb',data.text)
  finish(name+' · '+data.summary+'. Refill zones and run DRC before use.')
 }
 job.postMessage({gates:selected().gates,filter:selected().filter})
}

function showBodies({bots,w,offspring,graft}){
 $('lineage').hidden=false
 const portraits=$('portraits')
 portraits.replaceChildren()
 for(const [i,b] of (offspring?[...bots,offspring]:bots).entries()){
  const shape=chassis(b)
  const card=document.createElement('figure')
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=240
  const role=i===2?'Offspring':w===null?'Shutdown':i===w?'Survivor':'Rival'
  canvas.setAttribute('aria-label',role+' '+label(b))
  drawPortrait(canvas,b,i===2?w:i)
  const caption=document.createElement('figcaption')
  caption.textContent=role+' #'+b.id+'\n'+Math.round(shape.halfLength*200)+' × '+Math.round(shape.halfWidth*200)+' cm\n'+totalMass(b).toFixed(2)+' kg'
  card.append(canvas,caption)
  portraits.append(card)
 }
 if(!offspring){
  $('changes').textContent='Both robots shut down. Two new founders take their places.'
  return
 }
 const changed=['length','width','bevel','armour','grip','capacity','wheels','gear','filter','beacon'].filter(k=>offspring[k]!==bots[w][k])
 $('changes').textContent=(changed.length?'Changed traits include '+changed.join(', ')+'.':'The offspring kept the survivor’s visible equipment.')+
  (graft?' Inherited '+graft.part+' from #'+graft.from+'.':'')+' All bodies shown at the same scale.'
}

function showSample(){
 const sample=state?.samples?.find(x=>x.round===Number($('sampleRound').value))
 $('leaders').replaceChildren()
 $('movement').textContent=sample?sample.pivots+' of '+state.pools.length*8+' pivoted in place during roaming.':'Waiting for the next sample.'
 sample?.leaders.forEach((b,i)=>{
  const row=document.createElement('div')
  const head=document.createElement('b')
  head.textContent='Range '+(i+1)+' · #'+b.id+' · '+b.wins+' wins'
  row.append(head,'Depth '+b.depth+' · '+b.connected+' gates · '+(b.responsive??b.channels)+' inputs',
   ...(b.responsive==null?[]:[document.createElement('br'),b.delayed+' delayed only · '+b.interaction+' interacting']),
   document.createElement('br'),'Cue retention '+Math.round(100*b.causal)+'% · '+b.distance+' m',
   document.createElement('br'),part('gear',b.gear).name+' · '+part('wheels',b.wheels).name,
   document.createElement('br'),'Capacity '+b.capacity.toFixed(2)+' · Drive '+b.power.toFixed(2),
   ...(b.surface==null?[]:[document.createElement('br'),'Ground softness '+Math.round(100*b.surface)+'%']))
  $('leaders').append(row)
 })
}
$('sampleRound').onchange=showSample

$('study').onclick=()=>{
 if(!selectedEvent)return
 $('study').disabled=true
 $('studyResults').textContent='Replaying matched conditions…'
 worker.postMessage({study:selectedEvent.id,detail:selectedEvent.detail})
}
