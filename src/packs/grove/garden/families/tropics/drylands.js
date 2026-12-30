import {along,direction,GOLDEN,heading,out,roots,side,TAU} from './growth.js'

// The bole flows down into fluted buttresses, each ending in a crooked toe.
function buttresses(g,waist,foot,r){
  const turn=g.random()*TAU,n=g.count(5,7)+g.stage
  for(let i=0;i<n;i++){
    const a=turn+i*TAU/n+g.spread(.16),bend=g.spread(.32)
    const hip=out(foot,a,r*.99,g.between(.64,1.09))
    const knee=out(foot,a+bend*.4,r*1.14,.084)
    const toe=out(foot,a+bend,r*g.between(1.63,2.1),-.29)
    if(g.refined){
      const shoulder=out(along(waist,hip,.59),a,r*.096,-.071)
      const pad=out(knee,a+bend,r*.19,-.236,.079)
      const profile=[.36,.32,.256,.22,.123,.025].map(x=>r*x)
      g.branch([waist,shoulder,hip,knee,pad,toe],profile[0],profile.at(-1),{bark:'root',flex:0,profile,sculpt:true})
      const spur=out(pad,a+.82,r*.38,-.146)
      g.branch([pad,spur],r*.088,r*.02,{bark:'root',flex:0})
    }else{
      g.branch([waist,hip,knee,toe],r*.41,r*.044,{bark:'root',flex:0,bulge:.17})
    }
  }
}

function baobabFruit(g,from,a){
  const hook=out(from,a,.21,-.064)
  const tip=out(hook,a,.034,-g.between(.36,.86))
  g.branch([from,hook,tip],.022,.01,{bark:'green',flex:.68})
  if(g.refined){
    const calyx=along(hook,tip,.76)
    g.accent(calyx,.066,{form:'bud',axis:direction(a,-1.34),aspect:1.44,color:'#7d6931',flex:.68})
  }
  if(g.random()<.31){
    g.accent(tip,.128,{form:'flower',color:'#fff1cd',axis:[0,-1,0],flex:.74})
  }else{
    g.accent(tip,g.between(.093,.135),{
      form:'fruit',aspect:1.88,color:g.pick(['#bb823b','#978735']),axis:direction(a,-1.47),flex:.68
    })
  }
}

function baobabTwig(g,from,angle,r,size,leafy){
  const knot=out(from,angle,size*.59,.12)
  const tip=out(knot,angle+g.spread(.49),.25,g.between(.23,.59))
  g.branch([from,knot,tip],r*.18,.017,{bark:'dark',flex:.52})
  const sideAngle=angle+g.pick([-1,1])*g.between(.74,1.33)
  const spur=out(knot,sideAngle,.31,.06)
  const bud=out(spur,sideAngle+.37,.19,.25)
  g.branch([knot,spur,bud],.027,.007,{bark:'dark',flex:.61})
  if(leafy){
    g.cloud(tip,[size*.76,size*.35,size*.5],{
      form:'round',turn:-sideAngle,tilt:g.spread(.31),shade:g.spread(.21),density:.89,flex:.69
    })
  }
  if(g.random()<.84){
    g.spray([bud,out(bud,sideAngle,.26,.17),out(bud,sideAngle,.44,.15)],.26,
      {form:'leaf',count:6,side:side(sideAngle,.22,g.spread(.61)),flex:.75,shade:g.spread(.16)})
  }
}

function baobabSpur(g,from,a,r){
  const fork=out(from,a,.49,.59)
  const hook=out(fork,a+.37,.09,.43)
  g.branch([from,fork,hook],r*.43,r*.17,{bark:'bark',flex:.31})
  for(const sign of [-1,1]){
    const angle=a+sign*.99,reach=g.between(.41,.89)
    const knot=out(hook,angle,reach*.78,.21),tip=out(knot,angle+.51,.19,g.between(.16,.53))
    g.branch([hook,knot,tip],r*.19,.021,{bark:'dark',flex:.53})
    g.cloud(tip,[reach,.34,reach*.77],{
      form:'round',turn:-angle,tilt:g.spread(.28),shade:g.spread(.17),flex:.62
    })
    g.spray([knot,out(knot,angle+1.12,.46,.31)],.31,{form:'leaf',count:6,side:side(angle+1.12),flex:.71})
  }
}

