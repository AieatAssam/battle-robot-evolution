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
