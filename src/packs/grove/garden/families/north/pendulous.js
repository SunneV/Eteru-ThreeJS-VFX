import {across,curve,golden,leader,offset,turn} from './bough.js'
import {cascade,fallingShoot} from './cascade.js'
import {rootedLeader} from './terraces.js'

// Each crown has an armature above and hanging shoots below. The birch is
// grafted high on a pale trunk. A weeping beech arches out like a tent.
const habits={
  willow:{h:6.3,span:3.37,legs:10,tip:.45,tuft:.83,chains:6,leaf:'trail',bark:'bark'},
  youngii:{h:3.97,span:1.88,legs:8,tip:.33,tuft:.57,chains:5,leaf:'vine',bark:'pale'},
  weepingLarch:{h:4.65,span:1.53,legs:6,tip:.49,tuft:.48,chains:5,leaf:'needle',bark:'bark'},
  weepingBeech:{h:7.18,span:3.2,legs:9,tip:.68,tuft:1,chains:4,leaf:'vine',bark:'silver'}
}

function fringe(g,c,root,a,len,side){
  if(g.refined)return fallingShoot(g,c,root,a,len,side,true)
  const {spread,between}=g,wide=c.tuft*(c.leaf==='needle'?between(.41,.70):between(.26,.55))
  const dist=between(.12,.42)*c.tuft
  const p=offset(root,a,dist,-len*.17)
  const q=offset(root,a+.2+side,dist*1.04,-len*.53)
  const end=offset(root,a+side,dist+len*spread(.048),-len)
  // Vary the exposed end. The longest shoots come within a hand of
  // the ground. A pendant can still clear the soil under a full load.
  end[1]=Math.max(.19,end[1])
  const count=Math.min(33,Math.round(len*5.2)+8),shade=spread(.14),flex=between(.82,1.08)
  g.spray([root,p,q,end],wide,{form:c.leaf,style:g.key,count,side:across(a),shade,flex})
  if(c.leaf!=='trail'&&len>1.3){
    const twig=offset(p,a+.65,wide,.12)
    g.spray([p,twig,offset(twig,a-.29,.069,-len*.44)],wide*.72,
      {form:c.leaf,style:g.key,count:10,side:across(a+.68),flex:.94,shade:.08})
  }
}

function bough(g,c,root,a,r,level){
  const {between,spread}=g
  const rise=level-root[1],s=spread(.21)
  const knee=offset(root,a+s,r*.3,rise*.71)
  const arch=offset(root,a-s*.6,r*.73,rise)
  const end=offset(root,a,r,rise-c.tip*between(.63,1.24))
  g.branch([root,knee,arch,end],c.tuft*.128,.024,{bark:c.bark,flex:.37})
  g.cloud(arch,[r*.39,c.tuft*.91,c.tuft],{turn:-a,form:c.leaf==='needle'?'needle':c.leaf==='trail'?'lance':'leaf',tilt:.1})
  for(const sign of [-1,1]){
    const x=a+sign*between(.68,1.17),bud=offset(end,x,c.tuft*.73,-c.tuft*.16)
    g.branch([arch,offset(arch,x,.42,.09),bud],c.tuft*.052,.011)
    g.cloud(bud,[c.tuft*.83,c.tuft*.72,c.tuft*.8],{turn:-x,tilt:-.45,
      form:c.leaf==='needle'?'needle':c.leaf==='trail'?'lance':'round',shade:spread(.12)})
    for(let i=0;i<c.chains;i++){
      const way=x+sign*(i/c.chains-.5)*3
      const start=offset(bud,way,c.tuft*between(.28,.64),spread(.17))
      g.branch([bud,offset(bud,way,c.tuft*.16,.04),start],c.tuft*.022,c.tuft*.008,{bark:c.bark,flex:.58})
      const trail=(i%3===0?between(.77,.96):between(.34,.89))*(start[1]-.26)
      fringe(g,c,start,way,trail,sign*.59)
    }
  }
}

// Dark cambium at the base leads into short scars left by pruned limbs
// on the pale graft stock. Each scar emerges from beneath the bark.
function birchStock(g,at,base,a){
  for(let i=0;i<4;i++){
    const dir=a+i*golden,span=.18+.042*Math.cos(dir)
    const foot=offset(at(.072),dir,base*.96)
    const knee=offset(at(span*.77),dir+.21,base*.94)
    const tip=offset(at(span),dir+.16,base*.69)
    g.branch([at(.048),foot,knee,tip],base*.32,.009,{bark:'silver',flex:.04})
    const t=.245+i*.115+.031*Math.sin(dir)
    const radius=base+(.065-base)*t**.86
    const p=offset(at(t),dir,radius*.92,.012)
    const q=offset(p,dir+.16,radius*.32,radius*.23)
    g.branch([at(t),p,q],radius*.34,radius*.16,{bark:'dark',flex:.04})
  }
  // The youngest shoots hang just inside the open curtain. Tiny triangular
  // leaves cross the edge of the white graft stock and cast broken shade.
  for(const side of [-1,1]){
    const b=a+side*1.43,p=at(.787+.029*side)
    const elbow=offset(p,b,.24,.15)
    const wrist=offset(elbow,b-.21*side,.235,-.078)
    const tip=offset(wrist,b+side*.68,.13,-.29)
    g.branch([p,elbow,wrist,tip],.034,.009,{bark:'pale',flex:.46})
    for(let i=0;i<2;i++){
      const start=i?tip:wrist
      const len=(i?1.26:.73)+.16*side
      const from=offset(start,b+side,.14,-len*.24)
      const end=offset(from,b-side*1.43,.17,-len*.76)
      g.spray([start,from,end],i?.154:.134,{form:'leaf',botany:'birch',side:across(b),
        count:i?13:8,flex:.86,shade:.048,color:i?'#57925a':'#79a950'})
    }
  }
}

