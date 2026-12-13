import {chassis} from './chassis.js'
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { inputs } from './logic.js';
import { fight, init } from './sim.js';

const constant = inputs.indexOf('true');
const spin = {
  capacity: 1.5, insulation: 1.5, armour: 1,
  mass: 1,
  power: 1.5,
  grip: 1,
  gates: Array.from({ length: 16 }, (_, i) => ({
    op: i === 15 ? 'NOT' : 'BUF',
    a: constant,
    b: 0,
  })),
};

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

before(() => init());

test('drive power draws from the battery throughout a bout', () => {
  const weaker = { ...spin, power: 0.5 };
  const { frames, stats } = fight(spin, weaker, seeded(123), true);

  for (const [index, stat] of stats.entries()) {
    let previous = 1;
    for (const frame of frames) {
      const { energy } = frame[index];
      assert.ok(energy >= 0 && energy <= previous);
      previous = energy;
    }
    assert.ok(stat.used > 0);
    assert.ok(Math.abs(stat.energy + stat.used / (spin.capacity * 12) - 1) < 1e-9);
  }
  assert.ok(stats[0].used > stats[1].used);
  assert.ok(stats[0].energy < stats[1].energy);
});

test('a depleted battery raises the low-energy sensor and weakens drive', () => {
  const smallBattery = { ...spin, capacity: 0.5 };
  const { frames } = fight(smallBattery, spin, seeded(123), true);
  const low = inputs.indexOf('low');
  assert.equal(frames[0][0].signals[low], false);
  assert.equal(frames.at(-1)[0].signals[low], true);
  assert.equal(frames.at(-1)[1].signals[low], false);

  const angularStep = (robot, frame) => {
    const delta = frames[frame][robot].angle - frames[frame - 1][robot].angle;
    return Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
  };
  assert.ok(angularStep(0, 15) > 0.01);
  assert.ok(angularStep(0, frames.length - 2) < angularStep(1, frames.length - 2) / 2);
});

test('the same seed reproduces the bout and its recorded frames', () => {
  const other = { ...spin, power: 0.7, capacity: 0.55 };
  const result = fight(spin, other, seeded(123), true);
  assert.deepEqual(result, fight(spin, other, seeded(123), true));
  assert.notDeepEqual(result.frames[0], fight(spin, other, seeded(124), true).frames[0]);
});

test('opposed wheel commands turn about the axle without propelling the chassis', () => {
  const { frames } = fight(spin, spin, () => 0.5, true);
  const first = frames[0][0];
  const later = frames[5][0];
  assert.ok(Math.hypot(later.x - first.x, later.y - first.y) < 0.0001);
  assert.ok(Math.abs(later.angle - first.angle) > 0.1);
});

test('wheel grip limits acceleration and Rapier contact drives wear', () => {
  const drive = { ...spin, mass:.5, gates: spin.gates.map((gate) => ({ ...gate, op: 'BUF' })) };
  const contact = inputs.indexOf('contact');
  const fullGrip = fight(drive, drive, () => 0.5, true);
  const lowGrip = fight({ ...drive, grip: 0.5 }, drive, () => 0.5, true);
  const displacement = (frames) => Math.abs(frames[5][0].x - frames[0][0].x);
  assert.ok(displacement(lowGrip.frames) < displacement(fullGrip.frames));
  assert.equal(fullGrip.frames[5][0].signals[contact], false);
  assert.ok(fullGrip.frames.some((frame) => frame.every((robot) => robot.signals[contact])));
  assert.ok(fullGrip.stats.every(({ damage }) => damage > 0));
  assert.ok(fight(spin, spin, () => 0.5).stats.every(({ damage }) => damage === 0));
});

test('a visible rival stays detectable during prolonged face-to-face contact', () => {
  const drive = { ...spin, gates: spin.gates.map((gate) => ({ ...gate, op: 'BUF' })) };
  const { frames } = fight(drive, drive, () => 0.5, true);
  const sensors = (step) => frames[step / 2][0].signals.slice(0, 3);
  assert.deepEqual(sensors(16), [true, true, true]);
  assert.deepEqual(sensors(18), [true, true, true]);
  assert.deepEqual(sensors(22), [true, true, true]);
  assert.deepEqual(sensors(24), [true, true, true]);
});

test('amnesia clears the first controller state each tick', () => {
  const delayed = {
    ...spin,
    gates: spin.gates.map((gate, i) => i === 14 ? { ...gate, op: 'DELAY' } : gate),
  };
  const normal = fight(delayed, delayed, () => 0.5, true);
  const amnesia = fight(delayed, delayed, () => 0.5, true, true);
  assert.equal(normal.frames[1][0].signals.at(-2), true);
  assert.equal(amnesia.frames[1][0].signals.at(-2), false);
  assert.equal(amnesia.frames[1][1].signals.at(-2), true);
});

