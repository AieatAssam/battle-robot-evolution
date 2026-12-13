import test from 'node:test'
import assert from 'node:assert/strict'
import {regulate,LIMIT} from './regulator.js'
import {driveModel} from './drive.js'
import {observe} from './sampling.js'

test('current control reduces stall draw while the winding supplies the same torque',()=>{
 const weak=regulate(6,.15,.75,5,1,[0,0])
 const strong=regulate(6,.15,.75,2.5,1,[0,0])
 for(const drive of [weak,strong]){
  assert.ok(drive.amps.every(x=>Math.abs(x-LIMIT)<1e-10))
  assert.ok(Math.abs(drive.bus+drive.current*.15-6)<1e-10)
 }
 assert.ok(strong.current<weak.current)
})
test('motor, rotor, gear and cell energy balance under mixed wheel loads',()=>{
 for(const power of [.5,.75,1,1.5])for(const gear of [.5,1,1.5])
 for(const soc of [0,.02,.09,.2,.6,1])for(const capacity of [.5,1.5])
 for(const speeds of [[0,0],[1,3],[7,-4],[-2,.8],[-5,-8],[3,2]]){
  const d=driveModel({power,gear,capacity,field:1},soc,speeds,[1,1],25)
  const work=d.forces.reduce((sum,f,i)=>sum+f*speeds[i],0)
  assert.ok(d.rotorLoss>=0&&d.gearLoss>=0&&d.bus>0)
  assert.ok(Math.abs(d.watts-d.auxiliary-d.internalLoss-d.copper-d.gearLoss-d.rotorLoss-work)<1e-8)
 }
})
test('optical windows repeat, preserve tactile and energy inputs and leave magnetic pickups active',()=>{
 for(const phase of [0,6,12]){
  const initial=()=>Array(9).fill(true)
  for(const mode of [null,'magnetic','optical']){
   const samples=Array.from({length:13},(_,i)=>observe(initial(),i,phase,mode))
   assert.equal(samples.filter(s=>s[0]).length,5)
   for(const s of samples){
    assert.equal(s[0],s[1])
    assert.equal(s[2],mode!=='optical'||s[0])
    assert.equal(s[3],mode==='magnetic'||s[0])
    assert.ok(s.slice(5).every(Boolean))
   }
  }
 }
})

import {mutateScalar} from './evolution.js'
test('bounded variation keeps both tails mobile and never leaves the trait range',()=>{
 for(let i=0;i<=100;i++)for(let j=0;j<=100;j++){
  const start=.5+i/100
  const result=mutateScalar(start,j/100)
  assert.ok(result>=.5&&result<=1.5)
  assert.ok(Math.abs(result-start)<=.1700001)
  if((i===0||i===100)&&j!==50)assert.notEqual(result,start)
 }
})

import {transferEnergy,FIELD_RATE,PAD_RESERVE,PAD_EFFICIENCY} from './energy.js'
test('higher peak transfer cannot multiply the encounter reserve',()=>{
 const group=[1,2].map(()=>({x:0,y:0,battery:1,capacity:10,wear:0}))
 const first=transferEnergy(PAD_RESERVE,.1,group,FIELD_RATE)
 assert.equal(first.reserve,PAD_RESERVE-.1*FIELD_RATE)
 const last=transferEnergy(first.reserve,10,group,FIELD_RATE)
 assert.equal(last.reserve,0)
 assert.ok(Math.abs([...first.received,...last.received].reduce((a,b)=>a+b)-PAD_RESERVE*PAD_EFFICIENCY)<1e-10)
})

import {start,planRound,valid} from './evolution.js'
test('optical timing persists through saves and reaches each island, with identical founders',()=>{
 const steady=start(555,{randomWiring:1})
 const flashed=start(555,{randomWiring:1,pulsed:1})
 assert.deepEqual(steady.pools,flashed.pools)
 for(const state of [steady,flashed]){
  const saved=JSON.parse(JSON.stringify(state))
  assert.ok(valid(saved))
  assert.ok(planRound(saved).jobs.every(j=>j.p.every(b=>b.field===(saved.pulsed?1:2))))
 }
 flashed.pulsed='true'
 assert.ok(!valid(flashed))
})
