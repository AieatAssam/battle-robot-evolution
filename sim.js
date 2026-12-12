import {totalMass,impactLoss,interference} from './damage.js'
import {cone} from './harvest.js';
import R from '@dimforge/rapier2d-compat';
import {compile} from './lower.js'
import { inputs } from './logic.js';
import { PAD_RESERVE, transferEnergy } from './energy.js';

const ARENA_RADIUS = 5;
const ROBOT_RADIUS = 0.55;
const HALF_TRACK = 0.32;
const GRAVITY = 9.81;
const MAX_WHEEL_SPEED = 4.2;
const STEP = 1 / 30;


let initialization;
export function init() {
  initialization ??= R.init();
  return initialization;
}

// Analytic circular constraint on the full chassis, after Rapier resolves
// body contact. Remove outward momentum only, with a small radial rebound.
const limit=ARENA_RADIUS-ROBOT_RADIUS
function contain(robot){
 const {body}=robot
 const p=body.translation(),r=Math.hypot(p.x,p.y)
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
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(x, y)
      .setRotation(angle)
      .setLinearDamping(0.8)
      .setAngularDamping(2.5)
      .setCcdEnabled(true),
  );
  const collider = world.createCollider(
    R.ColliderDesc.ball(ROBOT_RADIUS)
      .setMass(totalMass(genome))
      .setFriction(0.7)
      .setRestitution(0.08),
    body,
  );
  return {
    genome, body, collider, mass:totalMass(genome), fault:0, evaluate:compile(genome.gates), battery: genome.capacity * 12, used: 0,
    live: [...cone(genome.gates,14,cone(genome.gates,15))], memory: [], signals: [], wear: 0, switches: 0, control: 0,
    received: 0, charging: false,
  };
}

function energy(robot) {
  return robot.battery / (robot.genome.capacity * 12);
}

function update(robot, dx, dy, distance, step, contact, blindStart, blindLength) {
  const { body, genome, memory } = robot;
  const { x, y } = body.translation();
  const angle = body.rotation();
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ahead = cos * dx + sin * dy;
  const side = cos * dy - sin * dx;
  const sensorPhase = step % 30;
  const occluded = sensorPhase >= blindStart && sensorPhase < blindStart+blindLength;
  const detected = !occluded && ahead > -0.2 && distance < 6;
  const edge = (offset) =>
    Math.hypot(x + 0.9 * cos - offset * sin, y + 0.9 * sin + offset * cos) >
    ARENA_RADIUS - 0.12;

  const previous = robot.signals;
  const signals = robot.evaluate([
    detected && side >= -0.25, detected && side <= 0.25,
    distance < 4.25, edge(0.47), edge(-0.47), energy(robot) < 0.25,
    contact, robot.charging, true,
  ], memory);
  if (step > 0) {
    for (const slot of robot.live) {
      const i = inputs.length + slot;
      robot.switches += Number(signals[i] !== previous[i]);
    }
  }
  robot.signals = signals;

  if(step>0&&step%120===0)robot.fault=interference(genome.insulation)
  else robot.fault=Math.max(0,robot.fault-1)
  const voltage = Math.min(1, energy(robot) / 0.13) * (robot.fault ? .25 : 1)
  // Lost motor efficiency reduces delivered torque, not commanded current.
  const efficiency = 1-Math.min(1,robot.wear)*.65
  const velocity = body.linvel();
  const advance = velocity.x * cos + velocity.y * sin;
  const slide = velocity.y * cos - velocity.x * sin;
  const spin = body.angvel();
  const stallForce = 2.5 * genome.power * voltage;
  const gripImpulse = genome.grip * robot.mass * GRAVITY * STEP / 2;
  const lateral = -slide * robot.mass * 0.25;
  const wheels = [HALF_TRACK, -HALF_TRACK].map((offset, wheel) => {
    const command = signals.at(-2 + wheel) ? 1 : -1;
    const speed = advance - offset * spin;
    const slip = command * voltage - speed / MAX_WHEEL_SPEED;
    const force = stallForce * Math.max(-1, Math.min(1, slip));
    const forward = force * STEP * efficiency;
    const traction = Math.min(1, gripImpulse / (Math.hypot(forward, lateral) || 1));
    return {
      offset, forward, traction,
      // Motor current draws power at stall. Positive wheel work adds to that load.
      load: 0.12 * Math.abs(force) + 0.03 * Math.max(0, force * speed * traction),
    };
  });
  // Electrical interference dissipates power even as the drive loses torque.
  // Tracked turns scrub laterally across the contact patch. Only the
  // differential portion of tread speed contributes to this loss.
  const scrub = Math.abs(spin)*HALF_TRACK*robot.mass*genome.grip*.13
  const requested = STEP * (0.24 + scrub + wheels[0].load + wheels[1].load + (robot.fault ? 1.25 : 0));
  const burned = Math.min(robot.battery, requested);
  robot.battery -= burned;
  robot.used += burned;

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
  })));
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
    energy: energy(robot), integrity:Math.max(0,1-robot.wear), fault:robot.fault>0,
    reserve: reserve / PAD_RESERVE, charging: robot.charging,
    signals: robot.signals.slice(), received:robot.received,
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

export function fight(a, b, rng, record = false, amnesia = false) {
  const world = new R.World({ x: 0, y: 0 });
  world.timestep = STEP;
  try {

    const heading = rng() * 2 * Math.PI;
    const radius=1.65+.70*rng()
    const x = Math.cos(heading)*radius
    const y = Math.sin(heading)*radius
    const blindStart=13+Math.floor(10*rng())
    const blindLength=3+Math.floor(7*rng())
    const offset = () => (rng() - 0.5) * 0.8;
    const robots = [
      createRobot(world, a, -x, -y, heading + offset()),
      createRobot(world, b, x, y, heading + Math.PI + offset()),
    ];
    const frames = [];
    let winner=null;
    let reason;
    let elapsed = 0;
    let contact = false;
    let reserve = PAD_RESERVE;
    // Positive idle draw and a finite reserve guarantee termination.
    for (let step = 0; ; step++) {
      const [first, second] = robots;
      const p = first.body.translation();
      const q = second.body.translation();
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (amnesia) first.memory.length = 0;
      update(first, dx, dy, distance, step, contact, blindStart, blindLength);
      update(second, -dx, -dy, distance, step, contact, blindStart, blindLength);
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
      activity: robot.switches / Math.max(1, (elapsed - 1) * robot.live.length),
      control: robot.control / elapsed,
      used: robot.used,
      received: robot.received,
    }));
    return { winner, reason, stats, frames, elapsed, reserve };
  } finally {
    world.free();
  }
}
