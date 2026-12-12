// Metres, body-local axes [+forward, +lateral]. The renderer and Rapier
// share these vertices, including the material removed at all four corners.
export function chassis(g={}){
 const L=.52+.26*((g.length??1)-1)
 const W=.41+.20*((g.width??1)-1)
 const c=Math.min(L,W)*(.06+.58*((g.bevel??1)-.5))
 const points=[[L,-W+c],[L,W-c],[L-c,W],[-L+c,W],[-L,W-c],[-L,-W+c],[-L+c,-W],[L-c,-W]]
 return {points,halfLength:L,halfWidth:W,halfTrack:.72*W,cut:c,
  area:4*L*W-2*c*c,radius:Math.max(Math.hypot(L,W-c),Math.hypot(L-c,W))}
}

// Farthest legal centre along the current radial direction. For each
// vertex solve (r + radial)^2 + tangent^2 = arenaRadius^2.
export function radialLimit(shape,relativeAngle,arenaRadius){
 const cos=Math.cos(relativeAngle),sin=Math.sin(relativeAngle)
 let limit=arenaRadius
 for(const [f,l] of shape.points){
  const tangent=f*sin+l*cos
  limit=Math.min(limit,Math.sqrt(arenaRadius**2-tangent**2)-(f*cos-l*sin))
 }
 return limit
}
