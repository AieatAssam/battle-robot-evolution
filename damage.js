// Simulation units. Thresholds approximate a compliant shell, not material data.
export function totalMass(g){
 return g.mass+.32*((g.capacity??.5)-.5)+.18*((g.armour??.5)-.5)+.05*((g.insulation??.5)-.5)
}

// Only the normal component of relative motion can deform the shell.
// A wall has infinite mass. Distribute pair energy by inverse mass.
export function impactLoss(speed,mass,other=Infinity,armour=.5){
 if(speed<=.65)return 0
 const share=1/(1+mass/other)
 const energy=.5*mass*share*share*(speed*speed-.65*.65)
 return energy/(16*mass*armour)
}

// Fictional arena interference: temporary supply drop, never hull damage.
export function interference(insulation=.5){
 return Math.round(9/(insulation*insulation))
}
