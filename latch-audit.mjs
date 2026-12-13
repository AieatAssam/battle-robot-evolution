// Post-hoc single-circuit intervention, separate from the discovery panel.
import {readFileSync} from 'node:fs'
import {start,random} from './evolution.js'
import {surfaceFor} from './terrain.js'
import {fight,init} from './sim.js'
import assert from 'node:assert/strict'
await init()
const {gates,beacon}=JSON.parse(readFileSync('experiments/leader-266.json'))
assert.equal(gates[6].op,'LATCH')
const bypass=structuredClone(gates)
bypass[6]={op:'BUF',a:gates[6].b,b:0}
const always=structuredClone(gates)
always[6]={...gates[6],a:8}
for(const native of [true,false])for(const seed of [708111,198471,503187,326193]){
 const scores={intact:0,bypass:0,always:0,helped:0,hurt:0}
 for(const [j,body] of start(seed,{randomWiring:true}).pools[0].entries()){
  const other={...body,beacon:native?beacon:body.beacon,surface:surfaceFor(j,seed)}
  for(const seat of [0,1]){
   function win(circuit){
    const self={...other,gates:circuit}
    const pair=seat?[other,self]:[self,other]
    return Number(fight(...pair,random({seed:seed*11+31013*j})).winner===seat)
   }
   const normal=win(gates),ungated=win(always)
   scores.intact+=normal
   scores.bypass+=win(bypass)
   scores.always+=ungated
   scores.helped+=Number(normal>ungated)
   scores.hurt+=Number(normal<ungated)
  }
 }
 console.log(native?"original channels":"mixed channels",seed,scores)
}
