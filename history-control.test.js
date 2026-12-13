import {test} from 'node:test'
import assert from 'node:assert/strict'
import {reflectWrites} from './history-control.js'
import {compile} from './lower.js'
import {makeCircuit} from './logic.js'

test('bearing intervention preserves immediate input and autonomous clock phase',()=>{
 const gates=makeCircuit()
 gates[0]={op:'TOGGLE',a:8,b:0}
 gates[14]={op:'BUF',a:0,b:0}
 gates[15]={op:'DELAY',a:0,b:0}
 const plain=compile(gates),mirror=reflectWrites(compile(gates))
 const a=[],b=[]
 for(let i=0;i<8;i++){
  const cue=[i===0,false]
  const x=plain(cue,a),y=mirror(cue,b)
  assert.equal(x[23],y[23])
  assert.equal(x[9],y[9])
  assert.equal(x[24]!==y[24],i===1)
  assert.deepEqual(cue,[i===0,false])
 }
})

import {darkWrites} from './history-control.js'
test('dark writes affect delayed optical cues only and preserve immediate decisions',()=>{
 const gates=makeCircuit()
 gates[0]={op:'DELAY',a:4,b:0}
 gates[1]={op:'TOGGLE',a:8,b:0}
 gates[14]={op:'BUF',a:0,b:0}
 gates[15]={op:'DELAY',a:6,b:0}
 for(const mode of [null,'optical','magnetic']){
  const run=darkWrites(compile(gates),mode),mem=[]
  const cue=Array(9).fill(true)
  assert.equal(run(cue,mem)[23],true)
  const after=run([],mem)
  assert.equal(after[9],mode==='magnetic')
  assert.equal(after[10],true)
  assert.equal(after[24],true)
  assert.ok(cue.every(Boolean))
 }
})

import {clockWrites} from './history-control.js'
test('blocking all sensor writes preserves independent phase and real present inputs',()=>{
 const gates=makeCircuit()
 gates[0]={op:'TOGGLE',a:8,b:0}
 gates[14]={op:'BUF',a:6,b:0}
 gates[15]={op:'DELAY',a:6,b:0}
 const run=clockWrites(compile(gates)),mem=[]
 for(let t=0;t<12;t++){
  const output=run(Array(9).fill(true),mem)
  assert.equal(output[9],Boolean(t%2))
  assert.equal(output[23],true)
  assert.equal(output[24],false)
 }
})
