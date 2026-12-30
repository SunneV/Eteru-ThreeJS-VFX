import {along,direction,GOLDEN,heading,out,side,TAU,up} from './growth.js'
import {spear} from './fronds.js'

function plantainLeaf(g,base,a,length,pitch,bend,shade){
  const step=length/7,curve=g.spread(.143),path=[base]
  for(let i=0;i<7;i++){
    const t=(i+.5)/7,angle=a+curve*t,elevation=pitch-bend*t**1.46
    path.push(out(path[i],angle,step*Math.cos(elevation),step*Math.sin(elevation)))
  }
  g.branch(path.slice(0,3),length*.026,length*.013,{bark:'green',flex:.46})
  const width=length*g.between(.31,.41)
  g.spray(path.slice(2),width,{
    form:'blade',count:g.count(13,19),side:side(a+curve*.61,pitch-bend*.42,g.spread(.57)),
    flex:g.between(.83,.99),shade,...(g.refined?{musa:Math.max(.09,1.31-.78*pitch)}:null)
  })
  if(!g.refined&&pitch<.89&&length>2){
    const sign=g.pick([-1,1]),angle=a+sign*1.32
    for(let i=0;i<2;i++){
      const start=path[4+i]
      const edge=out(start,angle,width*.48,-.028)
      const tail=out(edge,angle,width*.11,g.between(-.41,-.26))
      g.spray([start,edge,tail],width*.11,{
        form:'strap',side:side(angle),count:7,flex:.98,shade:shade-.05
      })
    }
  }
}

function bananaHand(g,base,a,rank){
  const count=g.count(6,8),color=['#e9cc38','#dec938','#b1bc2c','#a0b32a','#849938'][rank]
  for(let i=0;i<count;i++){
    const angle=a+i*TAU/count+g.spread(.063)
    const knee=out(base,angle,.177,.024)
    const tip=out(knee,angle,.109,g.between(.14,.21))
    const lower=along(base,knee,.62),upper=along(knee,tip,.45)
    g.branch([base,lower,knee,upper,tip],.037,.018,{bark:'green',flex:.37})
    g.accent(lower,.056,{form:'fruit',color,axis:direction(angle,.13),aspect:2.11,flex:.37})
    const tint=g.refined&&i%3===0?['#f5da52','#f2d854','#ccd34b','#a1b841','#8aa33a'][rank]:color
    g.accent(upper,.051,{form:'fruit',color:tint,axis:direction(angle,1.02),aspect:2.41,flex:.37})
    g.accent(tip,.018,{form:'bud',axis:direction(angle,1.18),color:'#6e3d25',flex:.37})
  }
}

function bananaHeart(g,seat,a){
  const arch=out(seat,a,.51,.21),hook=out(seat,a,g.refined?1.09:.91,-.091)
  const n=g.count(3,5),first=out(hook,a,.12,-.33)
  const hands=Array.from({length:n},(_,i)=>out(first,a,.018*i,-.206*i))
  const bud=up(hands.at(-1),-.48)
  g.branch([seat,arch,hook,first],.08,.056,{bark:'green',flex:.28})
  g.branch([...hands,bud],.056,.026,{bark:'green',flex:.36})
  hands.forEach((base,i)=>bananaHand(g,base,a+i*GOLDEN,i))
  g.accent(bud,.153,{form:'bud',color:'#982653',aspect:2.04,axis:[0,-1,0],flex:.49})
  for(let i=0;i<6;i++){
    const angle=a+i*GOLDEN
    const fold=out(bud,angle,.14,.12),tip=out(fold,angle,.14,g.between(-.18,.06))
    g.spray([bud,fold,tip],.159,{form:'strap',color:i%2?'#d5526b':'#c03e5a',side:side(angle),count:6,flex:.69})
    g.accent(fold,.046,{form:'flower',axis:direction(angle,.24),color:'#ffd764',flex:.69})
  }
}

