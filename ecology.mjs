import {init,fight} from './sim.js'
import {random,start,advance} from './evolution.js'
import {tickCircuit,makeCircuit} from './logic.js'
await init()
const seed=Number(process.argv[2]||19)
const state=start(seed)
const common={power:1,mass:1,grip:1,capacity:1,armour:1,insulation:1}
const bots=start(seed+900).pools[1].map(b=>({...b,...common}))
function test(gates,power=1){
 let wins=0,draws=0,ticks=0
 for(let i=0;i<8;i++){
  const result=fight({...common,gates,power},bots[i],random({seed:1707+i*871}))
  wins+=Number(result.winner===0)
  draws+=Number(result.winner===null)
  ticks+=result.elapsed
 }
 return {wins,draws,ticks}
}
const spin=makeCircuit()
spin[14]={op:'BUF',a:8,b:0}
spin[15]={op:'NOT',a:8,b:0}
console.log(JSON.stringify({seed,founder:test(makeCircuit()),spin:test(spin),lowPowerSpin:test(spin,.5)}))
function usesPad(bot){
 // Paired histories: isolate the charging bit across a range of cue sequences.
 const a=[],b=[]
 for(let i=0;i<128;i++){
  const inputs=Array.from({length:7},(_,j)=>Boolean((i*53)&(1<<j)))
  const x=tickCircuit(bot.gates,[...inputs,false],a)
  const y=tickCircuit(bot.gates,[...inputs,i%3!==0],b)
  if(x[23]!==y[23]||x[24]!==y[24])return true
 }
 return false
}
for(let round=1;round<=Number(process.argv[3]||0);round++){
 const b=advance(state)
 const pool=state.pools.flat()
 const mean=k=>+(pool.reduce((a,g)=>a+g[k],0)/pool.length).toFixed(3)
 console.log(JSON.stringify({round,seed,padResponsive:pool.filter(usesPad).length,power:mean('power'),capacity:mean('capacity'),transfers:state.transfers,won:state.won,tested:state.tested,evidence:state.evidence,featured:b.w===null?null:test(b.bots[b.w].gates)}))
}
