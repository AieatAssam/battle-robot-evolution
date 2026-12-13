import {observe} from './sampling.js'
import {reflectWrites,darkWrites,clockWrites} from './history-control.js'
import {groundDrag,groundYaw,runningContact} from './terrain.js'
import {scrubImpulse} from './scrub.js'
import {conditioner} from './components.js'
import {beaconMode,padSensors} from './senses.js'
import {chassis,radialLimit} from './chassis.js'
import {JOULES,driveModel,motorTemp,directionSensors} from './drive.js'
import {totalMass,impactLoss} from './damage.js'
import {cone} from './harvest.js';
import R from '@dimforge/rapier2d-compat';
import {compile} from './lower.js'
import { inputs,usesMemory } from './logic.js';
import { PAD_RADIUS, PAD_RESERVE, FIELD_RATE, transferEnergy } from './energy.js';

const ARENA_RADIUS = 5;
const GRAVITY = 9.81;
const STEP = 1 / 30;


let initialization;
export function init() {
  initialization ??= R.init();
  return initialization;
}

// Analytic circular constraint on the full chassis, after Rapier resolves
// body contact. Remove outward momentum only, with a small radial rebound.
function contain(robot){
 const {body}=robot
 const p=body.translation(),r=Math.hypot(p.x,p.y)
 if(r+robot.shape.radius<=ARENA_RADIUS)return
 const limit=radialLimit(robot.shape,body.rotation()-Math.atan2(p.y,p.x),ARENA_RADIUS)
 if(r<=limit)return
 const x=p.x/r,y=p.y/r,v=body.linvel()
 const outward=Math.max(0,v.x*x+v.y*y)
 body.setTranslation({x:x*(limit-1e-6),y:y*(limit-1e-6)},true)
 if(outward){
   robot.wear+=impactLoss(outward,robot.mass,Infinity,robot.genome.armour)
   body.setLinvel({x:v.x-1.08*outward*x,y:v.y-1.08*outward*y},true)
 }
}

function createRobot(world, genome, x, y, angle) {
  const shape=chassis(genome)
  const mass=totalMass(genome,shape)
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(x, y)
      .setRotation(angle)
      .setLinearDamping(groundDrag(genome,genome.surface))
      .setAngularDamping(2.5)
      .setCcdEnabled(true),
  );
  const collider = world.createCollider(
    R.ColliderDesc.convexHull(new Float32Array(shape.points.flat()))
      .setMass(mass)
      .setFriction(0.7)
      .setRestitution(0.08),
    body,
  );
  body.setAngularDamping(2.5+groundYaw(genome,shape.halfTrack,mass,body.principalInertia()))
  return {
    genome, body, collider, mass, shape, gear:runningContact(genome,genome.surface),filter:conditioner(genome.filter,STEP), beacon:beaconMode(genome), temperature:20, voltage:6, current:0, evaluate:compile(genome.gates), battery: Math.min(genome.capacity*12,genome.arrival??Infinity), used: 0,
    live: [...cone(genome.gates,14,cone(genome.gates,15))], memory:genome.gates.flatMap((g,i)=>usesMemory(g.op)?[Boolean(genome.registers & 1<<i)]:[]), signals: [], wear: 0, switches: 0, control: 0,
    received: 0, charging: false,
  };
}

function energy(robot) {
  return robot.battery / (robot.genome.capacity * 12);
}

