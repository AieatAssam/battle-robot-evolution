import test from 'node:test'
import assert from 'node:assert/strict'
import {probe,variant} from './cognition.js'
import {makeCircuit} from './logic.js'
test('identical inputs with opposite histories require retained direction',()=>{
 const g=makeCircuit()
 const basic=probe(g)
 assert.equal(basic.recall,0)
 g[7]={op:'SET_RESET',a:0,b:1}
 g[8]={op:'SET_RESET',a:1,b:0}
 const retained=probe(g)
 assert.equal(retained.recall,12)
 assert.equal(retained.recovery,12)
 assert.ok(retained.score>basic.score)
})
test('constant turns stay at chance and mutation leaves parents intact',()=>{
 const g=makeCircuit()
 g[14]={op:'BUF',a:8,b:0}
 g[15]={op:'NOT',a:8,b:0}
 assert.equal(probe(g).recall,6)
 const before=structuredClone(g)
 variant(g,()=>.1)
 assert.deepEqual(g,before)
})
