import test from 'node:test'
import assert from 'node:assert/strict'
import {driveModel,motorTemp,directionSensors} from './drive.js'

const g={capacity:1,power:1}
test('shared supply accounts for mechanical work, winding and battery losses',()=>{
 for(const soc of [0,.05,.5,1])for(const speeds of [[0,0],[2,-1],[-3,3],[6,6],[5,1]]){
  const m=driveModel(g,soc,speeds,[1,1],45)
  const work=m.forces.reduce((sum,f,i)=>sum+f*speeds[i],0)
  assert.ok(m.bus>0&&m.bus<=5.1+.9*soc)
  assert.ok(Math.abs(m.watts-m.internalLoss-m.auxiliary-m.copper-work)<1e-10)
 }
})
test('stall increases current and voltage sag, overspeed coasts',()=>{
 const at=v=>driveModel(g,1,[v,v],[1,1],20)
 assert.ok(at(0).forces[0]>at(2).forces[0])
 assert.ok(at(0).current>at(2).current)
 assert.ok(at(0).bus<at(2).bus)
 assert.equal(at(5).copper,0)
 assert.ok(motorTemp(20,at(0).copper,1)>20)
 assert.ok(motorTemp(40,0,1,1.5)<40)
 assert.ok(motorTemp(40,0,1,.5)<motorTemp(40,0,1,1.5))
})
test('direction sensors overlap ahead and have bounded range',()=>{
 assert.deepEqual(directionSensors(1,0,3),[true,true])
 assert.deepEqual(directionSensors(1,-1,3),[false,true])
 assert.deepEqual(directionSensors(-1,0,3),[false,false])
 assert.deepEqual(directionSensors(1,0,7),[false,false])
})
