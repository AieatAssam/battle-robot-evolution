import {board} from './hardware.js'
import {place} from './placement.js'
import {route} from './router.js'
import {pcbText} from './kicad.js'

export function design(gates,filter){
 const layout=place(board(gates,filter))
 // Enclose square pin-one corners in circular routing obstacles.
 const pads=layout.components.flatMap(c=>c.pads.map(p=>p.pin===1?{...p,diameter:p.diameter*Math.SQRT2}:p))
 // Retry from a clean grid, reserving space for previously blocked nets.
 const priority=new Set()
 let routing
 for(let attempt=0;attempt<5;attempt++){
  routing=route(pads,layout.width,layout.height,priority)
  if(routing.unrouted.every(net=>priority.has(net)))break
  for(const net of routing.unrouted)priority.add(net)
 }
 if(routing.unrouted.length)throw Error('Incomplete routing on '+routing.unrouted.join(', ')+'. Use the netlist for manual layout.')
 return {layout,routing,text:pcbText(layout,routing)}
}
