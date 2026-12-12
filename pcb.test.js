import test from 'node:test'
import assert from 'node:assert/strict'
import {design} from './pcb.js'
import {makeCircuit} from './logic.js'
import {board} from './hardware.js'

test('RC networks and non-inverting Schmitt pairs cover all ten manual inputs',()=>{
 const {parts}=board(makeCircuit())
 const paths=new Map()
 for(const p of parts.filter(p=>p.value==='SN74HC14N')){
  for(const [i,o] of [[1,2],[3,4],[5,6],[9,8],[11,10],[13,12]]){
   assert.ok(p.pins[i-1])
   paths.set(p.pins[i-1],p.pins[o-1])
  }
 }
 const ports=parts.find(p=>p.ref==='J1').pins.slice(2)
 assert.equal(ports.length,10)
 for(const raw of ports){
  const n=raw.slice(4),rc='RC_'+n
  assert.ok(parts.some(p=>p.value==='47k'&&p.pins[0]===raw&&p.pins[1]===rc))
  assert.ok(parts.some(p=>p.value==='10k'&&p.pins[0]===raw&&p.pins[1]===(n==='RESET_N'?'VCC':'GND')))
  assert.ok(parts.some(p=>p.pins[0]===rc&&p.pins[1]==='GND'&&p.value===(n==='RESET_N'?'1uF':'220nF')))
  assert.equal(paths.get(paths.get(rc)),n)
 }
})
test('founder and memory bench layouts route with local bypassing and two power planes',()=>{
 for(const op of ['OR','SET_RESET','XOR','PULSE']){
  const gates=makeCircuit()
  gates[7].op=gates[8].op=op
  const {layout,routing,text}=design(gates)
  assert.deepEqual(routing.unrouted,[])
  assert.equal(text.match(/\(zone \(net /g).length,2)
  assert.equal(layout.components.filter(c=>c.value==='100nF').length,layout.components.filter(c=>c.ref.startsWith('U')).length)
  for(const c of layout.components){
   const v=c.pads[13]
   if(v)assert.ok(layout.components.some(p=>p.value==='100nF'&&Math.hypot(p.pads[0].x-v.x,p.pads[0].y-v.y)<5.2))
   for(const p of c.pads)assert.ok(Math.min(p.x,p.y,layout.width-p.x,layout.height-p.y)>2)
  }
 }
})

import {preflight} from './preflight.js'
test('in-browser checks block missing decoupling, changed filters and incorrect indicators',()=>{
 const gates=makeCircuit()
 const {layout,routing}=design(gates)
 const run=()=>preflight(gates,layout,routing).map(c=>c.ok)
 assert.deepEqual(run(),[true,true,true])
 const cap=layout.components.find(p=>p.value==='100nF')
 cap.value='missing'
 assert.deepEqual(run(),[true,false,true])
 const rc=layout.components.find(p=>p.value==='220nF')
 rc.value='missing'
 assert.equal(run()[0],false)
 rc.value='220nF'
 layout.components.find(p=>p.ref==='D1').pins.reverse()
 assert.equal(run()[0],false)
})

import {start} from './evolution.js'
test('random founder boards retry congested nets and still pass all checks',()=>{
 const bots=start(29,{randomWiring:1}).pools.flat()
 for(const id of [11,24,26,31]){
  const gates=bots[id-1].gates
  const {layout,routing}=design(gates)
  assert.deepEqual(preflight(gates,layout,routing).map(c=>c.ok),[true,true,true])
 }
})
