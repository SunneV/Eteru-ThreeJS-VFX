import {across,golden,join,mix,offset,turn} from './bough.js'
import {rootedLeader} from './terraces.js'
import {fan,risingFork,snag,tuft} from './pineTwigs.js'

export function woodland(g,black){
  const {between,stage,spread}=g
  const h=between(7.5,8.75)*(black?.87:1),lean=spread(black?.44:1.12)
  const kink=spread(black?.49:.73),az=between(0,turn)
  const at=rootedLeader(g,[[0,-.06,0],[.09,h*.22,.09],[kink,h*.49,black?.04:.26*Math.cos(az)],
    [lean*.7,h*.69,spread(.33)],[lean-.17,h*.89,-.11],[lean,h,.04]],
    (.14+.047*stage)*(black?1.26:1),.027)
  const n=black?10+stage*2:7+stage
  const floor=(black?.222:.357)+.046*stage,limbs=[]
  for(let i=0;i<n;i++){
    const u=i/n,side=i%2?1:-1
    const a=az+golden*i+spread(.31)
    const split=black?.014*Math.cos(a*2):.056*Math.sin(2.42*i-.42)
    const t=mix(floor,.939,u)+.041*Math.cos(8.67*i+az)+spread(.022)+split
    const root=at(t)
    const run=between(1.94,2.93)*(black?(1-.69*u*u)*(1+.18*Math.sin(a+az)):(1-.49*u)*(i===1?.79:1))
    const lift=(black?1.36+.44*Math.cos(a*1.72):i===1?2.16:1.18)*between(.55,1.38)
    const r=between(.71,1.061)*(black?1.07+.15*Math.sin(5.43*i):1)
    const p=fan(g,root,a,run,lift,r,side,i)
    limbs.push({p,a,side,y:root[1]+lift})
    if(i===1||i===4||(!black&&i===n-2)){
      const b=a-side*1.32
      const end=offset(p,b,r*1.12,r*.88)
      g.branch([p,offset(p,b+.2,r*.46,r*.63),end],.048,.014)
      tuft(g,end,b,r*.91,.15,.064,true)
    }
    if(i===0||i===3||(!black&&i===n-3)){
      const b=a+side*1.53
      const crook=offset(p,b,.64*r,-r*.09)
      const end=offset(crook,b-.64*side,r*.72,r*(black?.49:.73))
      const tip=offset(crook,a+.32,r*.57,r*.27)
      g.branch([p,crook,end],.043,.011,{flex:.4})
      g.branch([crook,tip],.027,.007,{flex:.51})
      tuft(g,end,b,r*.81,.27,.078,false)
      tuft(g,tip,a,r*.61,.14,-.095,false)
    }
  }
  fan(g,at(.91),az+.48,.67,h*.11,black?.91:1.12,-1,0)
  if(!black){
    const b=az+.9,p=at(.56),elbow=offset(p,b,.55,h*.092)
    const fork=offset(elbow,b-.28,.79,h*.107)
    const end=offset(fork,b-.68,.54,.67)
    g.branch([p,elbow,fork,end],.092,.029,{profile:[.092,.071,.047,.029]})
    fan(g,end,b-.51,.81,.39,.69,1,1)
    tuft(g,fork,b,.72,.26,-.013,true)
  }
  for(let i=0;i<=2+stage;i++)snag(g,at(between(.19,floor)),az+i*golden,between(.27,.91),i%2===0)
  // Young stems still carry two low, live limbs. In older specimens the
  // shaded branches have died back, exposing the copper-coloured bole.
  if(stage===0){
    fan(g,at(floor+.069),az+2.96,1.94,black?1.53:.97,black?.89:.74,-1,1)
    fan(g,at(floor+.154),az-1.42,1.47,black?.71:1.04,.67,1,2)
  }
  risingFork(g,limbs,black)
  leaderBuds(g,at,az,black)
}

function leaderBuds(g,at,az,black){
  if(black){
    // At the apex the final leader still bears a distinct crooked spear,
    // with shorter candles leaning away from the long terminal shoot.
    const head=at(1),a=az+2.68
    const elbow=offset(head,a,.24,.31)
    const bud=offset(elbow,a+.68,.09,.38)
    g.branch([head,elbow,bud],.026,.007,{flex:.61})
    tuft(g,elbow,a,.81,.41,.074,true)
    tuft(g,bud,a+1.6,.57,.45,.12,true)
    tuft(g,at(.972),az-1.31,.68,.26,.061,false)
  }else if(g.stage===0){
    const p=at(.607),a=az+3.46
    const elbow=offset(p,a,.41,.51),end=offset(elbow,a-.76,.77,.42)
    g.branch([p,elbow,end],.055,.019)
    fan(g,end,a+.11,.82,.39,.69,1,0)
    tuft(g,elbow,a-.51,.61,.41,.073,false)
  }
}

