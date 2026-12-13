// A tiled inductive test floor under the clearing. Each tile has an
// independent, finite store. All receivers over the same tile share its
// current limit, including robots revisiting it in the same round.
import {PAD_EFFICIENCY} from './energy.js'
export const TILE_CHARGE=.8
const pitch=48 // 2.4 m at 20 pixels/m
export function floorGrid(bounds){
 const {left,right,top,bottom}=bounds
 const cols=Math.round((right-left)/pitch),rows=Math.round((bottom-top)/pitch)
 return {left,top,cols,rows,frames:[],w:(right-left)/cols,h:(bottom-top)/rows,
  stores:new Float64Array(cols*rows).fill(TILE_CHARGE)}
}
export function drawFloor(grid,group,dt){
 const {left,top,cols,rows,w,h,stores}=grid
 const active=new Map()
 for(const b of group){
  if(b.battery<=0||b.battery>=b.capacity)continue
  const col=Math.min(cols-1,Math.floor((b.x-left)/w))
  const row=Math.min(rows-1,Math.floor((b.y-top)/h))
  const i=row*cols+col
  if(!stores[i])continue
  if(!active.has(i))active.set(i,[])
  active.get(i).push(b)
 }
 for(const [i,occupants] of active){
  const share=Math.min(stores[i],dt*.85)/occupants.length
  let used=0
  for(const b of occupants){
   const draw=Math.min(share,(b.capacity-b.battery)/PAD_EFFICIENCY)
   used+=draw
   b.battery+=draw*PAD_EFFICIENCY
   if(draw>0)b.charging=true
  }
  stores[i]=Math.max(0,stores[i]-used)
 }
}