function update(robot, dx, dy, distance, step, contact, reserve) {
  const { body, genome, memory } = robot;
  const { x, y } = body.translation();
  const angle = body.rotation();
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ahead = cos * dx + sin * dy;
  const side = cos * dy - sin * dx;
  const direction=robot.maskRival?[false,false]:directionSensors(ahead,side,distance)
  const edge = (offset) =>
    Math.hypot(x + (robot.shape.halfLength+.38) * cos - offset * sin, y + (robot.shape.halfLength+.38) * sin + offset * cos) >
    ARENA_RADIUS - 0.12;

  const pad=robot.beacon&&padSensors(robot.beacon,-x*cos-y*sin,x*sin-y*cos,reserve/PAD_RESERVE)
  const previous = robot.signals;
  const raw = [
    ...direction,
    pad?.near ?? (!robot.maskRival && distance < 4.25), pad?.left ?? edge(robot.shape.halfWidth+.06), pad?.right ?? edge(-robot.shape.halfWidth-.06), energy(robot) < 0.25,
    !robot.maskRival && contact, robot.charging, true,
  ]
  if(genome.field===1)observe(raw,step,robot.phase,robot.beacon)
  robot.raw=raw
  const signals=robot.evaluate(robot.filter(raw.slice()),memory);
  if (step > 0) {
    for (const slot of robot.live) {
      const i = inputs.length + slot;
      robot.switches += Number(signals[i] !== previous[i]);
    }
  }
  robot.signals = signals;

  // Lost motor efficiency reduces delivered torque, not commanded current.
  const efficiency = 1-Math.min(1,robot.wear)*.65
  const velocity = body.linvel();
  const advance = velocity.x * cos + velocity.y * sin;
  const slide = velocity.y * cos - velocity.x * sin;
  const spin = body.angvel();
  body.applyTorqueImpulse(scrubImpulse(genome,robot.shape,robot.gear,robot.mass,body.principalInertia(),spin,STEP),true)
  const offsets=[robot.shape.halfTrack,-robot.shape.halfTrack]
  const supply=driveModel(genome,energy(robot),offsets.map(o=>advance-o*spin),
    signals.slice(-2).map(x=>x?1:-1),robot.temperature)
  robot.voltage=supply.bus
  robot.current=supply.current
  const gripImpulse = genome.grip * robot.gear.traction * robot.mass * GRAVITY * STEP / 2;
  const lateral = -slide * robot.mass * 0.25 * robot.gear.lateral;
  const wheels = offsets.map((offset,wheel)=>{
    const forward=supply.forces[wheel]*STEP*efficiency
    const traction=Math.min(1,gripImpulse/(Math.hypot(forward,lateral)||1))
    return {offset,forward,traction}
  })
  const requested=STEP*(supply.watts+(pad?.watts??0))/JOULES
  const burned = Math.min(robot.battery, requested);
  robot.battery -= burned;
  robot.used += burned;
  robot.temperature=motorTemp(robot.temperature,supply.copper,STEP*burned/requested,genome.insulation)

  for (const { offset, forward, traction } of wheels) {
    const drive = forward * (burned / requested);
    body.applyImpulseAtPoint({
      x: (cos * drive - sin * lateral) * traction,
      y: (sin * drive + cos * lateral) * traction,
    }, { x: x - offset * sin, y: y + offset * cos }, true);
  }
  robot.control += Math.max(0, 1 - Math.hypot(x, y) / ARENA_RADIUS);
}

function charge(robots, reserve) {
  const transfer = transferEnergy(reserve, STEP, robots.map((robot) => ({
    ...robot.body.translation(),
    battery: robot.battery,
    capacity: robot.genome.capacity * 12,
    wear: robot.wear,
  })),robots[0].genome.field?FIELD_RATE:undefined);
  robots.forEach((robot, i) => {
    const received = transfer.received[i];
    robot.battery += received;
    robot.received += received;
    robot.charging = received > 0;
  });
  return transfer.reserve;
}

function snapshot(robots, reserve) {
  return robots.map((robot) => ({
    ...robot.body.translation(),
    angle: robot.body.rotation(),
    energy: energy(robot), integrity:Math.max(0,1-robot.wear), voltage:robot.voltage, current:robot.current, temperature:robot.temperature,
    reserve: reserve / PAD_RESERVE, charging: robot.charging,
    raw:robot.raw.slice(0,8), signals: robot.signals.slice(), received:robot.received,
  }));
}

function touching(world,a,b){
 let active=false
 world.contactPair(a,b,m=>{
  for(let i=0;i<m.numContacts();i++)
   if(m.contactImpulse(i)>0||m.contactDist(i)<=0)active=true
 })
 return active
}

