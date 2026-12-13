import {observe} from './sampling.js'
import {floorGrid,drawFloor,TILE_CHARGE} from './floor.js'
import {groundDrag,surfaceFor,runningContact} from './terrain.js'
import {scrubImpulse} from './scrub.js'
import {conditioner} from './components.js'
import {totalMass} from './damage.js'
import {chassis} from './chassis.js'
import { tickCircuit,usesMemory } from './logic.js'
import { directionSensors, driveModel, JOULES } from './drive.js'
import { beaconMode, padSensors, sensorWatts } from './senses.js'
import { PAD_RESERVE, FIELD_RATE, transferEnergy } from './energy.js'

const width = 1400, height = 1000, scale = 20, ticks = 240, samples = 50, dt = 8 / ticks
const contactRadius = 16
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const pose = b => ({x:b.x / width, y:b.y / height, angle:b.angle})

function step(bot, group, bounds, site, reserve,tick) {
  let dx = 0, dy = 0, distance = Infinity
  for (const other of group) {
    if (other === bot) continue
    const x = (other.x - bot.x) / scale, y = (other.y - bot.y) / scale
    const d = Math.hypot(x,y)
    if (d < distance) { dx = x; dy = y; distance = d }
  }
  const c = Math.cos(bot.angle), s = Math.sin(bot.angle)
  const edge = side => {
    const x = bot.x + 17*c - side*9*s, y = bot.y + 17*s + side*9*c
    return x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom
  }
  const padX = (site.x * width - bot.x) / scale, padY = (site.y * height - bot.y) / scale
  const beacon = bot.mode && padSensors(bot.mode, c*padX+s*padY, c*padY-s*padX, reserve/PAD_RESERVE)
  const soc = bot.battery / bot.capacity
  const raw=[
    ...directionSensors(c*dx+s*dy,c*dy-s*dx,distance),
    beacon?.near ?? (distance < 4.25), beacon?.left ?? edge(1), beacon?.right ?? edge(-1),
    soc < .25, distance * scale <= contactRadius, bot.charging, true
  ]
  if(bot.genome.field===1)observe(raw,tick,bot.phase,bot.mode)
  const signals=tickCircuit(bot.genome.gates,bot.filter(raw),bot.memory)
  const wheels = signals.slice(-2).map(bit => bit ? 1 : -1)
  const supply = driveModel(bot.genome,soc,bot.speeds,wheels,20)
  const draw = dt * (supply.watts + sensorWatts(bot.mode)) / JOULES
  const fraction = Math.min(1, bot.battery / draw)
  bot.battery = Math.max(0,bot.battery - draw)
  // Two driven contacts, each carrying half the chassis weight.
  const accelerationLimit=9.81*(bot.genome.grip??1)*bot.running.traction
  bot.speeds=supply.forces.map((force,i)=>{
    const acceleration=clamp(2*force* fraction/bot.mass,-accelerationLimit,accelerationLimit)
    return (bot.speeds[i]+dt*acceleration)/(1+dt*bot.drag)
  })
  const yaw=(bot.speeds[1]-bot.speeds[0])/(2*bot.track)
  const inertia=bot.mass*bot.track**2
  const delta=scrubImpulse(bot.genome,bot.shape,bot.running,bot.mass,inertia,yaw,dt)/inertia
  bot.speeds[0]-=delta*bot.track
  bot.speeds[1]+=delta*bot.track
  const turn=(yaw+delta)*dt
  const travel = (bot.speeds[0] + bot.speeds[1]) * .5 * scale * dt
  const px=bot.x+travel*Math.cos(bot.angle+turn/2)
  const py=bot.y+travel*Math.sin(bot.angle+turn/2)
  const x=clamp(px,bounds.left,bounds.right),y=clamp(py,bounds.top,bounds.bottom)
  // A blocked axle cannot retain free-running back EMF at a range wall.
  const lost=(travel-Math.sign(travel)*Math.hypot(x-bot.x,y-bot.y))/(scale*dt)
  bot.speeds[0]-=lost
  bot.speeds[1]-=lost
  return {x,y,angle:bot.angle+turn}
}

function recordApproaches(group, next, records, tick) {
  let k = 0
  for (let i=0; i<group.length; i++) for (let j=i+1; j<group.length; j++) {
    const rec = records[k++]
    const x = group[i].x - group[j].x, y = group[i].y - group[j].y
    const vx = next[i].x - next[j].x - x, vy = next[i].y - next[j].y - y
    const speed2 = vx*vx + vy*vy, dot = x*vx + y*vy
    const t = speed2 ? clamp(-dot/speed2,0,1) : 0
    const d = Math.hypot(x + vx*t,y + vy*t)
    if (d < rec.distance) { rec.distance = d; rec.tick = tick+t }
    if (d <= contactRadius && rec.firstContact === null) {
      const excess = x*x + y*y - contactRadius**2
      rec.firstContact = tick + (excess <= 0 ? 0 : clamp((-dot-Math.sqrt(Math.max(0,dot*dot-speed2*excess))) / speed2,0,1))
    }
  }
}

