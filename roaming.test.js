import test from 'node:test'
import assert from 'node:assert/strict'
import {planRoam} from './roaming.js'
import {makeCircuit} from './logic.js'

function pools(n) {
  return Array.from({length:n},(_,g)=>Array.from({length:8},(_,i)=>({
    id:g*8+i, gates:makeCircuit(), power:1, capacity:1
  })))
}

test('roaming preserves genomes, reproduces trajectories and pairs within each range',()=>{
  for (const n of [4,8]) {
    const robots = pools(n), copy = structuredClone(robots)
    const result = planRoam(robots,32)
    assert.deepEqual(robots,copy)
    assert.deepEqual(planRoam(robots,32),result)
    assert.equal(result.frames.length,51)
    result.frames.forEach(frame=>{
      assert.equal(frame.length,8*n)
      for (const {x,y,group} of frame) {
        assert.equal(Math.floor(x*n/2), group%(n/2))
        assert.equal(Math.floor(y*2), Math.floor(group/(n/2)))
      }
    })
    result.pairs.forEach((pairs,g)=>assert.deepEqual(pairs.flat().sort((a,b)=>a-b),robots[g].map(b=>b.id)))
    for (const {x,y,angle,id} of result.frames.at(-1)) assert.deepEqual(result.positions[id],{x,y,angle})
  }
})

test('contact begins where continuous paths first meet the encounter radius',()=>{
  const robots = pools(4)
  // Independently driven straight tracks accelerate from rest before meeting.
  robots[0] = robots[0].slice(0,2)
  for (const [i,b] of robots[0].entries()) {
    b.home = {x:(180+i*40)/1400,y:.25,angle:i*Math.PI}
    b.gates = makeCircuit().map(()=>({op:'BUF',a:8}))
  }
  const full=planRoam(robots,1447)
 const [encounter]=full.encounters[0]
 const partial=planRoam(robots,7)
 assert.ok(full.sites[0].allocation>10 && full.sites[0].allocation<=11.5)
 assert.ok(partial.sites[0].allocation<8 && partial.sites[0].allocation>=5.5)
 // Both batteries can sustain the winding limit through initial acceleration.
 assert.ok(Math.abs(partial.encounters[0][0].firstContact-encounter.firstContact)<1e-8)
 assert.ok(partial.remaining[0]<full.remaining[0])
  assert.equal(encounter.contact,true)
  assert.ok(encounter.firstContact>30 && encounter.firstContact<31)
  assert.ok(encounter.distance<1e-8)
  assert.ok(encounter.tick>encounter.firstContact)
  robots[0][1].home.y=.39
  const [miss] = planRoam(robots,7).encounters[0]
  assert.equal(miss.firstContact,null)
  assert.equal(miss.contact,false)
  assert.ok(miss.distance>=139.99)
})

import {approachPair} from './roaming.js'
test('approach charges both seats for movement and carries only their own memory',()=>{
 const [a,b]=pools(1)[0]
 b.id=a.id
 a.gates[1]={op:'DELAY',a:8,b:0}
 b.registers=65535
 const copy=structuredClone([a,b])
 const result=approachPair(a,b,38)
 assert.deepEqual(result,approachPair(a,b,38))
 assert.deepEqual(copy,[a,b])
 assert.equal(result[0].registers,2)
 assert.equal(result[1].registers,0)
 assert.ok(result.every(bot=>bot.arrival>=0&&bot.arrival<8+6*((Math.imul(38,1664525)+1013904223)>>>0)/2**32))
})
