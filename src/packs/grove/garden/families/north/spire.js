import {across,cone,golden,leader,mix,offset,turn} from './bough.js'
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
  const stem=g.refined?rootedLeader:leader
  const at=stem(g,spine,(.145+.034*stage)*between(.94,1.13),.015,g.key==='fir'?'silver':'bark')
  const rows=tiers+stage-1,foot=start+spread(.024)+.017*stage+(blue?.026:0)
  const clearance=g.refined?(blue?.054:g.key==='spruce'?.047:.006):0
  const knots=g.refined&&(larch||g.key==='spruce')?[]:null
  // Reserve the youngest whorls before adding surplus lower limbs. A
  // larch can carry one more hanging fork per arm, so it needs more of
  // the 240 sprays for fine shoots than a spruce of the same age.
  let remaining=larch?58:82
  for(let row=0;row<rows;row++){
    const u=row/rows,level=mix(foot+clearance,.978,u)+Math.sin(row*17.28+angle)*(g.refined?.027:.017)
    const wide=radius*(1-u)**(blue?.81:larch?.686:.76)*between(.91,1.055)
    const proposed=arms+g.count(-1,1)-(row>=rows-2?2:0)-(blue&&g.refined?1:0)
    const later=rows-row-1,reserve=(arms-1)*later-2*Math.min(2,later)
    const n=knots?Math.min(proposed,remaining-reserve):proposed
    remaining-=n
    const base=angle+row*golden+spread(.16)
    for(let i=0;i<n;i++){
      const a=base+turn*(i+spread(g.refined?.177:.1))/n
      const t=level+spread(g.refined?.034:.023)
      const root=at(t)
      if(knots)knots.push({a,t})
      const reach=wide*between(larch?.69:.79,1.07)
      const r=g.refined?reach*(1+.114*Math.cos(3*a+u*4.12)):reach
      if(g.refined&&!larch)evergreenArm(g,spec,root,a,r,u,i)
      else spray(g,spec,root,a,r,u)
    }
  }
  for(let i=0;i<(larch?12:9);i++){
    const a=angle+i*golden*1.41,t=larch&&g.refined?.29+.67*i/12:.49+.47*i/(larch?12:9)
    const p=at(t+spread(.018)),r=radius*(1-t)*between(.42,.93)
    const end=offset(p,a,r,.13+spread(.16))
    g.branch([p,offset(p,a+.21,r*.56,.05),end],.026,.007)
    const radii=[.24+r*.43,larch?.35:.3,.27+r*.19]
    if(larch&&g.refined)radii[1]*=1-Math.max(0,t-.76)*2.12
    g.cloud(end,radii,{form:'needle',turn:-a,shade:-.089,tilt:.13})
    if(larch&&g.refined&&i<6){
      const b=a-.76,elbow=offset(end,b,.27,-.054)
      const drop=offset(elbow,b+.28,.17,-.41+.088*i)
      g.spray([end,elbow,drop],.29,{form:'needle',style:g.key,count:10,side:across(b),shade:.056,flex:.97})
    }
  }
  if(knots)sideBuds(g,at,knots)
  if(g.refined)return larch?larchTop(g,at,angle):tipWhorl(g,at,angle)
  for(let i=0;i<5;i++){
    const a=angle+i*golden,p=at(.927+.012*i)
    const q=offset(p,a,(5-i)*.066,.39+spread(.12))
    g.spray([p,offset(p,a,.12,.17),q],.31-i*.028,{form:'needle',style:g.key,count:10,side:across(a)})
  }
  g.spray([at(.946),at(1),offset(at(1),angle,.046,.16)],.19,{form:'needle',style:g.key,count:15})
}

function spray(g,spec,root,a,r,u){
  const {between,spread,random}=g,style=g.key
  const lateral=style==='larch',drape=lateral||style==='spruce'
  const slope=spec.sag*between(.73,1.18),tilt=(spec.tip+u*u*.74+spread(.074))*r
  const k=spread(.17),middle=offset(root,a+k*.5,r*.51,tilt*.46-r*slope*.7)
  const outer=offset(root,a+k,r*.83,tilt*.78-r*slope*.69)
  const tip=offset(root,a+k*1.2,r,tilt-r*slope*.15)
  const path=[root,middle,outer,tip]
  const width=Math.max(.25,(spec.width+(lateral?.085:.06))*r**.62)*between(.84,1.13)
  const fresh=lateral&&g.refined
  g.branch(path,r*.021+.012,.007,{flex:fresh?.42+.11*u:.32})
  if(fresh){
    const side=across(a+k)
    side[1]=k*1.7
    g.spray(path,width*.94,{form:'needle',style,count:16,flex:.97,side,
      color:u>.46?'#48934a':'#47863d',shade:spread(.08)-.125})
  }else g.spray(path,width,{form:'needle',style,count:lateral?16:21,flex:.82,shade:spread(.08),side:across(a+k)})
  // A thin shoot on either side projects beyond the flat spine. The sweep
  // is tallest on the lower whorls, where a branch has hung for many years.
  for(const s of [-1,1]){
    const from=s===1?middle:outer
    if(s===-1&&random()<(drape?.16:.58))continue
    const drop=r*between(.13,.33)*(drape?1:-.19)
    const cord=a+s*between(.58,1.09)
    if(fresh){
      trailingShoot(g,from,cord,s,width,drop,u)
      continue
    }
    const b=offset(from,cord,width*.23,-drop*.39)
    const c=offset(b,cord+.2,width*(drape?.07:.15),-drop*.62)
    g.spray([from,b,c],width*(drape?.31:.37),{form:'needle',style,count:9,flex:.93,shade:-.048})
  }
  if(r>.39&&(!lateral||random()<.87)){
    const leafHeight=width*(fresh?.37:lateral?.423:.311)
    const paint={turn:-a,tilt:tilt/r-slope*.44,form:'needle',density:.92}
    if(fresh)paint.shade=-.041-.068*u
    g.cloud(middle,[r*(lateral?.53:.43),leafHeight,width*.44],paint)
  }
  if(u>.39&&u<.91&&random()<(style==='fir'?.48:.23)){
    const up=style==='fir'||lateral
    const p=up?middle:outer,size=lateral?.043:up?.094:.062
    const at=offset(p,a,0,(up?1:-1)*size*2.68)
    g.branch([p,at],size*.29,size*.17,{flex:.57})
    cone(g,at,up?1:-1,size,up?'#a95f47':'#976045')
  }
}
