// Angles grow from +X towards +Z. Positive drift bends a stem to its left.
export const circle=2*Math.PI
export const spiral=Math.PI*(3-Math.sqrt(5))

export function step([x,y,z],angle,reach,rise,drift=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  return [x+c*reach-s*drift,y+rise,z+s*reach+c*drift]
}

export function tangent(angle){
  return [-Math.sin(angle),0,Math.cos(angle)]
}

// The root collar is a shared node, also on the shortest ground-cover plants.
export function stock(g,radius,high,bark='bark'){
  const collar=[g.spread(.32*radius),high*.42,g.spread(.32*radius)]
  const neck=step(collar,g.random()*circle,radius*g.between(.18,.65),high*.58)
  g.branch([[0,-radius*.65,0],collar,neck],radius,radius*.78,{bark,flare:.68,flex:.05})
  const n=3+g.stage,phase=g.random()*circle
  for(let i=0;i<n;i++){
    const a=phase+i*circle/n+g.spread(.29),r=radius*g.between(1.7,3)
    const knee=step(collar,a,r*.44,radius*.28-collar[1],g.spread(.18*r))
    g.branch([collar,knee,step(knee,a,r*.56,-radius*.59,g.spread(.11*r))],
      radius*g.between(.33,.51),radius*.081,{bark:'root',flex:.04})
  }
  return neck
}

// Low, partly buried offsets keep older clumps from pinching at one point.
export function offsetStock(g,neck,a,reach,radius){
  const heel=step(neck,a,reach*.64,-neck[1]-radius*.48,g.spread(.16*reach))
  const bud=step(heel,a,reach*.36,radius*.58)
  g.branch([neck,heel,bud],radius*.96,radius*.78,{bark:'root',flex:.07})
  return bud
}

// Lateral twigs bend towards the light before the last internode.
export function twig(g,base,a,reach,rise,radius,flex=.58,bark='bark'){
  const mid=step(base,a,reach*.47,rise*.46+reach*.136,g.spread(reach*.17))
  const tip=step(base,a,reach,rise,g.spread(reach*.22))
  g.branch([base,mid,tip],radius,radius*.225,{bark,flex})
  return tip
}

export function sprig(g,base,a,reach,rise,width,options={}){
  const tip=step(base,a,reach,rise,g.spread(width*.23))
  const mid=step(base,a,reach*.48,rise*.52+width*.21,g.spread(width*.16))
  g.spray([base,mid,tip],width,{form:'leaf',count:6,side:tangent(a),flex:g.between(.76,.98),...options})
  return tip
}

// A short pedicel carries each fruit, including those on the far side of the bush.
export function berries(g,base,a,count,r,colors,drop,aspect=1){
  for(let i=0;i<count;i++){
    const az=a+spiral*i+g.spread(.18),reach=r*g.between(.8,2.1)
    const dy=(drop+g.spread(.77))*r
    const tip=step(base,az,reach,dy)
    const axis=step([0,0,0],az,reach/Math.hypot(reach,dy),dy/Math.hypot(reach,dy))
    g.branch([base,tip],r*.116,r*.073,{bark:'green',flex:.73})
    g.accent(tip,r*g.between(.8,1.12),{form:'fruit',color:g.pick(colors),aspect,axis,flex:.8})
  }
}
