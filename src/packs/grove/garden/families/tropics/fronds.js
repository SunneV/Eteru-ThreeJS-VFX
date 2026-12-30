import {along,GOLDEN,out,side,TAU} from './growth.js'

// March by arc length. Older pinnae wrap down past the widest part of the crown.
export function feather(g,base,angle,length,launch,bend,width,{flex=.88,count=23,shade=0,bark='green'}={}){
  const step=length/7,curve=g.spread(g.refined ? .255 : .18),turn=g.spread(.48)
  const path=[base]
  for(let i=0;i<7;i++){
    const t=(i+.5)/7,pitch=launch-bend*t**1.18
    path.push(out(path[i],angle+curve*t,step*Math.cos(pitch),step*Math.sin(pitch)))
  }
  g.branch(path.slice(0,2),length*.022,length*.011,{bark,flex:flex*.45,rings:0})
  g.spray(path.slice(1),width,{
    ...(g.refined?{form:'blade',pinnae:g.key}:{form:'feather'}),
    side:side(angle+curve*.55,launch-bend*.5,turn),count,flex,shade
  })
}

export function fan(g,base,angle,stalk,blade,pitch,width,{
  drape=.17,unfold=0,count=19,flex=.8,shade=0,bark='green',aperture,color
}={}){
  const lift=pitch+g.between(.08,.26),roll=g.spread(aperture ? .52 : .79)
  const arch=aperture?stalk*.083:0
  const elbow=out(base,angle,stalk*.5*Math.cos(lift),stalk*.5*Math.sin(lift)+arch,arch*roll)
  const hinge=out(elbow,angle,stalk*.5*Math.cos(pitch),stalk*.5*Math.sin(pitch))
  // The blade can stand well above the angle of its supporting petiole.
  const tilt=Math.min(1.54,pitch+unfold)
  const middle=out(hinge,angle,blade*.5*Math.cos(tilt),blade*.5*Math.sin(tilt))
  const tip=out(middle,angle,blade*.5*Math.cos(tilt-.2),blade*.5*Math.sin(tilt-.2))
  g.branch([base,elbow,hinge],blade*.057,blade*.022,{bark,flex:flex*.53,rings:0})
  g.spray([hinge,middle,tip],width,{
    form:'fan',side:side(angle,tilt-.1,roll),drape,count,flex,shade,
    ...(aperture?{aperture,palm:g.key,color}:null)
  })
}

export function spear(g,heart,angle,height,width){
  const middle=out(heart,angle,height*.05,height*.52)
  const tip=out(heart,angle,height*g.between(.15,.32),height)
  g.spray([heart,middle,tip],width,{form:'strap',side:side(angle),count:9,flex:.56,shade:.24})
}

// Persistent petiole heels overlap in a helix below the newest leaves.
export function heels(g,from,to,radius,n){
  const start=g.random()*TAU
  for(let i=0;i<n;i++){
    const a=start+i*GOLDEN,t=i/n
    const base=along(from,to,t)
    const hump=out(base,a,radius*.82,radius*.26)
    const cut=out(base,a,radius*g.between(1.08,1.35),radius*(.54+.7*t))
    g.branch([base,hump,cut],radius*.41,radius*.18,{bark:i%3?'bark':'dark',flex:.03,bulge:.33})
  }
}

export function panicle(g,base,angle,reach,drop,color){
  const shoulder=out(base,angle,.65*reach,reach*.25)
  const fork=out(base,angle,reach,-drop*.23)
  g.branch([base,shoulder,fork],reach*.044,reach*.014,{bark:'green',flex:.49})
  const n=g.count(4,6)
  for(let i=0;i<n;i++){
    const a=angle+i*TAU/n+g.spread(.18)
    const knuckle=out(fork,a,.21*reach,-drop*.23)
    const tip=out(fork,a,.31*reach,-drop*g.between(.68,1.02))
    g.spray([fork,knuckle,tip],reach*.23,{form:'bloom',count:10,flex:.86,color})
    g.accent(tip,reach*.042,{form:'fruit',aspect:1.28,color,flex:.86})
  }
}
