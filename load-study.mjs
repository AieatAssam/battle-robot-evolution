import {groundDrag} from './terrain.js'
// Reproducible free-drive comparison using the production driveModel.
// Run with: node load-study.mjs
import { driveModel, JOULES } from './drive.js'
import { totalMass } from './damage.js'
import { part } from './components.js'

const dt = 8 / 240
const duration = 8
const base = { length: 1, width: 1, bevel: 1, armour: 1, insulation: 1,
  mass: 1, grip: 1, capacity: 1, power: 1, gear: 1, wheels: 1 }

function run(label, overrides = {}) {
  const g = { ...base, ...overrides }
  const running = part('wheels', g.wheels)
  const mass = totalMass(g)
  let speed = 0, distance = 0, energy = 0
  let peakSpeed = 0
  for (let t = 0; t < Math.round(duration/dt); t++) {
    const soc = Math.max(0, 1 - energy / (g.capacity * 12 * JOULES))
    const supply = driveModel(g, soc, [speed, speed], [1, 1], 20)
    energy += dt * supply.watts
    const limit = 9.81 * g.grip * running.traction
    const acceleration = Math.max(-limit, Math.min(limit, 2 * supply.forces[0] / mass))
    speed = (speed + dt * acceleration) / (1 + dt * groundDrag(g,g.surface))
    distance += speed * dt
    peakSpeed = Math.max(peakSpeed, speed)
  }
  return { label, mass: +mass.toFixed(3), distance_m: +distance.toFixed(3),
    final_speed_m_s: +speed.toFixed(3), peak_speed_m_s: +peakSpeed.toFixed(3),
    energy_J: +energy.toFixed(1), distance_per_kJ: +(distance / (energy / 1000)).toFixed(3) }
}

const cases = [
  ['baseline', {}],
  ['power_0.5', { power: .5 }], ['power_1.5', { power: 1.5 }],
  ['overdrive', { gear: .5 }], ['reduction', { gear: 1.5 }],
  ['omni_wheels', { wheels: .5 }], ['soft_tyres', { wheels: 1.5 }],
]
console.log(JSON.stringify({ method: '8 s constant full-forward free drive; equal 12-unit battery, same chassis; no turning, contact, or weapons; dt=8/240 s', results: [0,.8].flatMap(surface=>cases.map(([name, o]) => run(name+"@"+surface, {...o,surface}))) }, null, 2))