// A trailing mountain pine roots where a runner touches the soil. Each
// elbow can support a much younger upright stem and its own bent top.
function cushion(g,heel,a,side,rise,size,i){
  // Each runner meets the light at a different height. A shallow saddle
  // between the adjacent fans keeps their snow caps visibly separate.
  rise*=1+.29*Math.sin(i*2.35+a*.38)
  const elbow=offset(heel,a-side*.56,size*.46,rise*.23)
  const turnUp=offset(elbow,a+side*.39,size*.67,rise*.37)
  const head=offset(turnUp,a+side,size*.26,rise*.4)
  const width=.039+size*.041
  g.branch([heel,elbow,turnUp,head],width,.036,{profile:[width,width*.82,.053,.036],flex:.21})
  fan(g,head,a+side*.46,size*.99,size*(.71+.28*Math.sin(i*2.73)),size,side,i)
  const b=a-side*1.41
  const p=offset(turnUp,b,size*.73,size*.31)
  const q=offset(p,b+.39,size*.28,size*(i>=6?.47:.7))
  g.branch([turnUp,p,q],.036,.013)
  tuft(g,q,b,size*.83,.35,.056,true)
  const spur=offset(elbow,b-side*.87,size*.47,size*.44)
  const end=offset(spur,b-side*1.37,size*.39,size*.64)
  g.branch([elbow,spur,end],.031,.009)
  tuft(g,end,b-side*.42,size*(i%3===0?1.14:.86),.42,.064,false)
  // The longest runner carries a short inward-facing shoot at its
  // exposed bend. Keep it low so the green saddle stays below the snow.
  if(i===0||i===3){
    const inward=a+side*1.72
    const joint=offset(turnUp,inward,size*.39,size*.33)
    const tip=offset(joint,inward+side*.92,size*.28,size*.52)
    g.branch([turnUp,joint,tip],.034,.009,{flex:.4})
    g.cloud(tip,[size*.88,size*.71,size*.65],{turn:-a,tilt:.29,form:'needle',openCore:true,shade:.08})
    const bud=offset(tip,a,size*.49,size*.37)
    g.spray([joint,tip,bud],size*.63,{form:'needle',style:'pine',side:across(a),
      count:11,flex:.76,color:'#41833d',shade:.071})
  }
  if(i%2===0){
    const bud=offset(q,b,size*.46,size*.73)
    const coneBase=offset(bud,b+.54,.042,.09)
    g.branch([q,bud,coneBase],.012,.006)
    g.accent(coneBase,.046,{form:'cone',axis:[.24,1,.12],aspect:1.78,color:'#b85b42'})
  }
}

export function scrub(g){
  const {between,spread,stage}=g,az=between(0,turn)
  const root=[0,-.045,0]
  for(let i=0;i<3;i++){
    const side=i===1?-1:1,a=az+[0,2.88,-1.92][i]+spread(.25)
    const r=[1.29,.94,.71][i]*between(.91,1.14)
    const knee=offset(root,a-side*.78,r*.27,between(.19,.28))
    const fold=offset(root,a-side*.36,r*.59,between(.26,.41))
    const heel=offset(root,a,r,between(.11,.18))
    const width=.087+stage*.019
    g.branch([root,knee,fold,heel],width,.061,{ancient:true,profile:[width,width*.93,width*.8,.061],flex:0})
    const toe=offset(heel,a+.29,r*.13,-heel[1]-.022)
    g.branch([heel,offset(heel,a+.17,r*.11,-heel[1]*.53),toe],.06,.026,{bark:'root',flex:0})
    const rootlet=offset(heel,a-side*.77,r*.16,-heel[1]-.039)
    g.branch([heel,rootlet],.044,.013,{bark:'root',flex:0})
    const b=a+side*between(.24,.91)
    cushion(g,heel,b,-side,between(.43,.79),between(.44,.59),i)
    const limb=offset(fold,a-side*1.49,.42,.13)
    const low=offset(limb,a-side*1.06,between(.28,.62),-.16)
    g.branch([fold,limb,low],.078,.053,{flex:.08})
    cushion(g,low,b-side*1.67,side,between(.44,.77),between(.37,.54),i+3)
    const c=a+side*1.94
    const spine=offset(knee,c,.23,.21)
    const high=offset(spine,c-side*.29,.17,between(.27,.53))
    g.branch([knee,spine,high],.076,.041,{flex:.24})
    cushion(g,high,c,side,[.79,.21,.53][i],between(.47,.59),i+6)
    if(i!==1){
      const split=offset(spine,c+side,.23,i===0?.62:.49)
      const shoot=offset(split,a+.24,.36,.15)
      g.branch([spine,split,shoot],.041,.023)
      fan(g,shoot,a-.14,.51,.22,i===0?.56:.54,-side,i+4)
    }
    if(i<=stage){
      const offsetBud=offset(limb,b,.19,.44)
      g.branch([limb,offsetBud],.036,.017)
      tuft(g,offsetBud,a-side*.41,.41,.26,.061,true)
    }
    // Buds close to the buried knee grow back over the old runner.
    // A small fan of needles breaks the empty inside of each wide arc.
    const bow=offset(heel,a+side*2.39,.31,.39)
    const shoot=offset(bow,a+side*1.65,.24,.31)
    g.branch([heel,bow,shoot],.039,.016,{flex:.37})
    g.cloud(shoot,[.49,.38,.38],{form:'needle',turn:-b,tilt:.46,shade:.061,openCore:true})
    for(const dir of [-1,1]){
      const bud=offset(shoot,b+dir,.28,dir>0?.16:.36)
      const tip=offset(bud,b+dir,.21,.17)
      g.spray([shoot,bud,tip],.35,{form:'needle',style:'pine',side:across(b+dir),
        shade:.058,count:9,flex:.79})
    }
  }
}