export function fight(a, b, rng, record = false, amnesia = false, {emptyPad=false,maskRival,mirrorHistory,resetHistory,darkHistory,clockHistory}={}) {
  const world = new R.World({ x: 0, y: 0 });
  world.timestep = STEP;
  try {

    const heading = rng() * 2 * Math.PI;
    const radius=1.65+.70*rng()
    const x = Math.cos(heading)*radius
    const y = Math.sin(heading)*radius
    // Legacy replays retain their original narrow, head-on starts.
    const spread=a.surface == null ? .8 : .8+1.6*Math.abs(Math.sin(heading*3))
    const offset = () => (rng() - 0.5) * spread;
    const robots = [
      createRobot(world, a, -x, -y, heading + offset()),
      createRobot(world, b, x, y, heading + Math.PI + offset()),
    ];
    robots.forEach((r,i)=>r.phase=(Math.floor(heading*131)+i*7)%13)
    if(clockHistory===0||clockHistory===1){
      const target=robots[clockHistory]
      target.evaluate=clockWrites(target.evaluate)
    }
    if(darkHistory===0||darkHistory===1){
      const target=robots[darkHistory]
      target.evaluate=darkWrites(target.evaluate,target.beacon)
    }
    if(mirrorHistory===0||mirrorHistory===1)robots[mirrorHistory].evaluate=reflectWrites(robots[mirrorHistory].evaluate)
    if(maskRival===0||maskRival===1)robots[maskRival].maskRival=true
    const frames = [];
    let winner=null;
    let reason;
    let elapsed = 0;
    let contact = false;
    const entered=[false,false]
    let reserve = emptyPad ? 0 : PAD_RESERVE;
    // Positive idle draw and a finite reserve guarantee termination.
    for (let step = 0; ; step++) {
      const [first, second] = robots;
      const p = first.body.translation();
      const q = second.body.translation();
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const distance = Math.hypot(dx, dy);
      // First arrival only. Circling in and out cannot farm challenges.
      const inside=[p.x*p.x+p.y*p.y<=PAD_RADIUS**2,q.x*q.x+q.y*q.y<=PAD_RADIUS**2]
      for(let j=0;j<2;j++)if(!entered[j]&&inside[j]){
        entered[j]=true
        robots[j].challenged=inside[1-j]
      }
      if(step===0&&robots.some(r=>r.battery<=0)){
        winner=first.battery===second.battery?null:Number(first.battery===0)
        reason=winner===null?'double shutdown':'battery depleted during roaming'
        for(const r of robots){r.signals=Array(25).fill(false);r.raw=Array(8).fill(false)}
        break
      }
      if (amnesia || resetHistory===0) first.memory.length = 0;
      if (resetHistory===1) second.memory.length = 0;
      update(first, dx, dy, distance, step, contact, reserve);
      update(second, -dx, -dy, distance, step, contact, reserve);
      if (reserve > 0 || first.charging || second.charging) reserve = charge(robots, reserve);
      if (record && step % 2 === 0) frames.push(snapshot(robots, reserve));

      const v=first.body.linvel(),u=second.body.linvel()
      const closing=((v.x-u.x)*dx+(v.y-u.y)*dy)/Math.max(1e-6,distance)
      world.step()
      const wasTouching=contact
      contact=touching(world,first.collider,second.collider)
      for(let j=0;j<2;j++){
        const robot=robots[j],other=robots[1-j]
        if(contact&&!wasTouching)
          robot.wear+=impactLoss(closing,robot.mass,other.mass,robot.genome.armour)
        contain(robot)
      }
      elapsed++
      const disabled=robots.map(r=>r.wear>=1||r.battery<=0)
      if(disabled[0]||disabled[1]){
        if(disabled[0]!==disabled[1]){
          winner=Number(disabled[0])
          reason=robots[1-winner].wear>=1?'structural failure':'battery depleted'
        }else reason='double shutdown'
        break
      }
    }
    if (record) frames.push(snapshot(robots, reserve));
    const stats = robots.map((robot) => ({
      energy: energy(robot),
      damage: Math.min(1, robot.wear),
      magnetic: robot.beacon==='magnetic',
      challenged: Boolean(robot.challenged),
      activity: robot.switches / Math.max(1, (elapsed - 1) * robot.live.length),
      control: robot.control / Math.max(1,elapsed),
      used: robot.used,
      received: robot.received,
    }));
    return { winner, reason, stats, frames, elapsed, reserve };
  } finally {
    world.free();
  }
}
