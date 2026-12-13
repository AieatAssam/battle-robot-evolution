// Relative support area and roller size are illustrative. Small omni rollers
// sink into loose ground more readily than tyres or a continuous tread.
// Return a viscous damping coefficient in 1/s for both motion solvers.
import {part} from './components.js'
export function groundDrag(bot,softness=0){
 const wheels=bot.wheels??1
 const sink=wheels===.5?2.4:wheels===1?.22:.85
 return .8*part('wheels',wheels).drag+softness*sink
}

// Each range retains its substrate. Wetness varies with the round, shared by
// all occupants. The hash does not advance the reproduction stream.
export function surfaceFor(island,seed){
 let x=Math.imul(seed^(island+1),0x9e3779b1)
 x=Math.imul(x^(x>>>16),0x85ebca6b)
 const wet=((x^(x>>>13))>>>0)/2**32
 return [0,.16,.48,.85][island%4]*(.65+.35*wet)
}

// Longitudinal drag acts at both wheel contacts. For opposite velocities
// the forces cancel, but their moments add. The roaming solver already
// damps each wheel, while the rigid body solver needs this angular term.
export function groundYaw(bot,track,mass,inertia){
 if(bot.surface==null)return 0
 return groundDrag(bot,bot.surface)*mass*track**2/inertia
}

// As the rollers sink, loose material increasingly resists sideways slip.
// Interpolate towards the same locked lateral response as a broad tread.
export function runningContact(bot,surface=0){
 const running=part('wheels',bot.wheels)
 return {...running,lateral:running.lateral+surface*Math.max(0,1-running.lateral)}
}
