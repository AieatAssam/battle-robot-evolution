import {board,bom,netlist,vectors} from './hardware.js'
import {probe} from './cognition.js'
import {chassis} from './chassis.js'
import {totalMass} from './damage.js'
import {draw,drawPortrait} from './arena.js'
import {label,valid,upgrade} from './evolution.js'
import {inputs,bench,verilog,tickCircuit} from './logic.js'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas')
let layoutJob,worker,state,best,frames=[],paused=false,busy=false,index=0,last=0,chosen=14,until=0
const key='relay-checkpoint-2'
function download(name,text){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function begin(load,initial={randomWiring:1},seed){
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
  if(data.progress){
   $('roundProgress').textContent='Evaluated '+data.progress+' / 4 groups'
   return
  }
  busy=!!data.preview
  if(data.error)return alert(data.error)
  if(!data.preview){
  state=data.state
  $('roundProgress').textContent='Round '+state.round+' complete'
  try{localStorage.setItem(key,JSON.stringify(state))}catch{}
  $('summary').innerHTML=['Round','Matches','Groups'].map((t,i)=>'<div><small>'+t+'</small><b>'+[state.round,state.round*16,4][i]+'</b></div>').join('')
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
   $('recall').textContent=data.memory.strong+'/32'
   $('dependent').textContent=data.memory.dependent+'/32'
   $('memoryTrend').innerHTML='<polyline fill="none" stroke="#43dfeb" stroke-width="2" points="'+data.memory.history.map((v,i)=>[i*5+2,49-v*1.4].join(',')).join(' ')+'"/>'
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
   best=data.best;frames=data.frames;index=0;until=0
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
   $('match').textContent='REPLAY  /  R'+best.round+'  ·  GROUP '+(best.island+1)
   $('vault').textContent=best.w===null?'Both shut down. Two new founders enter the population.':'Round '+best.round+' · '+(best.donor?'Robot '+best.donor.from+' donated '+best.donor.part+' (+'+best.donor.gain+')'+'. ':'No new donation. ')+(best.graft?'Child '+best.child+' inherited '+best.graft.part+' (replay +'+best.graft.delta+')'+' from '+best.graft.from+'.':'Child '+best.child+' used mutation alone.')
   $('duel').innerHTML=best.bots.map((b,j)=>'<article><div class="row">'+label(b)+'<small id="pct'+j+'"></small></div><progress id="bar'+j+'" max="1"></progress><div id="hull'+j+'" class="hull"></div><div class="hull" id="supply'+j+'"></div><small>Armour '+b.armour.toFixed(2)+' · Thermal insulation '+b.insulation.toFixed(2)+'<br>Cost '+best.m[j].cost+' · Drive '+b.power.toFixed(2)+' · Logic '+best.m[j].logic.toFixed(2)+'</small><div class="pickup" id="pickup'+j+'"></div></article>').join('')
   best.bots.forEach((b,i)=>$('bot').options[i].text=label(b))
   showBodies(best)
   gates();paint()
  }
 }
 worker.postMessage(load?{load}:{initial,seed:seed??crypto.getRandomValues(new Uint32Array(1))[0]})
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
 const circuit=board(selected().gates)
 const {nands,ffs}=circuit.network
 $('parts').textContent=nands.length+' NAND gates · '+ffs.length+' flip-flops · '+circuit.parts.filter(p=>p.ref.startsWith('U')).length+' DIP chips'
 $('report').textContent=report.cells+' connected memory cells · '+report.recall+'/12 recall · '+report.recovery+'/12 reversals'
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
 const signals=pair[$('bot').selectedIndex].signals
 const g=selected().gates[chosen],name=n=>inputs[n]??'G'+(n-8)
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
 $('inspect').textContent='G'+(chosen+1)+' · '+g.op+' ('+[g.a,...(['NOT','BUF','DELAY','TOGGLE','RISING','FALLING','PULSE'].includes(g.op)?[]:[g.b]),...(['MAJ','MUX'].includes(g.op)?[g.c??(g.op==='MAJ'?8:g.b)]:[])].map(name).join(', ')+') → '+Number(!!signals[chosen+9])+'   ·   G15 / G16 drive left / right'
}
function pause(value){
 paused=value;$('pause').textContent=value?'▶ Run':'Ⅱ Pause';$('live').textContent=value?'Ⅱ PAUSED':'● RUNNING'
}
$('pause').onclick=()=>pause(!paused)
$('again').onclick=()=>{index=0;until=0;pause(false);paint()}
$('seek').oninput=e=>{pause(true);index=+e.target.value;until=0;paint()}
$('bot').onchange=()=>{gates();paint()}
$('save').onclick=()=>state&&download('relay-'+state.round+'.json',JSON.stringify(state))
$('load').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{if(f.size>1000000)throw Error()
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
 if(!busy&&!paused&&!document.hidden){
  busy=true;worker.postMessage({first:!frames.length,show:!frames.length||!!until&&performance.now()>until})
 }
},250)
function animate(now){
 if(!paused&&frames.length&&!until&&now-last>=1000/(15*parseInt($('speed').value))){
  index=Math.min(index+1,frames.length-1);paint();last=now
  if(index===frames.length-1)until=now+1500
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

$('pcb').onclick=()=>best&&download(label(selected())+'.net',netlist(board(selected().gates)))
$('bom').onclick=()=>best&&download(label(selected())+'-bom.csv',bom(board(selected().gates)))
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
 job.postMessage(selected().gates)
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
 const changed=['length','width','bevel','armour','grip','capacity'].filter(k=>offspring[k]!==bots[w][k])
 $('changes').textContent=(changed.length?'Changed exterior traits include '+changed.join(', ')+'.':'The offspring kept the survivor’s exterior.')+
  (graft?' Inherited '+graft.part+' from #'+graft.from+'.':'')+' All bodies shown at the same scale.'
}
