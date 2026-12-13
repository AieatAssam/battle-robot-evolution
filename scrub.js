// Average fore/aft lever arm of lateral friction over a uniform footprint.
// A pair of opposing lateral forces gives a resisting yaw moment, with no
// net thrust. The timestep cap prevents friction from reversing rotation.
export function scrubImpulse(g,shape,running,mass,inertia,spin,dt){
 const arm=shape.halfLength*((g.wheels??1)===1?.37:.19)
 // Smooth low-speed slip avoids locking tracks at infinitesimal yaw.
 const limit=Math.tanh(Math.abs(spin)*arm/.35)*(g.grip??1)*running.traction*running.lateral*mass*9.81*arm*dt
 return -Math.sign(spin)*Math.min(limit,Math.abs(spin)*inertia)
}
