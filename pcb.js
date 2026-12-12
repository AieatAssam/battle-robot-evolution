import {board} from './hardware.js'
import {place} from './placement.js'
import {route} from './router.js'
import {pcbText} from './kicad.js'

export function design(gates){
 const layout=place(board(gates))
 // Enclose square pin-one corners in circular routing obstacles.
 const pads=layout.components.flatMap(c=>c.pads.map(p=>p.pin===1?{...p,diameter:p.diameter*Math.SQRT2}:p))
 const routing=route(pads,layout.width,layout.height)
 if(routing.unrouted.length)throw Error('Incomplete routing on '+routing.unrouted.join(', ')+'. Use the netlist for manual layout.')
 return {layout,routing,text:pcbText(layout,routing)}
}
