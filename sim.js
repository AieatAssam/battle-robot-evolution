import {cone} from './harvest.js';
import R from '@dimforge/rapier2d-compat';
import {compile} from './lower.js'
import { inputs } from './logic.js';

const ARENA_RADIUS = 5;
const ROBOT_RADIUS = 0.55;
const HALF_TRACK = 0.32;
const GRAVITY = 9.81;
const MAX_WHEEL_SPEED = 4.2;
const STEP = 1 / 30;
const STEPS = 30 * 12;

let initialization;
export function init() {
  initialization ??= R.init();
  return initialization;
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
      .setMass(genome.mass)
      .setFriction(0.7)
      .setRestitution(0.08),
    body,
  );
  return {
    genome, body, collider, evaluate:compile(genome.gates), battery: genome.capacity * 12, used: 0,
    live: [...cone(genome.gates,14,cone(genome.gates,15))], memory: [], signals: [], wear: 0, switches: 0, control: 0,
  };
}

function energy(robot) {
  return robot.battery / (robot.genome.capacity * 12);
}

function update(robot, dx, dy, distance, step, contact) {
  const { body, genome, memory } = robot;
  const { x, y } = body.translation();
  const angle = body.rotation();
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ahead = cos * dx + sin * dy;
  const side = cos * dy - sin * dx;
  const sensorPhase = step % 30;
  const occluded = sensorPhase >= 18 && sensorPhase < 24;
  const detected = !occluded && ahead > -0.2 && distance < 6;
  const edge = (offset) =>
    Math.hypot(x + 0.9 * cos - offset * sin, y + 0.9 * sin + offset * cos) >
    ARENA_RADIUS - 0.12;

  const previous = robot.signals;
  const signals = robot.evaluate([
    detected && side >= -0.25, detected && side <= 0.25,
    distance < 4.25, edge(0.47), edge(-0.47), energy(robot) < 0.25,
    contact, step % 30 < 15, true,
  ], memory);
  if (step > 0) {
    for (const slot of robot.live) {
      const i = inputs.length + slot;
      robot.switches += Number(signals[i] !== previous[i]);
    }
  }
  robot.signals = signals;

  const voltage = Math.min(1, energy(robot) / 0.13);
  const velocity = body.linvel();
  const advance = velocity.x * cos + velocity.y * sin;
  const slide = velocity.y * cos - velocity.x * sin;
  const spin = body.angvel();
  const stallForce = 2.5 * genome.power * voltage;
  const gripImpulse = genome.grip * genome.mass * GRAVITY * STEP / 2;
  const lateral = -slide * genome.mass * 0.25;
  const wheels = [HALF_TRACK, -HALF_TRACK].map((offset, wheel) => {
    const command = signals.at(-2 + wheel) ? 1 : -1;
    const speed = advance - offset * spin;
    const slip = command * voltage - speed / MAX_WHEEL_SPEED;
    const force = stallForce * Math.max(-1, Math.min(1, slip));
    const forward = force * STEP;
    const traction = Math.min(1, gripImpulse / (Math.hypot(forward, lateral) || 1));
    return {
      offset, forward, traction,
      // Motor current draws power at stall. Positive wheel work adds to that load.
      load: 0.12 * Math.abs(force) + 0.03 * Math.max(0, force * speed * traction),
    };
  });
  const requested = STEP * (0.24 + wheels[0].load + wheels[1].load);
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

function snapshot(robots) {
  return robots.map((robot) => ({
    ...robot.body.translation(),
    angle: robot.body.rotation(),
    energy: energy(robot),
    signals: robot.signals.slice(),
  }));
}

export function fight(a, b, rng, record = false, amnesia = false) {
  const world = new R.World({ x: 0, y: 0 });
  world.timestep = STEP;
  try {
    const heading = rng() * 2 * Math.PI;
    const x = Math.cos(heading) * 2;
    const y = Math.sin(heading) * 2;
    const offset = () => (rng() - 0.5) * 0.8;
    const robots = [
      createRobot(world, a, -x, -y, heading + offset()),
      createRobot(world, b, x, y, heading + Math.PI + offset()),
    ];
    const frames = [];
    let winner;
    let reason = 'timeout';
    let elapsed = 0;
    let contact = false;
    for (let step = 0; step < STEPS; step++) {
      const [first, second] = robots;
      const p = first.body.translation();
      const q = second.body.translation();
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (amnesia) first.memory.length = 0;
      update(first, dx, dy, distance, step, contact);
      update(second, -dx, -dy, distance, step, contact);
      if (record && step % 2 === 0) frames.push(snapshot(robots));

      world.step();
      contact = false;
      let impact = 0;
      world.contactPair(first.collider, second.collider, (manifold) => {
        for (let i = 0; i < manifold.numContacts(); i++) {
          const impulse = manifold.contactImpulse(i);
          contact ||= impulse > 0 || manifold.contactDist(i) <= 0;
          impact += impulse;
        }
      });
      for (const robot of robots) {
        robot.wear += 0.009 * impact / robot.genome.mass;
      }
      elapsed++;
      const radii = robots.map(({ body }) => {
        const position = body.translation();
        return Math.hypot(position.x, position.y);
      });
      if (Math.max(...radii) > ARENA_RADIUS) {
        reason = 'ringout';
        winner = radii[0] === radii[1] ? Number(rng() >= 0.5) : Number(radii[0] > radii[1]);
        break;
      }
    }
    if (record) frames.push(snapshot(robots));
    const stats = robots.map((robot) => ({
      energy: energy(robot),
      damage: Math.min(1, robot.wear),
      activity: robot.switches / Math.max(1, (elapsed - 1) * robot.live.length),
      control: robot.control / elapsed,
      used: robot.used,
    }));
    if (winner === undefined) {
      const scores = stats.map((stat) => stat.control + 0.15 * stat.energy - 0.1 * stat.damage);
      winner = Math.abs(scores[0] - scores[1]) < 1e-9
        ? Number(rng() >= 0.5)
        : Number(scores[1] > scores[0]);
    }
    return { winner, reason, stats, frames };
  } finally {
    world.free();
  }
}
