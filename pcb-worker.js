import {design} from './pcb.js'
import {preflight} from './preflight.js'
self.onmessage=({data})=>{
 try{
  const {text,routing,layout}=design(data.gates,data.filter)
  const checks=preflight(data.gates,layout,routing,data.filter)
  postMessage({text:checks.every(c=>c.ok)?text:null,checks,summary:layout.components.length+' parts · '+routing.vias.length+' vias · '+routing.tracks.length+' segments'})
 }catch(e){postMessage({error:e.message})}
}
