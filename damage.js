import {part} from './components.js'
import {chassis} from './chassis.js'
// Simulation units. Thresholds approximate a compliant shell, not material data.
export function totalMass(g,shape=chassis(g)){
 return g.mass+part('gear',g.gear).mass+part('wheels',g.wheels).mass+.32*((g.capacity??.5)-.5)+.22*shape.area*(g.armour??1)+.05*((g.insulation??.5)-.5)
}

// Only the normal component of relative motion can deform the shell.
// A wall has infinite mass. Distribute pair energy by inverse mass.
export function impactLoss(speed,mass,other=Infinity,armour=.5){
 if(speed<=.65)return 0
 const share=1/(1+mass/other)
 const energy=.5*mass*share*share*(speed*speed-.65*.65)
 return energy/(16*mass*armour)
}