function bananaStem(g,base,a,h,r,main){
  const foot=up(base,.22),lean=g.between(.28,.61)
  const skirt=out(foot,a,lean*.71,h*.68)
  const seat=out(foot,a,lean,h),heart=out(seat,a,.09,h*.18)
  const relief=g.refined?{profile:[r,r*.97,r*.843,r*.67,r*.49]}:null
  g.branch([base,foot,skirt,seat,heart],r,r*.49,{bark:'green',flex:.29,flare:.28,...relief})
  // Old leaf bases split away from the sheathed pseudostem.
  const n=main?5:3
  for(let i=0;i<n;i++){
    const angle=a+i*GOLDEN,hinge=out(skirt,angle,r*1.04,r*.6)
    const end=out(hinge,angle,r*g.between(.4,1.47),-h*g.between(.24,.56))
    const curl=out(along(hinge,end,.58),angle+.74,r*.43,.08)
    g.spray(g.refined?[skirt,hinge,curl,end]:[skirt,hinge,end],r*.72,{
      form:'strap',side:side(angle),color:g.pick(['#a8703e','#b79545','#79842f']),count:9,flex:.7
    })
  }
  const span=main?g.between(2.59,3.04):g.between(1.19,1.83)
  const blades=main?g.count(9,11)+g.stage:g.count(5,7)
  for(let i=0;i<blades;i++){
    const t=i/(blades-1),angle=a+i*GOLDEN+g.spread(.13)
    const length=span*g.between(.86,1.12)*(1-.19*t**3)
    const launch=(main?.48:.73)+t*(main?1.05:.79)
    plantainLeaf(g,along(seat,heart,t),angle,length,launch,2.14-1.32*t+g.spread(.21),.34*t-.19)
  }
  spear(g,heart,a,span*.72,span*.066)
  if(main&&g.stage){
    const fruitAngle=Math.PI*.5-Math.sign(Math.cos(a))*g.between(.65,.94)
    bananaHeart(g,seat,fruitAngle)
    return fruitAngle
  }
  return a
}

export function banana(g){
  const {stage}=g,a=heading(g),h=g.between(2.29,2.72)+stage*.16
  const fruitAngle=bananaStem(g,[0,-.091,0],a,h,.21+.045*stage,true)
  const pups=g.count(1,2)+stage
  for(let i=0;i<pups;i++){
    // Let the largest sucker grow into the light opposite the fruit stalk.
    const angle=fruitAngle+Math.PI+[0,1.08,-1.16,1.91][i]+g.spread(.21)
    const base=out([0,-.084,0],angle,g.between(.39,.81))
    bananaStem(g,base,angle,i===0?g.between(1.51,1.86):g.between(.84,1.32),g.between(.101,.163),false)
  }
}

function bambooSprig(g,base,a,length,pitch){
  const bend=out(base,a,length*.42,length*pitch*.6)
  const joint=out(base,a,length*.82,length*pitch,g.spread(.103))
  const end=out(joint,a,length*.49,length*g.between(-.21,.19))
  g.branch([base,bend,joint,end],.028,.007,{bark:'green',flex:.68})
  g.spray([bend,joint,end,out(end,a,.36,-.21)],.43,{
    form:'lance',side:side(a,pitch,g.spread(.54)),count:13,flex:.95,shade:g.spread(.15)-.07,
    ...(g.refined?{form:'blade',pinnae:'bamboo',count:6}:null)
  })
  for(const sign of [-1,1]){
    const angle=a+sign*g.between(.51,1.16)
    const fork=sign===1?joint:bend
    const shoulder=out(fork,angle,.31,.17)
    const tip=out(shoulder,angle,g.between(.21,g.refined?.406:.53),g.between(-.23,.14))
    g.branch([fork,shoulder,tip],.017,.005,{bark:'green',flex:.74})
    const curl=out(tip,angle,.21,g.between(-.24,-.11))
    g.spray([fork,shoulder,tip,curl],.38,{
      form:'lance',side:side(angle,.19,g.spread(.64)),count:11,flex:.98,shade:g.spread(.15)-.11,
      ...(g.refined?{form:'blade',pinnae:'bamboo',count:5}:null)
    })
    if(sign===-1){
      const twig=out(shoulder,angle-.66,.41,.19)
      g.spray([shoulder,twig,out(twig,angle-.66,.24,-.03)],.28,
        {form:'lance',side:side(angle-.66),count:8,flex:.89,shade:-.08})
    }
  }
  if(g.random()<.76){
    g.cloud(joint,[.54,.192,.29],{
      form:'lance',turn:-a,tilt:pitch*.56,shade:g.spread(.13)-.09,density:.78,flex:.87
    })
  }
}

