import {along,direction,GOLDEN,heading,out,roots,side,TAU} from './growth.js'

// The bole flows down into fluted buttresses, each ending in a crooked toe.
function buttresses(g,waist,foot,r){
  const turn=g.random()*TAU,n=g.count(5,7)+g.stage
  for(let i=0;i<n;i++){
    const a=turn+i*TAU/n+g.spread(.16),bend=g.spread(.32)
    const hip=out(foot,a,r*.99,g.between(.64,1.09))
    const knee=out(foot,a+bend*.4,r*1.14,.084)
    const toe=out(foot,a+bend,r*g.between(1.63,2.1),-.29)
    g.branch([waist,hip,knee,toe],r*.41,r*.044,{bark:'root',flex:0,bulge:.17})
  }
}

function baobabFruit(g,from,a){
  const hook=out(from,a,.21,-.064)
  const tip=out(hook,a,.034,-g.between(.36,.86))
  g.branch([from,hook,tip],.022,.01,{bark:'green',flex:.68})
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
  const elbow=out(base,a+bend,run*.55,rise*.23)
  const wrist=out(base,a,run*.73,rise*.68)
  const joint=out(base,a-bend*.42,run,rise)
  const knuckle=out(base,a+bend*.84,run*.71,rise*.42)
  g.branch([base,elbow,knuckle,wrist,joint],r,r*.32,{bark:'bark',bulge:.08,flex:.17})
  const n=g.count(2,3)
  for(let i=0;i<n;i++){
    const angle=a+(i-(n-1)*.5)*1.36+g.spread(.23)
    const from=i?joint:wrist,reach=g.between(.68,1.34)
    const hook=out(from,angle,reach*.58,g.between(.12,.38))
    const split=out(hook,angle+g.spread(.44),.13,g.between(.26,.64))
    const bud=out(split,angle,reach*.4,g.between(.11,.45))
    g.branch([from,hook,split,bud],r*.38,r*.096,{bark:'bark',flex:.37})
    const size=g.between(.61,.96)
    g.cloud(bud,[size,size*.47,size*.74],{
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
  g.branch([[0,-.17,0],foot,waist,shoulder,head],r,r*.68,
    {bulge:.25+stage*.06,flare:.31,flex:.045})
  buttresses(g,waist,foot,r)
  const n=g.count(4,5)+stage,turn=g.random()*TAU,span=[1.43,1.93,2.27][stage]+g.spread(.16)
  for(let i=0;i<n;i++){
    const angle=turn+i*TAU/n+g.spread(.24)
    const from=along(shoulder,head,g.between(.02,.93))
    baobabArm(g,from,angle,r*g.between(.26,.39),span*g.between(.79,1.15),g.between(1.29,2.14))
  }
  baobabArm(g,head,turn+GOLDEN,r*.37,span*.37,g.between(1.89,2.61))
}

function thornSprig(g,base,a,size){
  const joint=out(base,a,.68*size,.17),tip=out(joint,a,.31*size,g.spread(.16))
  g.spray([base,joint,tip],.232,{form:'feather',side:side(a,.12,.43),count:13,flex:.76,shade:-.127})
  if(g.random()<.65){
    const flower=out(joint,a,.11,.14)
    g.branch([joint,flower],.014,.007,{bark:'green',flex:.66})
    g.accent(flower,.071,{form:'flower',axis:direction(a,.96),color:'#f9db76',flex:.68})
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

function acaciaPad(g,base,a,reach,rise,r){
  const bend=g.spread(.36)
  const crook=out(base,a+bend,reach*.44,rise*.46)
  const elbow=out(base,a,reach*.68,rise*.67)
  const wrist=out(base,a-bend*.38,reach*.88,rise*.76)
  const tip=out(base,a,reach,rise)
  g.branch([base,crook,elbow,wrist,tip],r,r*.21,{bark:'dark',flex:.37})
  const n=g.count(3,4)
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
  const slope=g.spread(.32)
  for(let i=0;i<n;i++){
    const angle=start+TAU*i/n+g.spread(.19),run=span*g.between(.81,1.15)
    const from=along(fork,crook,i%2===0?g.between(.02,.34):g.between(.63,1))
    const level=h+slope*Math.cos(angle-a)+g.spread(.28)
    acaciaPad(g,from,angle,run,level-from[1],r*g.between(.48,.63))
  }
  acaciaPad(g,top,a+Math.PI,g.between(.37,.73),h+.59-top[1],r*.48)
  const crown=out(top,a,.31,h+.71-top[1],.21)
  g.branch([top,out(top,a-.42,.13,(crown[1]-top[1])*.57),crown],r*.37,.044,{bark:'dark',flex:.32})
  g.cloud(crown,[1.04,.36,.95],{form:'leaf',turn:-a,tilt:g.spread(.08),shade:.19,flex:.67})
}
