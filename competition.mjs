import {init,fight} from './sim.js'
import {start,advance,random} from './evolution.js'
import {verifyWin} from './league.js'
await init()
for(const seed of [29,91,337]){
 const s=start(seed,{randomWiring:1})
 const panel=start(seed+10000,{randomWiring:1}).pools.flat()
 for(let round=0;round<=6;round++){
  if(round)advance(s)
  if(round%3)continue
  const totals={seed,round,trials:64,wins:0,contested:0,decisive:0,independent:0}
  for(const [i,bot] of s.pools.flat().entries()){
   const other={...panel[i],gates:bot.gates}
   for(const side of [0,1]){
    const pair=side?[panel[i],other]:[other,panel[i]]
    const run=options=>fight(...pair,random({seed:100000+i}),false,false,options)
    const result=run()
    const proof=verifyWin(result,side,run)
    totals.wins+=Number(result.winner===side)
    totals.independent+=proof.independent
    totals.decisive+=proof.decisive
    totals.contested+=Number(proof.independent&&result.stats[side].challenged)
   }
  }
  console.log(JSON.stringify(totals))
 }
}
