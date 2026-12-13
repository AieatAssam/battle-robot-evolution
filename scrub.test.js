import test from 'node:test'
import assert from 'node:assert/strict'
import {scrubImpulse} from './scrub.js'
import {part} from './components.js'
import {chassis} from './chassis.js'
test('yaw friction cannot drive or reverse a turn, and depends on contact footprint',()=>{
 const impulse=(spin,wheels)=>scrubImpulse({wheels},chassis(),part('wheels',wheels),1,.1,spin,1/30)
 for(const w of [.5,1,1.5])for(const v of [-5,-.1,0,.1,5]){
  const j=impulse(v,w)
  assert.ok(j*v<=0)
  assert.ok((v+j/.1)*v>=-1e-12)
 }
 assert.ok(Math.abs(impulse(2,1))>Math.abs(impulse(2,.5)))
})
