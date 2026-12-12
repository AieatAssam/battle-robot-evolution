import {probe} from './cognition.js'
import {init} from './sim.js'
import {advance,replay,start,valid} from './evolution.js'
let state
const ready=init()
self.onmessage=async({data})=>{
 await ready
 if(data.load){
  if(!valid(data.load))return postMessage({error:'Invalid checkpoint'})
  state=data.load
 }
 if(data.seed!=null)state=start(data.seed,data.initial)
 if(data.load||data.seed!=null)return postMessage({state})
 const best=advance(state,(group,leader)=>{
  if(data.first&&group===1)postMessage({preview:true,best:leader,frames:replay(leader)})
  postMessage({progress:group})
 })
 const strong=state.pools.flat().filter(b=>probe(b.gates).recall>6).length
 state.recallHistory??=[]
 state.recallHistory.push(strong)
 if(state.recallHistory.length>60)state.recallHistory.shift()
 postMessage({memory:{strong,history:state.recallHistory},state,best,frames:data.show&&!data.first?replay(best):null})
}