export function planRoam(pools, seed, {dry=false,pulsed=false}={}) {
  const rng = () => {seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296}
  const cols = Math.ceil(pools.length/2), rows = Math.ceil(pools.length/cols)
  const frames = Array.from({length:samples+1},()=>[])
  const sites = [], pairs = [], encounters = [], positions = {}, remaining = {}, registers={}
  pools.forEach((pool,g) => {
    const col = g%cols, row = Math.floor(g/cols)
    const bounds = {left:col*width/cols+40,right:(col+1)*width/cols-40,
      top:row*height/rows+46,bottom:(row+1)*height/rows-46}
    const site = {softness:dry?pool[0]?.surface??0:surfaceFor(g,seed),x:(col+.5)/cols,y:(row+.5)/rows}
    sites.push(site)
    // Equal access to a finite recharge period. A larger battery raises
    // the storage ceiling but cannot create its own energy.
    const floor=dry?null:floorGrid(bounds)
    // Keep the same seed stream. Move part of the initial supply to the floor.
    const allocation=(dry?8:5.5)+6*rng()
    if(floor)site.floor=floor
    site.allocation=allocation
    let reserve = dry ? 0 : PAD_RESERVE
    const group = pool.map((source,index) => {
      const genome={...source,field:pulsed?1:2}
      const a = rng()*2*Math.PI, radius = 28+rng()*95
      const x = Number.isFinite(genome.home?.x) ? genome.home.x*width : site.x*width+radius*Math.cos(a)
      const y = Number.isFinite(genome.home?.y) ? genome.home.y*height : site.y*height+radius*Math.sin(a)
      const capacity = genome.capacity*12
      const mass=totalMass({mass:1,...genome})
      return {genome,mass,phase:(seed+index*7)%13,drag:groundDrag(genome,site.softness),shape:chassis(genome),track:chassis(genome).halfTrack,running:runningContact(genome,site.softness),
        filter:conditioner(genome.filter,dt),id:genome.id,mode:beaconMode(genome),capacity,battery:Math.min(capacity,allocation),memory:[],
        charging:false,speeds:[0,0],x:clamp(x,bounds.left,bounds.right),y:clamp(y,bounds.top,bounds.bottom),
        angle:Number.isFinite(genome.home?.angle) ? genome.home.angle : rng()*2*Math.PI}
    })
    const records = group.flatMap((a,i)=>group.slice(i+1).map(b=>({ids:[a.id,b.id],firstContact:null,distance:Infinity,tick:0})))
    let frame=0
    for (let tick=0; tick<=ticks; tick++) {
      if(tick===Math.round(frame*ticks/samples)){
        if(floor)floor.frames.push(Uint8Array.from(floor.stores,n=>Math.round(255*n/TILE_CHARGE)))
        for (const b of group) frames[frame].push({...pose(b),id:b.id,group:g})
        frame++
      }
      if (tick === ticks) break
      const next = group.map(b=>step(b,group,bounds,site,reserve,tick))
      recordApproaches(group,next,records,tick)
      group.forEach((b,i)=>Object.assign(b,next[i]))
      const charge = transferEnergy(reserve,dt,group.map(b=>({
        x:(b.x-site.x*width)/scale,y:(b.y-site.y*height)/scale,battery:b.battery,capacity:b.capacity,wear:0
      })),FIELD_RATE)
      reserve = charge.reserve
      group.forEach((b,i)=>{ b.battery += charge.received[i]; b.charging = charge.received[i]>0 })
      if(floor)drawFloor(floor,group,dt)
    }
    for (const b of group){
      positions[b.id]=pose(b)
      remaining[b.id]=b.battery
      // Address bits by slot so a changed cone cannot shift unrelated registers.
      registers[b.id]=b.genome.gates.reduce((mask,g,i)=>usesMemory(g.op)&&b.memory[i]?mask|(1<<i):mask,0)
    }
    records.sort((a,b)=>(a.firstContact??Infinity)-(b.firstContact??Infinity) || a.distance-b.distance || a.tick-b.tick)
    const used = new Set(), selected = []
    for (const r of records) if (r.ids.every(id=>!used.has(id))) {
      r.ids.forEach(id=>used.add(id))
      selected.push({...r,contact:r.firstContact!==null})
    }
    encounters.push(selected)
    pairs.push(selected.map(r=>r.ids))
  })
  return {sites,frames,pairs,encounters,positions,remaining,registers}
}

// Reuse the range model for a matched approach. Keep pad access exclusive
// to the encounter so the league's empty-pad controls remain meaningful.
export function approachPair(candidate,rival,seed){
 const pair=[candidate,rival].map((b,id)=>({...b,id,home:undefined}))
 const {remaining,registers}=planRoam([pair],seed,{dry:true,pulsed:candidate.field===1})
 return [candidate,rival].map((b,id)=>({...b,arrival:remaining[id],registers:registers[id]}))
}
