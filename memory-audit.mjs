import {readFileSync} from 'node:fs'
import {init,fight} from './sim.js'
import {start,random} from './evolution.js'
import {makeCircuit} from './logic.js'
await init()
// Only the logged output cone affects the commands. Unused slots are
// placeholders. Never insert the diagnostic copies into the population.
const panel=start(1138259,{randomWiring:1}).pools[0]
for(const revision of ['baseline','iter1','iter2','iter3','iter4','mixed']){
 const rows=readFileSync('experiments/'+revision+'-runs.jsonl','utf8').trim().split('\n').map(line=>JSON.parse(line))
 for(const row of rows.filter(r=>r.round===12)){
  const totals={revision,seed:row.seed,trials:0,intact:0,reset:0,helped:0,hurt:0}
  for(const leader of row.leaders){
   const gates=makeCircuit()
   for(const [i,g] of leader.gates)gates[i]=g
   for(const [j,rival] of panel.entries()){
    const run=reset=>fight({...rival,gates},rival,random({seed:197657+3917*j}),false,reset).winner===0
    const intact=run(false),reset=run(true)
    totals.trials++;totals.intact+=Number(intact);totals.reset+=Number(reset)
    totals.helped+=Number(intact&&!reset);totals.hurt+=Number(!intact&&reset)
   }
  }
  console.log(JSON.stringify(totals))
 }
}