// A long bare elbow splits into knuckled fingers with islands of leaves.
function baobabArm(g,base,a,r,run,rise){
  const bend=g.spread(.37)
  const elbow=out(base,a+bend,run*.55,rise*(g.refined?.34:.23))
  const wrist=out(base,a,run*.73,rise*.68)
  const joint=out(base,a-bend*.42,run,rise)
  const knuckle=out(base,a+bend*.84,run*.71,rise*(g.refined?.51:.42))
  if(g.refined){
    // Sink the thick first arc into the shoulder of the bole before it
    // narrows into a knotted elbow. Avoid a row of exposed circular cuffs.
    const swell=out(base,a+bend*.55,run*.27,rise*.22)
    const profile=[1.11,1.04,.81,.65,.56,.27].map(x=>r*x)
    g.branch([base,swell,elbow,knuckle,wrist,joint],profile[0],profile.at(-1),{
      profile,bark:'bark',flex:.17,sculpt:true
    })
  }else{
    g.branch([base,elbow,knuckle,wrist,joint],r,r*.32,{bark:'bark',bulge:.08,flex:.17})
  }
  const n=g.count(2,3)
  for(let i=0;i<n;i++){
    const angle=a+(i-(n-1)*.5)*1.36+g.spread(.23)
    const from=i?joint:wrist,reach=g.between(.68,1.34)
    const hook=out(from,angle,reach*.58,g.between(.12,.38))
    const split=out(hook,angle+g.spread(.44),.13,g.between(.26,.64))
    const bud=out(split,angle,reach*.4,g.between(.11,.45))
    g.branch([from,hook,split,bud],r*.38,r*.096,{bark:'bark',flex:.37})
    const size=g.between(.61,.96)
    g.cloud(bud,[size,size*(g.refined?.56:.47),size*.74],{
      form:'round',turn:-angle,tilt:g.spread(.36),shade:g.spread(.18),density:.96,flex:.58
    })
    for(const sign of [-1,1]){
      const fork=sign===1?split:hook,az=angle+sign*g.between(.73,1.26)
      baobabTwig(g,fork,az,r,size,sign===1||g.random()<.57)
    }
    if(g.stage&&g.random()<.41)baobabFruit(g,hook,angle)
  }
  baobabSpur(g,knuckle,a+g.pick([-1,1])*g.between(1.71,2.44),r)
}

export function baobab(g){
  const {stage}=g,a=heading(g),lean=g.between(.12,.51)
  const r=[.64,1.03,1.29][stage]+g.spread(.063),h=g.between(3.21,3.98)
  const foot=[0,.22,0],waist=out([0,h*.47,0],a,lean*.71,.047)
  const shoulder=out([0,h*.81,0],a,lean),head=out([0,h,0],a,lean*.88,-.08)
  if(g.refined){
    const hip=out(along(foot,waist,.46),a,r*.052,.06)
    const ridge=out(along(waist,shoulder,.56),a+.7,r*.083)
    const profile=[1.13,1.19,1.18,1.07,.95,.89,.73].map(x=>r*x)
    g.branch([[0,-.17,0],foot,hip,waist,ridge,shoulder,head],profile[0],profile.at(-1),{
      profile,flare:.095,flex:.045
    })
  }else{
    g.branch([[0,-.17,0],foot,waist,shoulder,head],r,r*.68,
      {bulge:.25+stage*.06,flare:.31,flex:.045})
  }
  buttresses(g,waist,foot,r)
  const n=g.count(4,5)+stage,turn=g.random()*TAU,span=[1.43,1.93,2.27][stage]+g.spread(.16)
  for(let i=0;i<n;i++){
    const angle=turn+i*TAU/n+g.spread(.24)
    const from=along(shoulder,head,g.between(.02,.93))
    const reach=1+.096*Math.cos(angle-a)
    baobabArm(g,from,angle,r*g.between(.26,.39),span*g.between(.79,1.15)*(g.refined?1.13*reach:1),
      g.between(1.29,2.14)*(g.refined?1.16:1))
  }
  baobabArm(g,head,turn+GOLDEN,r*.37,span*.37,g.between(1.89,2.61))
  if(g.refined&&stage){
    for(let i=0;i<3;i++){
      const angle=turn+i*TAU/3+.43
      const shoot=out(head,angle,span*.57,.94),fork=out(shoot,angle+.19,.52,.49)
      g.branch([head,shoot,fork],r*.157,.052,{bark:'bark',flex:.34})
      g.cloud(shoot,[.72,.39,.61],{form:'round',turn:-angle,tilt:.15,shade:-.15,flex:.46})
      baobabFruit(g,fork,angle)
      baobabTwig(g,fork,angle,r*.28,.73,true)
    }
  }
}

