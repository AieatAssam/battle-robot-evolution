import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chassis,radialLimit} from './chassis.js'
import {totalMass} from './damage.js'

test('body extremes have convex footprints and exact circular wall support',()=>{
 for(const length of [.5,1.5])for(const width of [.5,1.5])for(const bevel of [.5,1.5]){
  const shape=chassis({length,width,bevel})
  const p=shape.points
  let area=0
  for(let i=0;i<8;i++){
   const [x,y]=p[i],[u,v]=p[(i+1)%8],[a,b]=p[(i+2)%8]
   assert.ok((u-x)*(b-v)-(v-y)*(a-u)>0)
   area+=(x*v-y*u)/2
  }
  assert.ok(Math.abs(area-shape.area)<1e-9)
  for(let i=0;i<64;i++){
   const angle=i*Math.PI/32,c=Math.cos(angle),s=Math.sin(angle)
   const r=radialLimit(shape,angle,5)
   const extent=Math.max(...p.map(([x,y])=>Math.hypot(r+x*c-y*s,x*s+y*c)))
   assert.ok(Math.abs(extent-5)<1e-9)
  }
 }
})
test('larger armour panels add mass and trimming the corners removes material',()=>{
 const g={mass:1,armour:1}
 assert.ok(totalMass({...g,width:1.5})>totalMass(g))
 assert.ok(totalMass({...g,bevel:1.5})<totalMass(g))
 assert.ok(chassis({width:1.5}).halfTrack>chassis(g).halfTrack)
})
