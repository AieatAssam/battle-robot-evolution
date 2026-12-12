import {start,advance,random} from './evolution.js'
import {fight,init} from './sim.js'
import {makeCircuit,tickCircuit} from './logic.js'
import {cone} from './harvest.js'
await init()
const rounds=Number(process.argv[2]||20)
for(const seed of process.argv[3]?[Number(process.argv[3])]:[19,73,211]){
 const s=start(seed)
 const opponents=start(seed+919).pools[2]
 for(let r=0;r<=rounds;r++){
  if(r)advance(s)
  if(r%5&&r!==rounds)continue
  const bots=s.pools.flatMap(p=>p.slice().sort((a,b)=>b.score-a.score).slice(0,2))
  let wins=0,standard=0,reset=0,memory=0,distinct=new Set(),stateful=0,shutdowns=0
  for(const bot of bots){
   const live=[...cone(bot.gates,14,cone(bot.gates,15))]
   memory+=live.filter(i=>['SET_RESET','TOGGLE','DELAY','RISING','FALLING','PULSE','LATCH','SAMPLE'].includes(bot.gates[i].op)).length
   const signature=[]
   for(const side of [0,1]){
    const m=[]
    for(let t=0;t<8;t++){
     const sensors=[t<3&&side===0,t<3&&side===1,true,false,false,false,false,true]
     signature.push(tickCircuit(bot.gates,sensors,m).slice(-2).map(Number).join(''))
    }
   }
   if(signature[7]!==signature[15])stateful++
   distinct.add(signature.join(''))
   for(const [j,opp] of opponents.entries()){
    const play=(b,reset=false)=>fight(b,opp,random({seed:184849+j*7777}),false,reset)
    const normal=play(bot)
    wins+=Number(normal.winner===0)
    shutdowns+=Number(normal.reason==='battery depleted')
    const fixed={...bot,power:1,mass:1,capacity:1,grip:1,armour:1,insulation:1}
    standard+=Number(play(fixed).winner===0)
    reset+=Number(play(fixed,true).winner===0)
   }
  }
  console.log(JSON.stringify({seed,r,wins,standard,reset,shutdowns,memory,stateful,distinct:distinct.size,transfers:s.transfers,debuts:s.tested,won:s.won}))
 }
}
