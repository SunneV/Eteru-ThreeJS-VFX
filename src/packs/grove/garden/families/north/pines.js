import {rootedLeader,umbrella} from './terraces.js'
import {flagPine,scrub,woodland} from './pinewood.js'
import {across,cone,golden,join,leader,mix,offset,turn} from './bough.js'

// A pine does not carry its needles all the way to the trunk. Each bare
// elbow forks into several short fans, capped with brushes of new growth.
function brush(g,root,a,len,sweep,rad,flat=.65,k=3){
  const {between,spread}=g
  const p=offset(root,a+spread(.19),len*.51,sweep*.29)
  const tip=offset(root,a,len,sweep)
  g.branch([root,p,tip],.034+len*.038,.016,{flex:.4})
  for(let i=0;i<k;i++){
    const t=i/(k-1)-.5
    const heading=a+t*2.85+spread(.29),r=rad*between(.76,1.13)
    const start=i===0?p:tip
    const end=offset(start,heading,r*.68,r*flat*between(.48,1))
    const knee=offset(join(start,end,.55),heading,.11,-r*.065)
    g.branch([start,knee,end],.024+r*.019,.009)
    const shade=spread(.09)
    g.cloud(end,[r,r*flat,r*between(.68,.96)],{form:'needle',tilt:spread(.14),turn:-heading,shade,density:1.04})
    for(let n=0;n<3;n++){
      const b=heading+(n-1)*1.22
      const f=offset(end,b,r*between(.61,.9),r*flat*between(-.18,.54))
      g.spray([end,f,offset(f,b,r*.17,r*flat*.45)],r*.54,
        {form:'needle',style:'pine',count:10,side:across(b),shade:shade+.06})
    }
    if(g.random()<.23)cone(g,offset(knee,a,0,-.074),-1,.052)
  }
}

function broken(g,at,t,a,len){
  const base=at(t),tip=offset(base,a,len,-.064)
  const knee=offset(base,a+.24,len*.63,-.17)
  g.branch([base,knee,tip],.024+len*.057,.019)
  g.branch([knee,offset(knee,a-1.1,len*.26,.16)],.027,.007)
}

function ordinary(g,black){
  if(g.refined)return woodland(g,black)
  const {between,spread,stage}=g,h=between(7.5,8.75)*(black?.87:1)
  const lean=spread(black?.44:1.12),kink=spread(.55),az=between(0,turn)
  const at=leader(g,[[0,-.06,0],[.09,h*.22,.09],[kink,h*.49,.04],
    [lean*.7,h*.69,spread(.33)],[lean-.17,h*.89,-.11],[lean,h,.04]],
    (.14+.047*stage)*(black?1.26:1),.029)
  const n=black?10+stage*2:g.count(6,8)+stage
  const floor=(black?.2:.37)+.067*stage
  for(let i=0;i<n;i++){
    const t=i/n,a=az+golden*i+spread(.28),root=at(mix(floor,.95,t)+spread(.023))
    const len=between(1.56,2.51)*(1-t*.58)*(i===0&&!black?.88:1)
    const lift=(black?1.35:.9)*between(.54,1.27)
    brush(g,root,a,len,lift,between(.59,.93),black?.82:.61)
    if(i===0||i===3||(!black&&i%3===2)){
      const knee=offset(root,a,len*.47,lift*.26)
      const off=offset(knee,a+1.23,.57,.17)
      g.branch([root,knee,off],.071,.018,{flex:.37})
      g.cloud(off,[.6,.32,.49],{form:'needle',tilt:.16,turn:-a,shade:-.08})
      const bud=offset(knee,a-.77,len*.31,lift*.41)
      g.branch([knee,offset(knee,a-.52,len*.22,lift*.27),bud],.05,.014,{flex:.5})
      g.cloud(bud,[.68,.37,.57],{form:'needle',tilt:.19,turn:-a,shade:-.096})
    }
  }
  brush(g,at(.94),az+.4,.51,.51,.93,.66,4)
  for(let i=0;i<3+stage;i++)broken(g,at,between(.19,floor),az+i*golden,between(.31,.77))
}

export const scotsPine=g=>ordinary(g,false)
export const blackPine=g=>ordinary(g,true)