export function pendulous(g){
  const c=habits[g.key],larch=g.key==='weepingLarch'
  const {spread,between,stage}=g,h=c.h*between(.94,1.11),a=between(0,turn)
  const lean=larch?g.pick([-1,1])*between(.65,1.18):spread(h*.065)
  const trunk=[[0,-.045,0],[lean*.19,h*.23,spread(.15)],[lean*.33,h*.5,.04],
    [lean*.34+spread(.22),h*.77,-.14],[lean,h*.9,.02]]
  const stem=g.refined?rootedLeader:leader
  const birch=g.refined&&g.key==='youngii'
  if(birch){
    trunk[1]=offset(trunk[1],a,.076)
    trunk[2]=offset(trunk[2],a+2.02,.108)
  }
  const base=h*(.029+.007*stage)*(birch?.925:1)
  const at=stem(g,trunk,base,.065,c.bark)
  const legs=c.legs+stage-1
  for(let i=0;i<legs;i++){
    const u=i/legs
    const attachment=g.key==='youngii'?.77+.19*u:(larch?.31:.46)+u*(larch?.63:.45)
    const p=at(g.refined&&g.key==='willow'?attachment-.12*(1-u):attachment)
    const level=larch?h*(.54+.51*u):h*(.87+.16*u)
    const length=c.span*(1-u*(larch?.52:.32))*between(.79,1.17)
    const angle=a+i*golden+spread(.12)
    if(g.refined)cascade(g,c,p,angle,length,level,i)
    else bough(g,c,p,angle,length,level)
  }
  g.cloud(at(.98),[c.tuft*1.26,c.tuft*1.18,c.tuft],{shade:.05,form:larch?'needle':'lance'})
  // A younger succession of uneven forks closes the crown above the old arms.
  for(let i=0;i<legs-1;i++){
    const angle=a+i*golden+1.17
    const base=at(.62+between(.07,.36))
    const elbow=offset(base,angle,c.tuft*between(.43,.88),h*.094)
    const tip=offset(elbow,angle+spread(.43),c.tuft*.73,h*between(.048,.15))
    g.branch([base,elbow,tip],c.tuft*.061,.015,{bark:c.bark})
    if(larch){
      const on=offset(elbow,angle+1.12,c.tuft,between(.02,.21))
      g.branch([elbow,on],.023,.007)
      g.cloud(on,[.56,.31,.52],{form:'needle',tilt:spread(.26),turn:-angle,shade:-.08})
      fringe(g,c,on,angle+1.12,h*between(.34,.62),.44)
    }
    const r=c.tuft*between(.73,1.31)
    g.cloud(tip,[r,r*.83,r*.71],{form:larch?'needle':'lance',turn:-angle,tilt:spread(.26),shade:spread(.11)})
    if(i%2===0){
      const twig=offset(elbow,angle+1.22,r,.14)
      g.branch([elbow,twig],c.tuft*.043,.017,{bark:c.bark})
      g.cloud(twig,[r*.71,r*.64,r*.81],{turn:-angle,tilt:spread(.24),form:larch?'needle':'leaf'})
      fringe(g,c,twig,angle,h*between(.18,.44),.6)
    }
  }
  if(birch)birchStock(g,at,base,a)
  if(larch){
    const p=at(1),q=offset(p,0,lean*.41,h*.16)
    const hook=[p,q,offset(q,0,lean*.64,-.25)]
    g.branch(hook,.065,.017)
    const start=g.refined?curve(hook):null
    if(start){
      g.cloud(hook[2],[.24,.19,.28],{form:'needle',tilt:-.54,shade:.045,density:.71})
      g.cloud(q,[.32,.21,.29],{form:'needle',tilt:.22,shade:.056,density:.74,openCore:true})
    }
    for(let k=0;k<8;k++){
      const bud=start?start(.44+.08*k):offset(q,0,lean*.13*k,.02)
      fringe(g,c,bud,k*golden,between(.74,1.93),.4)
    }
  }
}
