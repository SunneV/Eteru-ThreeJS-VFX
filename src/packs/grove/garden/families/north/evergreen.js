import {platforms,rootedLeader} from './terraces.js'
import {column,groveOlive} from './mediterranean.js'
import {across,golden,join,leader,offset,turn} from './bough.js'

export function cedar(g){
  const {spread,between,stage}=g,h=between(6.7,7.8),b=spread(.72)
  const trunk=g.refined?rootedLeader:leader
  const at=trunk(g,[[0,-.04,0],[.21,h*.26,.03],[b,h*.55,.21],[b*.68,h*.83,.06],[b,h,0]],
    .22+stage*.064,.04)
  const angle=between(0,turn),n=10+stage
  if(g.refined)return platforms(g,at,h,angle)
  for(let i=0;i<n;i++){
    const u=i/n,root=at(.26+u*.72),a=angle+golden*i+spread(.18)
    const r=between(2.4,3.54)*(1-.66*u**3)
    const p=offset(root,a+.15,r*.53,.23)
    const q=offset(root,a,r,between(.16,.78))
    g.branch([root,offset(root,a,.41,.18),p,q],.152*(1-u*.73),.023)
    const inward=a+golden*(i%2===0?1:-1)
    const elbow=offset(p,inward,r*.28,between(.18,.37))
    const returning=offset(elbow,inward+.46,r*.14,between(.09,.26))
    g.branch([p,elbow,returning],.052,.014,{flex:.39})
    g.cloud(returning,[r*.39,.39+.12*u,r*.26],{form:'needle',tilt:.13,turn:-inward,shade:-.024})
    if(i<n*.57&&i%2===0){
      const spur=offset(p,a-.38,r*.23,-.075)
      g.branch([p,spur],.041,.014,{flex:.37})
      g.cloud(spur,[r*.34,.43,r*.24],{form:'needle',tilt:-.12,turn:-a,shade:-.127})
    }
    if(i>n*.54||i%3===0){
      const shoot=offset(root,a+1.13,between(.41,.89),between(.22,.56))
      g.branch([root,shoot],.046,.009)
      g.cloud(shoot,[.86,.31,.68],{form:'needle',tilt:spread(.08),turn:-a})
    }
    for(const sign of [-1,0,1]){
      const arm=a+sign*.94,base=sign===0?q:p
      const tip=offset(base,arm,r*(sign===0?.12:.49),.22+spread(.1))
      g.branch([base,join(base,tip,.6),tip],.034,.009)
      g.cloud(tip,[r*.42,.47+.068*(1-u)+spread(.093),r*.318],{form:'needle',turn:-arm,tilt:spread(.07)})
      g.spray([base,tip,offset(tip,arm,r*.31,.08)],.89,{form:'needle',style:'fir',side:across(arm)})
    }
  }
  for(let i=0;i<5;i++){
    const a=angle+i*golden,base=at(.86+.03*i)
    const p=offset(base,a,.71,.21),q=offset(p,a+.17,.52,h-p[1]+spread(.18))
    g.branch([base,p,q],.058,.01)
    g.cloud(q,[1.25,.48,.96],{form:'needle',tilt:spread(.08),turn:-a})
  }
}

export function cypress(g){
  if(g.refined)return column(g)
  const {spread,between,stage}=g,h=between(7.23,9.12),lean=spread(.4)
  const at=leader(g,[[0,-.035,0],[0,h*.36,.06],[lean*.65,h*.78,.02],[lean,h,0]],.159+.026*stage,.014)
  const n=28+stage*5,a=between(0,turn)
  for(let i=0;i<n;i++){
    const u=i/n,root=at(.073+.838*u),x=a+i*golden
    const radius=(.59+.19*Math.sin(Math.PI*u))*(1-.82*u**3)*between(.79,1.03)
    const p=offset(root,x,radius*.79,.58),q=offset(root,x+.14,radius*.66,1.36-u**4*.84)
    g.branch([root,p,q],.033,.008)
    g.cloud(p,[radius*.63,.86-u**4*.29,radius*.56],{turn:-x,form:'scale',tilt:.12,shade:spread(.13)+.144*u*u})
    g.spray([p,q,offset(q,x,-.05,.42)],radius*.66,{form:'scale',side:across(x),flex:.6})
  }
  g.spray([at(.86),at(.98),offset(at(1),a,.047,.18)],.36,{form:'scale',count:18})
}

export function olive(g){
  if(g.refined)return groveOlive(g)
  const {between,spread,stage}=g,h=between(2.48,3.15),lean=spread(.51)
  const at=leader(g,[[0,-.08,0],[-.19,.67,0],[.08,1.22,.13],[lean,h*.8,.04],[lean+.46,h,.18]],
    .284+stage*.119,.097,'bark',6)
  const angle=between(0,turn)
  for(let i=0;i<4;i++){
    const a=angle+i*turn/4
    const rib=Array.from({length:7},(_,j)=>offset(at(j*.107),a+j*.29,(.31-.025*j)*(.79+.18*stage)))
    g.branch(rib,.123,.051,{bark:'root',flex:.14})
  }
  for(let i=0;i<7+stage;i++){
    const a=angle+golden*i,root=at(.44+.56*i/(7+stage)),r=between(.69,1.85)
    const p=offset(root,a-.23,r*.52,.24)
    const head=offset(root,a,r,between(.64,1.39))
    g.branch([root,p,offset(p,a+.27,r*.33,.55),head],.131,.037)
    for(let j=0;j<4;j++){
      const k=a+j*golden,tip=offset(head,k,between(.34,.79),between(.06,.68))
      g.branch([head,tip],.039,.014)
      g.cloud(tip,[.73,.54,.66],{form:'lance',tilt:spread(.38),shade:spread(.17)})
      for(const sign of [-1,1]){
        const end=offset(tip,k+.5*sign,.83,between(-.27,.41))
        g.spray([tip,join(tip,end,.5),end],.31,{form:'lance',count:11,flex:.86,shade:.08})
        if(g.random()<.54)g.accent(join(tip,end,.78),.036,{form:'fruit',aspect:1.44,color:g.pick(['#382d46','#879032'])})
      }
    }
  }
}
