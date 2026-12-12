import {test} from 'node:test'
import assert from 'node:assert/strict'
import {conditioner,part,defaults} from './components.js'
import {driveModel} from './drive.js'
import {board} from './hardware.js'
import {analyzeBench} from './bench-analysis.js'
import {checkPins} from './preflight.js'
import {start,upgrade,valid} from './evolution.js'
import {makeCircuit} from './logic.js'
import {apply,extract} from './harvest.js'

test('input filtering follows the board RC times and retains hysteresis per channel',()=>{
 for(const gene of [.5,1,1.5]){
  const pcb=board(makeCircuit(),gene)
  const times=analyzeBench(pcb).filters.IN0
  const sample=conditioner(gene,.001)
  const tick=bit=>sample([bit,false,false,false,false,false,false,false,true])
  let t=1
  while(t<200&&!tick(true)[0])t++
  assert.ok(Math.abs(times.chargeMs-t)<1)
  for(let i=0;i<1000;i++)tick(true)
  assert.equal(tick(true)[1],false)
  t=1
  while(t<200&&tick(false)[0])t++
  assert.ok(Math.abs(times.dischargeMs-t)<1)
  checkPins(makeCircuit(),pcb.parts,gene)
  assert.throws(()=>checkPins(makeCircuit(),pcb.parts,gene===1?.5:1),/conditioning/)
 }
})
test('single tick pulses are suppressed by slow sensor filters',()=>{
 const pulse=gene=>conditioner(gene,1/30)(Array(8).fill(true))[0]
 assert.equal(pulse(.5),true)
 assert.equal(pulse(1),false)
 assert.equal(pulse(1.5),false)
})
test('drivetrain losses balance in both rotation directions',()=>{
 for(const gear of [.5,1,1.5])for(const speed of [-3,0,1,4]){
  const d=driveModel({gear,power:1,capacity:1},.7,[speed,speed],[1,1],25)
  const output=speed*(d.forces[0]+d.forces[1])
  assert.ok(d.gearLoss>=0)
  assert.ok(Math.abs(d.watts-d.internalLoss-d.auxiliary-d.copper-d.gearLoss-output)<1e-9)
 }
 const force=(gear,speed)=>driveModel({gear,power:1,capacity:1},1,[speed,speed],[1,1],20).forces[0]
 assert.ok(force(1.5,0)>force(.5,0))
 assert.ok(force(1.5,3.5)<force(.5,3.5))
})
test('component sockets seed, migrate and transfer only valid choices',()=>{
 const s=start(8,{wheels:.5,gear:1.5,filter:1})
 assert.ok(valid(s))
 const [a,b]=s.pools.flat()
 for(const k of Object.keys(defaults)){
  const value=extract(a,k)
  delete b[k]
  upgrade(s)
  assert.equal(b[k],defaults[k])
  apply(b,{part:k,value})
  assert.equal(part(k,b[k]),part(k,a[k]))
 }
 b.filter=.9
 assert.equal(valid(s),false)
})