function thornSprig(g,base,a,size){
  const joint=out(base,a,.68*size,.17),tip=out(joint,a,.31*size,g.spread(.16))
  g.spray([base,joint,tip],.232,{form:'feather',side:side(a,.12,.43),count:13,flex:.76,shade:-.127})
  if(g.random()<.65){
    const flower=out(joint,a,g.refined?.24:.11,g.refined?.206:.14)
    g.branch([joint,flower],.014,.007,{bark:'green',flex:.66})
    g.accent(flower,g.refined?.083:.071,{form:'flower',axis:direction(a,.96),color:'#f9db76',flex:.68})
  }else{
    const hook=out(joint,a,.038,-.27),pod=out(hook,a,.17,.082)
    g.branch([joint,hook,pod],.029,.013,{bark:'pale',flex:.74})
  }
}

function thornFork(g,from,a,r){
  const knee=out(from,a,.49,.11)
  const tip=out(knee,a+.21,.38,.28)
  g.branch([from,knee,tip],r*.23,.013,{bark:'dark',flex:.47})
  g.cloud(tip,[.81,.27,.54],{form:'leaf',tilt:.11,turn:-a,shade:-.132,flex:.66})
  for(const sign of [-1,1]){
    const angle=a+.84*sign
    const hook=out(knee,angle,.28,-.04),bud=out(hook,angle+.36,.24,.21)
    g.branch([knee,hook,bud],.021,.008,{bark:'dark',flex:.56})
    g.spray([bud,out(bud,angle,.39,.17)],.23,{form:'feather',side:side(angle),count:9,flex:.72})
  }
}

// A shorter, upright fork backfills the space between neighbouring flat sprays.
function acaciaRiser(g,crook,a,top,r){
  const sweep=a+g.pick([-1,1])*g.between(.96,1.71)
  const rise=top-crook[1]+g.between(.13,.41)
  const knee=out(crook,sweep,.46,rise*.46)
  const hinge=out(crook,sweep,.63,rise*.79)
  const crest=out(hinge,a,.25,rise*.21)
  g.branch([crook,knee,hinge,crest],r*.54,r*.14,{bark:'dark',flex:.31})
  const span=g.between(.84,1.17)
  g.cloud(crest,[span,.34,span*.79],{form:'leaf',turn:-sweep,tilt:g.spread(.15),shade:.11,flex:.62})
  for(const sign of [-1,1]){
    const angle=sweep+sign*g.between(.66,1.24)
    const elbow=out(hinge,angle,span*.51,.09)
    const tip=out(elbow,angle+sign*.21,span*.38,g.between(.14,.46))
    g.branch([hinge,elbow,tip],r*.23,.013,{bark:'dark',flex:.54})
    g.cloud(tip,[span*.68,.22,span*.51],{
      form:'leaf',turn:-angle,tilt:g.spread(.19),density:.92,shade:g.spread(.16),flex:.73
    })
    thornSprig(g,tip,angle,span*.63)
  }
}