export function stonePine(g){
  const {between,spread,stage}=g
  const h=between(5.47,6.38),lean=spread(.38),twist=between(0,turn)
  const trunk=g.refined?rootedLeader:leader
  const at=trunk(g,[[0,-.048,0],[.17,h*.31,0],[lean,h*.63,.12],[lean+.07,h*.91,0],[lean,h,0]],
    .195+.056*stage,.065)
  if(g.refined)return umbrella(g,at,h,twist)
  const count=7+stage
  for(let i=0;i<count;i++){
    const a=twist+i*golden+spread(.1)
    const root=at(between(.48,.74)),r=between(1.7,2.5)*(.82+.18*stage)
    const p=offset(root,a,r*.54,(h-root[1])*.64)
    g.branch([root,offset(root,a+.26,r*.23,.47),p],.123,.067)
    // Each rib reaches a slightly different shelf under the open dome.
    const slope=Math.cos(a*2+twist),rise=.29*slope+.18*Math.sin(a*3.1)
    const flat=.64+.11*slope+.056*Math.cos(i)
    brush(g,p,a,r*.67,h-p[1]-.14+spread(.35)+rise,between(.86,1.23),flat,4)
  }
  // A younger interior tier bridges the space between the umbrella ribs.
  for(let i=0;i<6;i++){
    const a=twist+golden*i,p=at(.64+i*.046)
    const elbow=offset(p,a,.56,(h-p[1])*.54)
    const end=offset(elbow,a+spread(.33),between(.34,.85),h-elbow[1]+spread(.32))
    g.branch([p,elbow,end],.076,.023)
    g.cloud(end,[1.12,.64,.94],{form:'needle',tilt:spread(.14),turn:-a,shade:spread(.12)})
    g.spray([elbow,end,offset(end,a,.49,.18)],.72,{form:'needle',side:across(a)})
  }
  brush(g,at(.83),twist,.39,h*.219,1.16,.61,4)
}

export function mugo(g){
  if(g.refined)return scrub(g)
  const {between,spread,stage}=g,twist=between(0,turn),n=7+stage*2
  for(let i=0;i<n;i++){
    const a=i*golden+twist,r=between(.45,1.24),rise=between(.31,.67)
    const base=offset([0,-.04,0],a,.18)
    const end=offset(base,a,r,rise)
    const knee=offset(base,a+spread(.4),r*.62,.18)
    g.branch([base,knee,end],.075,.046,{bark:'root'})
    g.cloud(join(knee,end,.57),[.69,.36,.48],{form:'needle',tilt:.44,turn:-a,shade:-.19})
    brush(g,end,a,r*.47,between(.14,.61),between(.31,.5),.91)
    if(i%2===0)brush(g,knee,a+.95,.43,.48,.35,.85,2)
  }
  brush(g,[0,-.03,0],twist,.3,1.15,.59,.79,4)
  for(let i=0;i<4;i++){
    const a=twist+i*golden
    const base=offset([0,.015,0],a,.12)
    const elbow=offset(base,a,.53,.26),end=offset(elbow,a-.38,.31,.32)
    g.branch([base,elbow,end],.063,.01)
    g.cloud(end,[.58,.42,.41],{form:'needle',tilt:.27,turn:-a,shade:-.1})
  }
}

export function windPine(g){
  if(g.refined)return flagPine(g)
  const {between,spread,stage}=g,sign=g.pick([-1,1]),h=between(4.5,5.3)
  const drift=between(1.65,2.66)*sign
  const at=leader(g,[[0,-.05,0],[.19*sign,.88,.09],[drift*.51,h*.42,.23],
    [drift*.66,h*.74,-.08],[drift,h,.12]],.194+stage*.05,.048,'bark',6)
  for(let i=0;i<3;i++)broken(g,at,.33+i*.19+spread(.039),sign>0?Math.PI+spread(.54):spread(.54),between(.42,1.23))
  for(let i=0;i<7+stage;i++){
    const a=(sign>0?0:Math.PI)+(i%2?1:-1)*between(.15,1.34)
    const root=at(.35+.61*i/(6+stage))
    const elbow=offset(root,a,between(.34,.95),spread(.28)+.27)
    g.branch([root,elbow],.096,.061)
    brush(g,elbow,a*.41+(sign>0?0:Math.PI*.59),between(.68,1.42),between(.1,.6),between(.62,.95),.51)
  }
  const p=at(.19),q=offset(p,sign>0?Math.PI:0,1.34,-p[1]+.17)
  g.branch([p,join(p,q,.32),q,[q[0]*1.22,-.027,q[2]]],.156,.027,{bark:'root'})
}
