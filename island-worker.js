import {init} from './sim.js'
import {solveIsland} from './evolution.js'
const ready=init()
self.onmessage=async({data})=>{
 await ready
 postMessage(solveIsland(data))
}