function acaciaPad(g,base,a,reach,rise,r,elevation=.5){
  const bend=g.spread(.36)
  // Lower limbs spread before turning up. Those that leave the trunk higher
  // stay narrow and ascend first, opening windows between adjacent forks.
  const lean=g.refined?elevation-.5:0
  const sweep=g.refined?.078*Math.cos(a*2.7):0
  const bow=g.refined&&reach>1.3?.118*Math.sin(2*a+.63*rise):0
  const crook=out(base,a+bend+bow,reach*(.44-.13*lean-.6*sweep),rise*(.46+sweep+.29*lean))
  const elbow=out(base,a+sweep+bow*.81,reach*.68,rise*(.67-.27*sweep+.4*bow+.14*lean))
  const wrist=out(base,a-bend*.38+bow*.28,reach*.88,rise*(.76+.4*sweep+.31*bow+.061*lean))
  const tip=out(base,a,reach,rise)
  const start=g.refined?out(base,a+bend*.36+bow,reach*(.17-.08*lean),rise*(.195+bow*.39+.074*lean)):null
  const path=g.refined?[base,start,crook,elbow,wrist,tip]:[base,crook,elbow,wrist,tip]
  g.branch(path,r,r*.21,{bark:'dark',flex:.37})
  const n=g.refined?3:g.count(3,4)
  for(let i=0;i<n;i++){
    const angle=a+(i%2===0?-1:1)*g.between(.61,1.42)
    const fork=i===0?elbow:i===1?wrist:tip,span=g.between(.56,1.14)
    const knot=out(fork,angle,span*.56,.091)
    const end=out(knot,angle,span*.44,tip[1]-knot[1]+g.spread(.21))
    g.branch([fork,knot,end],r*.36,.019,{bark:'dark',flex:.56})
    const size=g.between(.82,1.23)
    g.cloud(end,[size,g.between(.29,.42),size*g.between(.61,.89)],{
      form:'leaf',turn:-angle,tilt:g.spread(.16),density:1.09,shade:g.spread(.21),flex:.69
    })
    for(const sign of [-1,1])thornSprig(g,end,angle+sign*g.between(.19,.88),size)
    if(i<2){
      const twig=out(knot,angle+.85,.41,-.09),bud=out(twig,angle,.35,.27)
      g.branch([knot,twig,bud],.032,.009,{bark:'dark',flex:.63})
      g.branch([twig,out(twig,angle+.81,.12,-.15)],.022,.003,{bark:'pale',flex:.61})
      g.cloud(bud,[.56,.19,.41],{form:'leaf',tilt:.16,turn:-angle,density:.9,shade:-.19,flex:.71})
      g.spray([bud,out(bud,angle,.56,-.11)],.26,{form:'feather',side:side(angle),count:11,flex:.8})
    }
  }
  if(reach>1.3){
    acaciaRiser(g,crook,a,tip[1],r)
    thornFork(g,elbow,a+g.pick([-1,1])*1.1,r)
    if(g.refined&&Math.cos(a*4)<.37){
      // The short fork reaches the lower edge of the parasol on the convex
      // side of the main limb. Keep a window of sky between the two curves.
      const angle=a+(bend>0?-.64:.64)
      const knee=out(crook,angle,reach*.261,(tip[1]-crook[1]-.37)*.295)
      const spur=out(knee,angle-.18,reach*.19,tip[1]-knee[1]-.61)
      const last=out(spur,angle,reach*.19,.24)
      g.branch([crook,knee,spur,last],r*.49,.017,{bark:'dark',flex:.44})
      g.cloud(last,[.68,.22,.52],{form:'leaf',tilt:.123,turn:-angle,shade:-.24,flex:.66})
      g.spray([spur,last,out(last,angle,.59,.19)],.27,{
        form:'feather',side:side(angle),count:11,flex:.73,shade:-.138
      })
    }
  }
  return {elbow,tip}
}

