import {test} from 'node:test'
import assert from 'node:assert/strict'
import {verifyWin,fixedPolicy,rankTrials,compareTrials,remember,selectSibling} from './league.js'
import {start,random,valid} from './evolution.js'
import {traits} from './harvest.js'
import {behavioralKey} from './diversity.js'

function outcome(winner,energy=.1){
 return {winner,stats:[0,1].map(i=>({energy:i===winner?energy:0}))}
}
test('survival takes priority over a cheap one-rival specialist and draws do not count',()=>{
 const specialist=rankTrials([outcome(0,1),outcome(0),outcome(null)],1)
 const robust=rankTrials([outcome(0,.01),outcome(1,.01),outcome(1)],20)
 assert.equal(specialist[0],1)
 assert.equal(robust[0],2)
 assert.ok(compareTrials(robust,specialist)>0)
 assert.ok(compareTrials([2,0,1,-3],[2,0,1,-4])>0)
})
test('siblings see equal chassis, seating and encounter seeds for every trial',()=>{
 const parent=start(73).pools[0][0]
 const seeds=[]
 const {tested}=selectSibling(parent,null,[0,1,3].map(fixedPolicy),random({seed:22}),(a,b,seed)=>{
  for(const k of traits)assert.equal(a[k],b[k])
  seeds.push(seed)
  return outcome(null)
 })
 assert.ok(tested>1)
 assert.equal(seeds.length,tested*6)
 for(let i=0;i<seeds.length;i++)assert.equal(seeds[i],seeds[i%6-i%2])
})
test('historical challengers are detached, distinct, bounded and validated',()=>{
 const s=start(73),hall=s.hall=[]
 for(let n=1;n<=10;n++){
  const pools=start(n).pools
  for(const bot of pools.flat())bot.wins=1
  remember(hall,pools,n)
  for(const b of pools.flat())b.gates[0].a=999
 }
 assert.equal(hall.length,16)
 assert.equal(new Set(hall.map(h=>behavioralKey(h.gates))).size,16)
 assert.ok(valid(s))
 hall[0].gates[0].a=999
 assert.ok(!valid(s))
})

test('reversing seats stops a first-slot advantage from counting as two wins',()=>{
 const parent=start(2).pools[0][0]
 const {trialWins,record}=selectSibling(parent,null,[0,1,2].map(fixedPolicy),random({seed:34}),()=>outcome(0))
 assert.equal(record,'WLWLWL')
 assert.equal(trialWins,3)
})

test('contested and sensing-dependent wins beat scavenged margins only at equal wins',()=>{
 const scavenger=rankTrials([outcome(0,.9),outcome(null)],1)
 const sensed=rankTrials([outcome(0,.01),outcome(null)],20,{decisive:1,independent:1})
 const contested=rankTrials([outcome(0,.01),outcome(null)],20,{contested:1,independent:1})
 const two=rankTrials([outcome(0),outcome(1)],20)
 assert.ok(compareTrials(sensed,scavenger)>0)
 assert.ok(compareTrials(contested,sensed)>0)
 assert.ok(compareTrials(two,contested)>0)
})
test('a win lost without charging cannot earn credit, and only the candidate is masked',()=>{
 for(const side of [0,1]){
  const win=outcome(side)
  win.stats[side].received=.1
  assert.deepEqual(verifyWin(win,side,()=>outcome(null)),{independent:0,decisive:0})
  const runs=[]
  const proof=verifyWin(win,side,options=>{
   runs.push(options)
   return options.maskRival===side?outcome(1-side):outcome(side)
  })
  assert.deepEqual(runs,[{emptyPad:true},{emptyPad:true,maskRival:side}])
  assert.deepEqual(proof,{independent:1,decisive:1})
  assert.deepEqual(verifyWin(outcome(null),side,()=>assert.fail()),{independent:0,decisive:0})
 }
})

test('a trailing sibling skips controls and seats once it cannot tie the leader',()=>{
 const parent=start(73).pools[0][0]
 const rivals=[0,1,3].map(fixedPolicy)
 let bouts=0,controls=0
 const selection=selectSibling(parent,null,rivals,random({seed:22}),(left,right,seed,options)=>{
  const side=rivals.includes(right.gates)?0:1
  if(options)controls++
  else bouts++
  const candidate=side===0?left:right
  return outcome(behavioralKey(candidate.gates)===behavioralKey(parent.gates)?side:1-side)
 })
 assert.ok(selection.tested>1)
 assert.equal(selection.record,'WWWWWW')
 assert.deepEqual(selection.selected.gates,parent.gates)
 assert.equal(bouts,6+2*(selection.tested-1))
 assert.equal(controls,6)
})

test('historical trials swap the entire approach and fresh trials start cleared',()=>{
 const parent=start(57).pools[0][0]
 parent.registers=65535
 const rivals=[0,1,3].map(fixedPolicy)
 const seats=[]
 selectSibling(parent,null,rivals,random({seed:34}),(a,b,seed)=>{
  seats.push([a,b,seed])
  return outcome(null)
 })
 const [a,b,seed]=seats[2]
 const [c,d]=seats[3]
 assert.equal(b.gates,rivals[1])
 assert.equal(c.gates,rivals[1])
 assert.equal(seats[3][2],seed)
 for(const [left,right] of [seats[0],seats[1],seats[4],seats[5]]){
  assert.equal(left.arrival,right.arrival)
  assert.equal(left.registers|right.registers,0)
 }
 for(const bot of [a,b,c,d])assert.ok(bot.arrival<bot.capacity*12)
})
