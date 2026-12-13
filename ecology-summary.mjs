// node ecology-summary.mjs experiments/ecology-*.jsonl
import {readFileSync} from 'node:fs'
for(const file of process.argv.slice(2)){
 const data=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
 const add=(items,key)=>items.reduce((s,b)=>s+b[key],0)
 const mean=(items,key)=>+(add(items,key)/items.length).toFixed(2)
 console.log(file)
 for(const round of [0,16,32,48,64]){
  const rows=data.filter(x=>x.round===round)
  const leaders=rows.flatMap(x=>x.leaders)
  const scores=Object.fromEntries(['depth','connected','immediate','channels','delayed','power','capacity'].map(k=>[k,mean(leaders,k)]))
  console.log({round,...scores,omni:add(rows,'omni'),minimum:add(rows,'minimum'),pivots:round?add(rows,'pivots'):null,
   recall:leaders.filter(b=>b.recall>0).length,context:leaders.filter(b=>b.context>0).length,types:mean(rows,'types')})
  if(round!==64)continue
  const totals=items=>Object.fromEntries(['wins','mirror','reset','helped','hurt'].map(k=>[k,add(items,k)]))
  for(const row of rows)console.log(row.seed,totals(row.leaders),row.leaders.map(b=>b.wheels))
  const observations=rows.map(x=>x.observed)
  console.log('final',totals(leaders),'reduction',leaders.filter(x=>x.gear===1.5).length,
   'charged',add(observations,'charged'),'varying inputs',Array.from({length:8},(_,i)=>observations.reduce((sum,o)=>sum+o.changes[i],0)))
 }
}