// The crown follows the prevailing wind. Each side branch starts across
// the wind before turning downwind, keeping a narrow, deep fan in plan.
export function flagPine(g){
  const {between,spread,stage}=g,sign=g.pick([-1,1]),h=between(4.5,5.3)
  const drift=between(1.65,2.66)*sign,axis=sign>0?0:Math.PI
  const curl=g.pick([-1,1])*between(.46,.79)
  const at=rootedLeader(g,[[0,-.05,0],[.19*sign,.88,.09],[drift*.51,h*.42,-curl*.39],
    [drift*.66,h*.74,curl*.33],[drift,h,curl]],.194+stage*.05,.048)
  const shoulder=at(.218)
  const toe=offset(shoulder,axis+Math.PI-.096,1.45,.065-shoulder[1])
  g.branch([shoulder,offset(join(shoulder,toe,.33),axis+1.23,.19,-.23),
    toe,offset(toe,axis+Math.PI,.33,-.16)],.153,.023,{bark:'root',flex:0})
  for(const [i,t] of [.32,.44,.71,.83].entries()){
    const reach=[.86,.34,1.11,.29][i]*between(.76,1.16)
    snag(g,at(t+spread(.033)),axis+Math.PI+spread(.83),reach,i===2||i===0)
  }
  const n=6+stage
  for(let i=0;i<n;i++){
    const side=i%2?1:-1,u=i/(n-1)
    const bank=side*sign*curl
    const a=axis+side*between(.61,1.49),r=between(.57,1.44)*(1-bank*.31)
    const t=.32+.661*u+spread(.012)+.047*Math.sin(u*Math.PI)*Math.cos(2.72*i)
    const p=at(t)
    const lift=between(.11,.69)+bank*.33
    const hinge=offset(p,a+.32*side,r*.49,lift*.47+.059*Math.sin(a))
    const elbow=offset(p,a,r,lift)
    const direction=axis+side*between(.13,.41)
    const rise=between(.19,.62)+.38*Math.sin(i*2.52)+bank*.38
    const crook=offset(join(hinge,elbow,.55),a+side*1.57,.063,.029)
    g.branch([p,hinge,crook,elbow],.095,.055,{flex:.24})
    const fork=fan(g,elbow,direction,between(1.13,1.81)*(1-u*.39+.29*Math.sin(u*4.6)),
      rise,between(.69,.94),side,i)
    if(i===1||i===n-3||i===n-1){
      // The short windward shoot twists around its own branch and
      // turns downwind. Its tip traces the gust across the lower pads.
      const shoulder=offset(hinge,a+side*.37,.39,.43)
      const bend=offset(shoulder,direction,.59,.19+bank*.22)
      const end=offset(bend,axis-side*.21,.65,.14-bank*.3)
      g.branch([hinge,shoulder,bend,end],.043,.013,{flex:.4})
      tuft(g,bend,direction,.57,.21,-.024,true)
      tuft(g,end,axis,.73,.11,.119,false)
    }
    if(i===0||i===2){
      const bend=offset(crook,direction+side*.36,.39,.24)
      const spray=offset(bend,axis,.61,.09)
      g.branch([crook,bend,spray],.038,.009)
      g.cloud(spray,[.54,.27,.39],{form:'needle',turn:-axis,tilt:.11,openCore:true,shade:.14})
      g.spray([crook,bend,spray],.43,{form:'needle',style:'pine',count:11,flex:.87,
        side:across(direction),shade:.096})
    }
    if(i%3===0){
      const bend=offset(fork,a,.34,i===3?.18:-.13)
      const bud=offset(bend,axis-side*.19,i===3?.61:.92,i===3?.34:.07)
      g.branch([fork,bend,bud],.036,.01,{flex:.54})
      tuft(g,bud,axis,.61,-.063,-.052,false)
    }
  }
  tuft(g,at(1),axis,.85,.11,.08,true)
  const shoulderBud=at(.69)
  const bent=offset(shoulderBud,axis+1.24,.57,.26)
  const low=offset(bent,axis+.25,.79,-.08)
  g.branch([shoulderBud,bent,low],.047,.015)
  tuft(g,low,axis,.72,.05,.021,false)
  if(stage===0){
    const b=axis-.66,p=at(.49),knee=offset(p,b,.57,.29)
    const elbow=offset(knee,b-.18,.49,.64)
    g.branch([p,knee,elbow],.058,.026)
    fan(g,elbow,axis+.19,.84,.21,.65,1,1)
  }
}
