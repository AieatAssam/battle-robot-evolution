import {makeCircuit} from './logic.js'
import {design} from './pcb.js'
import {preflight} from './preflight.js'
const g=makeCircuit()
if(process.argv.includes('--memory')){
 g[7]={op:'SET_RESET',a:0,b:1}
 g[8]={op:'SET_RESET',a:1,b:0}
}
const filtered=process.argv.includes('--filtered')
if(filtered){
 g[0]={op:'PARITY3',a:0,b:1,c:2}
 g[1]={op:'AOI21',a:3,b:4,c:5}
 g[2]={op:'OAI21',a:7,b:9,c:10}
 g[3]={op:'D_ENABLE_CLEAR',a:9,b:10,c:6}
 g[4]={op:'T_CLEAR',a:11,b:5}
}
const filter=filtered?1.5:.5
const {text,layout,routing}=design(g,filter)
for(const check of preflight(g,layout,routing,filter))if(!check.ok)throw Error(check.name+' '+check.detail)
process.stdout.write(text)
