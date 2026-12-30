import {across,cone,golden,mix,offset,turn} from './bough.js'
import {larchTop,trailingShoot} from './larch.js'
import {rootedLeader} from './terraces.js'
import {evergreenArm,sideBuds,tipWhorl} from './whorls.js'

// Leader, number of whorls, radial span, clearance, degree of sweep,
// lateral spread and inclination at the very end. A fir carries its cones
// upright. The tips of the side shoots on a spruce hang below the bough.
const trees={
  spruce:{height:9.5,tiers:10,span:2.66,start:.135,sag:.26,width:.75,tip:.055,arms:7},
  blueSpruce:{height:7.3,tiers:10,span:2.56,start:.125,sag:.078,width:.83,tip:.10,arms:8},
  fir:{height:8.45,tiers:9,span:2.6,start:.15,sag:.035,width:.86,tip:.17,arms:7},
  larch:{height:8.9,tiers:9,span:2.28,start:.21,sag:.17,width:.57,tip:.19,arms:6}
}

export function spire(g){
  const spec=trees[g.key],{height,tiers,start,arms}=spec
  const {spread,between,stage}=g,angle=between(0,turn)
  const larch=g.key==='larch',blue=g.key==='blueSpruce'
  const h=height*between(.95,1.08),radius=spec.span*between(.92,1.06)*(.91+.086*stage)
  const lean=spread(larch?.76:.36),bow=spread(.15)
  const spine=Array.from({length:6},(_,i)=>{
    const t=i/5
    return [lean*t*t+bow*Math.sin(3*t),h*t-.045,bow*t]
  })
  const at=rootedLeader(g,spine,(.145+.034*stage)*between(.94,1.13),.015,g.key==='fir'?'silver':'bark')
  const rows=tiers+stage-1,foot=start+spread(.024)+.017*stage+(blue?.026:0)
  const clearance=blue?.054:g.key==='spruce'?.047:.006
  const knots=larch||g.key==='spruce'?[]:null
  // Reserve the youngest whorls before adding surplus lower limbs. A
  // larch can carry one more hanging fork per arm, so it needs more of
  // the 240 sprays for fine shoots than a spruce of the same age.
  let remaining=larch?58:82
  for(let row=0;row<rows;row++){
    const u=row/rows,level=mix(foot+clearance,.978,u)+Math.sin(row*17.28+angle)*.027
    const wide=radius*(1-u)**(blue?.81:larch?.686:.76)*between(.91,1.055)
    const proposed=arms+g.count(-1,1)-(row>=rows-2?2:0)-(blue?1:0)
    const later=rows-row-1,reserve=(arms-1)*later-2*Math.min(2,later)
    const n=knots?Math.min(proposed,remaining-reserve):proposed
    remaining-=n
    const base=angle+row*golden+spread(.16)
    for(let i=0;i<n;i++){
      const a=base+turn*(i+spread(.177))/n
      const t=level+spread(.034)
      const root=at(t)
      if(knots)knots.push({a,t})
      const reach=wide*between(larch?.69:.79,1.07)
      const r=reach*(1+.114*Math.cos(3*a+u*4.12))
      if(larch)larchArm(g,spec,root,a,r,u)
      else evergreenArm(g,spec,root,a,r,u,i)
    }
  }
  for(let i=0;i<(larch?12:9);i++){
    const a=angle+i*golden*1.41,t=larch?.29+.67*i/12:.49+.47*i/9
    const p=at(t+spread(.018)),r=radius*(1-t)*between(.42,.93)
    const end=offset(p,a,r,.13+spread(.16))
    g.branch([p,offset(p,a+.21,r*.56,.05),end],.026,.007)
    const radii=[.24+r*.43,larch?.35:.3,.27+r*.19]
    if(larch)radii[1]*=1-Math.max(0,t-.76)*2.12
    g.cloud(end,radii,{form:'needle',turn:-a,shade:-.089,tilt:.13})
    if(larch&&i<6){
      const b=a-.76,elbow=offset(end,b,.27,-.054)
      const drop=offset(elbow,b+.28,.17,-.41+.088*i)
      g.spray([end,elbow,drop],.29,{form:'needle',style:g.key,count:10,side:across(b),shade:.056,flex:.97})
    }
  }
  if(knots)sideBuds(g,at,knots)
  if(larch)larchTop(g,at,angle)
  else tipWhorl(g,at,angle)
}

function larchArm(g,spec,root,a,r,u){
  const {between,spread,random}=g
  const slope=spec.sag*between(.73,1.18),tilt=(spec.tip+u*u*.74+spread(.074))*r
  const k=spread(.17),middle=offset(root,a+k*.5,r*.51,tilt*.46-r*slope*.7)
  const outer=offset(root,a+k,r*.83,tilt*.78-r*slope*.69)
  const tip=offset(root,a+k*1.2,r,tilt-r*slope*.15)
  const path=[root,middle,outer,tip]
  const width=Math.max(.25,(spec.width+.085)*r**.62)*between(.84,1.13)
  g.branch(path,r*.021+.012,.007,{flex:.42+.11*u})
  const side=across(a+k)
  side[1]=k*1.7
  g.spray(path,width*.94,{form:'needle',style:g.key,count:16,flex:.97,side,
    color:u>.46?'#48934a':'#47863d',shade:spread(.08)-.125})
  // A thin shoot on either side projects beyond the flat spine. The sweep
  // is tallest on the lower whorls, where a branch has hung for many years.
  for(const s of [-1,1]){
    const from=s===1?middle:outer
    if(s===-1&&random()<.16)continue
    const drop=r*between(.13,.33)
    const cord=a+s*between(.58,1.09)
    trailingShoot(g,from,cord,s,width,drop,u)
  }
  if(r>.39&&random()<.87){
    g.cloud(middle,[r*.53,width*.37,width*.44],
      {turn:-a,tilt:tilt/r-slope*.44,form:'needle',density:.92,shade:-.041-.068*u})
  }
  if(u>.39&&u<.91&&random()<.23){
    const size=.043,at=offset(middle,a,0,size*2.68)
    g.branch([middle,at],size*.29,size*.17,{flex:.57})
    cone(g,at,1,size,'#a95f47')
  }
}