test('solid walls constrain the full body and sustained pressure cannot grind away hull',()=>{
 const outward={...spin,power:1, gates:spin.gates.map(g=>({...g,op:'NOT'}))}
 const bout=fight(outward,outward,()=>.5,true)
 assert.equal(bout.winner,null)
 assert.equal(bout.reason,'double shutdown')
 assert.ok(bout.elapsed>360)
 for(const p of bout.frames.flat())for(const [f,l] of chassis(outward).points){
  const x=p.x+f*Math.cos(p.angle)-l*Math.sin(p.angle)
  const y=p.y+f*Math.sin(p.angle)+l*Math.cos(p.angle)
  assert.ok(Math.hypot(x,y)<=5.000001)
 }
 const atWall=bout.frames.map(pair=>pair[0]).filter(p=>Math.hypot(p.x,p.y)>4.44)
 assert.ok(atWall.length>30)
 assert.ok(atWall[0].integrity<1)
 assert.equal(atWall.at(-1).integrity,atWall[0].integrity)
 assert.equal(bout.stats[0].energy,0)
})
test('a winner must still be functional when the rival loses power',()=>{
 const bout=fight(spin,{...spin,capacity:.5},seeded(7))
 assert.equal(bout.reason,'battery depleted')
 assert.equal(bout.winner,0)
 assert.equal(bout.stats[1].energy,0)
 assert.ok(bout.stats[0].energy>0)
})
test('sustained pushing does not accumulate contact damage',()=>{
 const drive={...spin,gates:spin.gates.map(g=>({...g,op:'BUF'}))}
 const bout=fight(drive,drive,()=>.5,true)
 const impacts=new Set(bout.frames.map(f=>f[0].integrity))
 assert.equal(impacts.size,2)
})

test('longer chassis meet earlier when driven head-on from identical starts',()=>{
 const firstContact=length=>{
  const bot={...spin,length,gates:spin.gates.map(g=>({...g,op:'BUF'}))}
  return fight(bot,bot,()=>.5,true).frames.findIndex(([p])=>p.signals[inputs.indexOf('contact')])
 }
 const short=firstContact(.5),long=firstContact(1.5)
 assert.ok(long>0&&short>long)
})

test('empty-pad controls preserve physical contact and remove cues from one side only',()=>{
 const drive={...spin,gates:spin.gates.map(g=>({...g,op:'BUF'}))}
 const bout=fight(drive,drive,()=>.5,true,false,{emptyPad:true,maskRival:1})
 assert.ok(bout.stats.every(s=>s.received===0&&s.challenged))
 assert.ok(bout.frames.some(([a])=>a.signals[6]))
 assert.ok(bout.frames.every(([,b])=>[0,1,2,6,7].every(i=>!b.signals[i])))
 assert.ok(bout.stats.every(s=>s.damage>0))
})

test('installed pad pickups consume power and expose signals with rival inputs masked',()=>{
 const drive={...spin,gates:spin.gates.map(g=>({...g,op:'BUF'}))}
 const run=beacon=>fight({...drive,beacon},drive,()=>.5,true,false,{maskRival:0})
 const standard=run(.5),optical=run(1),magnetic=run(1.5)
 const first=b=>b.frames[0][0]
 assert.ok(first(optical).energy<first(magnetic).energy&&first(magnetic).energy<first(standard).energy)
 assert.deepEqual(first(optical).signals.slice(0,5),[false,false,false,true,true])
})

test('encounters consume only carried charge and accept slot-addressed register state',()=>{
 const bot={...spin,arrival:2,registers:1<<14,gates:spin.gates.map((g,i)=>i===14?{op:'DELAY',a:8,b:0}:g)}
 const r=fight(bot,spin,()=>.5,true)
 assert.equal(r.frames[0][0].signals[23],true)
 assert.ok(r.frames[0][0].energy<=2/18)
 assert.ok(Math.abs(r.stats[0].used-r.stats[0].received-2)<1e-7)
 const empty=fight({...bot,arrival:0},spin,()=>.5,true)
 assert.equal(empty.winner,1)
 assert.equal(empty.elapsed,0)
 assert.equal(empty.stats[1].used,0)
 assert.equal(fight({...bot,arrival:0},{...spin,arrival:0},()=>.5).winner,null)
})
