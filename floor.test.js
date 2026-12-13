import {test} from 'node:test'
import assert from 'node:assert/strict'
import {floorGrid,drawFloor,TILE_CHARGE} from './floor.js'
import {PAD_EFFICIENCY} from './energy.js'
const tile=()=>floorGrid({left:0,right:96,top:0,bottom:48})
const receiver=()=>({x:24,y:24,capacity:12,battery:1,charging:false})
test('tile current is shared and visiting again does not reset the store',()=>{
 const grid=tile(),a=receiver(),b=receiver()
 drawFloor(grid,[a,b],.1)
 assert.equal(a.battery,b.battery)
 assert.ok(Math.abs(grid.stores[0]-(TILE_CHARGE-.085))<1e-10)
 drawFloor(grid,[a,b],1)
 const charge=a.battery
 assert.ok(Math.abs(2*(charge-1)-TILE_CHARGE*PAD_EFFICIENCY)<1e-10)
 a.x=96;a.y=48
 drawFloor(grid,[a],1)
 assert.ok(a.battery>charge)
 drawFloor(grid,[b],1)
 assert.equal(b.battery,charge)
 assert.ok(grid.stores.every(n=>n===0))
})
test('full and dead receivers cannot claim a share or revive',()=>{
 const grid=tile(),full={...receiver(),battery:12},dead={...receiver(),battery:0}
 drawFloor(grid,[full,dead],1)
 assert.equal(grid.stores[0],TILE_CHARGE)
 assert.equal(dead.battery,0)
})

import {planRoam} from './roaming.js'
import {start} from './evolution.js'
test('recorded tile levels follow movement without exposing future depletion',()=>{
 const state=start(199)
 const {sites,frames}=planRoam(state.pools,state.seed)
 for(const {floor} of sites){
  assert.equal(floor.frames.length,frames.length)
  assert.ok(floor.frames[0].every(x=>x===255))
  assert.ok(floor.frames.at(-1).some(x=>x<255))
  for(let t=1;t<frames.length;t++){
   assert.ok(floor.frames[t].every((v,i)=>v<=floor.frames[t-1][i]))
  }
 }
})
