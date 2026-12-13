import {readFileSync} from 'node:fs'
const sum=(rows,key)=>rows.reduce((s,r)=>s+r[key],0)
function scores(rows){
 return Object.fromEntries(['wins','reset','dark','helped','hurt',...('mirror' in rows[0]?['mirror']:[])].map(k=>[k,sum(rows,k)]))
}
for(const file of process.argv.slice(2)){
 console.log(file)
 const rows=readFileSync(file,'utf8').trim().split('\n').map(x=>JSON.parse(x))
 if('clock' in rows[0]){
  console.log(Object.fromEntries(['n','wins','reset','clock','clockHelp','clockHurt','dark','mirror'].map(k=>[k,sum(rows,k)])))
  for(const seed of new Set(rows.map(r=>r.seed))){
   const group=rows.filter(r=>r.seed===seed)
   console.log(seed,sum(group,'wins')-sum(group,'clock'))
  }
  continue
 }
 for(const round of [64,80,96,112,128]){
  const group=rows.filter(r=>r.round===round)
  if(!group.length)continue
  const leaders=group.flatMap(r=>r.leaders),power=group.flatMap(r=>r.power),travel=group.flatMap(r=>r.travel)
  const mean=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2)
  console.log(round,JSON.stringify({gear:[0,1,2].map(i=>group.reduce((n,r)=>n+r.gears[i],0)),
   low:power.filter(v=>v<=.55).length,high:power.filter(v=>v>=1.45).length,
   avgPower:mean(power),distance:mean(travel),underHalf:travel.filter(v=>v<.5).length,
   pivots:sum(group,'pivots'),channels:mean(leaders.map(l=>l.channels)),
   recall:leaders.filter(l=>l.recall>0).length,interaction:leaders.filter(l=>l.context>0).length}))
  if(round===128){
   for(const r of group)console.log(r.seed,JSON.stringify(scores(r.leaders)))
   console.log('panel',scores(leaders),'actual',scores(group.map(r=>r.actual)))
  }
 }
}