// Fill each interval between the long ribs with a subordinate, flatter
// spray. Keep its extremity short of the scalloped outline of the crown.
function umbrella(g,arms,top,fork,crown){
  for(let i=0;i<arms.length;i++){
    const {elbow,tip}=arms[i],other=arms[(i+1)%arms.length].tip
    const bridge=along(tip,other,g.between(.43,.64))
    const a=Math.atan2(other[2]-tip[2],other[0]-tip[0])
    const end=out(bridge,a,.017,g.between(-.21,.085))
    const node=out(along(elbow,end,.61),a,.02,-.18,.19)
    const width=Math.min(1.28,.45*Math.hypot(tip[0]-other[0],tip[2]-other[2]))
    g.branch([elbow,node,end],.057,.018,{bark:'dark',flex:.46})
    g.cloud(end,[width,.33,width*.68],{form:'leaf',tilt:g.spread(.12),turn:-a,shade:-.083,flex:.69})
    const fan=out(node,a,0,.146,.15)
    g.cloud(fan,[width*.91,.269,.79],{form:'leaf',turn:-a,tilt:-.14,shade:-.23,flex:.6,density:.87})
    const edge=out(end,a-1.42,.65,.04)
    g.spray([end,edge,out(edge,a-1.42,.32,-.13)],.33,{
      form:'feather',side:side(a-1.42),count:11,flex:.78,shade:-.17
    })
    // Inside the rim, ascending secondary limbs knit together the low
    // branches and the leader. A staggered height leaves the outline airy.
    const turn=Math.atan2(end[2]-top[2],end[0]-top[0])
    const origin=along(top,fork,.47+.19*Math.cos(turn))
    const hinge=out(along(origin,end,.31),turn,.037,.27,.15*Math.sin(2*a))
    const shoulder=out(along(crown,end,.54+.093*Math.sin(3*turn)),turn,.039,.061*Math.sin(5*a))
    g.branch([origin,hinge,shoulder],.062,.018,{bark:'dark',flex:.41})
    g.cloud(shoulder,[.97,.311,.74],{
      form:'leaf',turn:-turn,tilt:.081*Math.cos(a*2),shade:.094*Math.sin(turn*3)-.067,density:.9,flex:.62
    })
  }
}

export function acacia(g){
  const {stage}=g,a=heading(g),r=.19+stage*.061+g.spread(.023)
  const lean=g.between(.51,1.26),h=g.between(4.09,4.78)
  const foot=[0,.19,0],knot=out(foot,a,lean*.16,.71,.097)
  const fork=out(foot,a,lean*.68,h*.35),crook=out(foot,a,lean*.54,h*.54,.16)
  const top=out(foot,a,lean,h*.71,.04)
  g.branch([[0,-.09,0],foot,knot,fork,crook,top],r,r*.46,{bark:'dark',flex:.15,flare:.58})
  roots(g,foot,r,6+stage)
  const n=g.count(4,5)+stage,start=g.random()*TAU,span=g.between(2.16,2.78)+stage*.37
  const slope=g.spread(.32),arms=[]
  for(let i=0;i<n;i++){
    const angle=start+TAU*i/n+g.spread(.19),run=span*g.between(.81,1.15)
    const height=i%2===0?g.between(.02,.34):g.between(.63,1)
    const elevation=g.refined?.67*height+.33*((i*.618)%1):height
    const from=along(fork,crook,elevation)
    const level=h+slope*Math.cos(angle-a)+g.spread(.28)
    const width=r*g.between(.48,.63)*(g.refined?1-.19*elevation:1)
    arms.push(acaciaPad(g,from,angle,run,level-from[1],width,elevation))
  }
  acaciaPad(g,top,a+Math.PI,g.between(.37,.73),h+.59-top[1],r*.48)
  const crown=out(top,a,.31,h+.71-top[1],.21)
  const upper=out(top,a-.42,.13,(crown[1]-top[1])*.57)
  g.branch([top,upper,crown],r*.37,.044,{bark:'dark',flex:.32})
  g.cloud(crown,[1.04,.36,.95],{form:'leaf',turn:-a,tilt:g.spread(.08),shade:.19,flex:.67})
  if(g.refined)umbrella(g,arms,top,upper,crown)
}
