import {makeCircuit} from './logic.js'
import {design} from './pcb.js'
const g=makeCircuit()
if(process.argv.includes('--memory')){
 g[7]={op:'SET_RESET',a:0,b:1}
 g[8]={op:'SET_RESET',a:1,b:0}
}
process.stdout.write(design(g).text)