function culm(g,base,a,h,lean,r){
  const rings=g.count(10,13)+g.stage
  const bow=g.spread(.36)
  const point=t=>out(base,a,lean*(.54*t+.46*t*t),h*t*(g.refined?1.21-.21*t:1),bow*Math.sin(Math.PI*t))
  const path=Array.from({length:7},(_,i)=>point(i/6))
  g.branch(path,r,r*.29,{bark:'bamboo',rings,flex:.59,flare:.17})
  const first=g.count(4,6),n=g.count(5,6),start=a+g.spread(.24)
  for(let i=0;i<n;i++){
    const node=Math.round(first+(rings-1-first)*i/(n-1))
    const angle=start+i*Math.PI+g.spread(.68)
    const length=g.between(.62,1.14)*(1-.47*i/n)*(g.refined?.87-.095*Math.cos(angle-a):1)
    bambooSprig(g,point(node/rings),angle,length,.22+.39*i/n+g.spread(.17))
    if(g.refined&&i<(g.stage===2?1:2)){
      const start=point(node/rings),knee=out(start,angle+.47,r,.14)
      const curl=out(knee,angle+.71,.16,.13),tip=out(curl,angle+.59,.15,-.06)
      g.spray([start,knee,curl,tip],r*1.3,{form:'strap',color:'#b48e42',side:side(angle),count:7,flex:.58})
    }
  }
  const top=path.at(-1),knee=out(top,a,.12,.33),tip=out(knee,a,.24,.28)
  g.branch([top,knee,tip],r*.29,.007,{bark:'green',flex:.77})
  const crown=g.refined?{form:'blade',pinnae:'bamboo',count:6}:{form:'lance',count:13}
  g.spray([top,knee,tip,out(tip,a,.24,.08)],.39,{...crown,side:side(a),flex:.98,shade:.08})
  for(const sign of [-1,1]){
    const angle=a+sign*1.24
    g.spray([top,out(top,angle,.28,.26),out(top,angle,.57,.21)],.31,
      {form:'lance',side:side(angle),count:9,flex:.91,shade:-.05,
        ...(g.refined?{form:'blade',pinnae:'bamboo',count:4}:null)})
  }
}

export function bamboo(g){
  const {stage}=g,n=g.count(3,4)+stage*2,a=heading(g)
  const height=g.between(5.56,6.53)+stage*.25,spread=g.between(.53,1.25)
  culm(g,[0,-.094,0],a,height,g.between(.11,.69),.087+.016*stage)
  for(let i=1;i<n;i++){
    const angle=a+i*GOLDEN+g.spread(.11)
    const base=out([0,-.09,0],angle,g.between(.34,.91))
    const age=1-i/n,h=height*(.51+.51*age)+g.spread(.32)
    culm(g,base,angle,h,spread*g.between(.64,g.refined?1.03:1.21),.047+age*.053)
  }
  for(let i=0;i<stage+1;i++){
    const angle=a+Math.PI+i*GOLDEN,base=out([0,-.067,0],angle,g.between(.69,1.13))
    const top=out(base,angle,.14,g.between(.67,1.32))
    g.branch([base,top],.106,.02,{bark:'bamboo',rings:5,flex:.18})
    for(let j=1;j<=4;j++)spear(g,along(base,top,j*.18),angle+j*GOLDEN,.36,.13)
  }
}
