import {replayStudy} from './replay-study.js'
import {sampleLeaders} from './diagnostics.js'
import {historyDependent,behavioralKey} from './diversity.js'
import {fixedPolicy} from './league.js'
import {probe} from './cognition.js'
import {init} from './sim.js'
import {planRound,solveIsland,finishRound,replay,start,valid} from './evolution.js'

const constants=new Set([0,1,2,3].map(i=>behavioralKey(fixedPolicy(i))))
const ready=init()
let state,lanes=[]
function dispatch(lane,job){
 return new Promise((resolve,reject)=>{
  const watchdog=setTimeout(()=>reject(Error('No response from worker')),30000)
  lane.onmessage=e=>{clearTimeout(watchdog);resolve(e.data)}
  lane.onerror=e=>{clearTimeout(watchdog);e.preventDefault();reject(Error('Worker unavailable'))}
  lane.postMessage(job)
 })
}
async function compute(jobs){
 let next=0,done=0
 const results=[]
 async function run(lane){
  while(next<jobs.length){
   const i=next++
   results[i]=await dispatch(lane,jobs[i])
   postMessage({progress:++done})
  }
 }
 if(lanes.length){
  try{
   await Promise.all(lanes.map(run))
   return results
  }catch{
   lanes.forEach(w=>w.terminate())
   lanes=[]
  }
 }
 return jobs.map(solveIsland)
}
self.onmessage=async({data})=>{
 await ready
 if(data.load||data.seed!=null){
  state=data.load??start(data.seed,data.initial)
  if(!valid(state))return postMessage({error:'Invalid checkpoint'})
  const count=Math.min(state.pools.length,data.lanes||1)
  try{
   if(count>1)for(let i=0;i<count;i++)lanes.push(new Worker(new URL('./island-worker.js',import.meta.url),{type:'module'}))
  }catch{lanes.forEach(w=>w.terminate());lanes=[]}
  return postMessage({state,lanes:lanes.length||1})
 }
 if(data.study)return postMessage({conflict:data.study,study:replayStudy(data.detail)})
 if(data.conflict)return postMessage({conflict:data.conflict,frames:replay(data.detail)})
 const {jobs,tour,seed}=planRound(state)
 postMessage({tour,robots:state.pools.flat()})
 const results=await compute(jobs)
 finishRound(state,seed,results)
 if(state.round===1||state.round%4===0){
  state.samples??=[]
  state.samples.push(sampleLeaders(state,tour))
  if(state.samples.length>60)state.samples.shift()
 }
 const bots=state.pools.flat()
 const keys=bots.map(b=>behavioralKey(b.gates))
 const diversity={distinct:new Set(keys).size,constant:keys.filter(k=>constants.has(k)).length}
 const strong=bots.filter(b=>probe(b.gates).recall>6).length
 state.recallHistory??=[]
 state.recallHistory.push(strong)
 if(state.recallHistory.length>60)state.recallHistory.shift()
 postMessage({lanes:lanes.length||1,diversity,memory:{dependent:bots.filter(b=>historyDependent(b.gates)).length,strong,history:state.recallHistory},state})
}
