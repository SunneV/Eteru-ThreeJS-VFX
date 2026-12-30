import {along,direction,GOLDEN,heading,out,roots,side,TAU,up} from './growth.js'

function pineBough(g,origin,a,run,tier){
  const sag=run*(.13-.16*tier)+g.spread(.071)+.078*Math.cos(4*a)*(1-tier)
  const elbow=out(origin,a,run*.32,-sag*.71,.069*Math.cos(a*3))
  const fan=out(origin,a,run*.69,-sag,g.spread(.12))
  const tip=out(origin,a,run,.091+tier*.13+.14*Math.sin(a+5*tier))
  const bud=out(tip,a,.19+.061*Math.cos(3*a),.21+.068*Math.sin(5*a),.064*Math.sin(a))
  g.branch([origin,elbow,fan,tip],.034+run*.019,.007,{bark:'dark',flex:.46})
  g.spray([origin,elbow,fan,tip,bud],.32+run*.16,{
    form:'needle',side:side(a),count:21,flex:.66,shade:tier*.29+.046
  })
  const pad=along(elbow,fan,.62)
  g.cloud(pad,[run*.392,.174+.058*run,run*(.158+.078*tier)],{
    form:'needle',turn:-a,tilt:g.spread(.11),density:.91,shade:tier*.18-.13,flex:.61
  })
  for(const sign of [-1,1]){
    const angle=a+g.between(.68,1.22)*sign,reach=run*g.between(.29,.44)
    const drop=out(fan,angle,reach*.52,g.between(-.14,.02))
    const flick=out(drop,angle,reach*(.46+.12*Math.sin(2*a)),.19+.08*Math.sin(5*angle))
    g.branch([fan,drop,flick],.022,.007,{bark:'dark',flex:.57})
    g.spray([fan,drop,flick,out(flick,angle,.11,.08)],.24+run*.08,
      {form:'needle',count:12,side:side(angle),flex:.83})
    if(tier>.73||sign===1){
      const padWidth=.117+reach*.16
      g.cloud(drop,[.15+reach*.4,.14+reach*.09,padWidth],{
        form:'needle',turn:-angle,tilt:g.between(.08,.31),density:.93,shade:tier*.31-.11,flex:.74
      })
    }
    if(tier<.86){
      const hanging=out(elbow,angle,reach*.79,g.between(-.21,-.11)*(1.54-.68*tier))
      const point=out(hanging,angle,reach*.41,.087)
      if(sign===-1)g.branch([elbow,hanging,point],.023,.008,{bark:'dark',flex:.53})
      g.spray([elbow,hanging,point],.23+run*.082,
        {form:'needle',count:13,side:side(angle),flex:.78,shade:-.12})
    }
  }
  if(g.stage&&tier>.46&&g.random()<.23){
    g.accent(fan,.122,{form:'cone',aspect:1.26,color:'#a77b32',axis:direction(a,1.39),flex:.56})
  }
}

export function araucaria(g){
  const {stage}=g,h=g.between(6.78,7.63)+stage*.31
  const r=.139+.047*stage+g.spread(.013),a=heading(g)
  const foot=[0,.17,0],low=out([0,h*(.141+stage*.064),0],a,.079)
  const high=out([0,h*.926,0],a,g.between(.18,.46),g.spread(.19))
  const leader=out(high,a,.071,h-high[1])
  g.branch([[0,-.09,0],foot,low,high,leader],r,.032,{bark:'bark',flex:.31,flare:.43})
  roots(g,foot,r,6)
  const tiers=g.count(6,7)+stage,turn=g.random()*TAU,radius=g.between(2.07,2.51)+stage*.14
  for(let i=0;i<tiers;i++){
    const gap=i>0&&i<tiers-1?g.spread(.124):0
    const u=(i+gap)/(tiers-1),t=1-(1-u)**1.065
    const base=along(low,high,t)
    const span=radius*(.28+.72*(1-t)**.74)*g.between(.92,1.08)*(i===0?.98:1)
    const n=g.count(4,5)
    for(let j=0;j<n;j++){
      // Vary the gaps and reach of adjacent whorls to keep the outer sprays
      // separate in plan view, while the central leader stays full.
      const axis=turn+i*GOLDEN+j*TAU/n+g.spread(.12)
      const lobe=4*(axis-turn)+.29*i
      const angle=axis-.129*Math.sin(lobe)*(1-t)
      const extension=1+.13*Math.cos(lobe)*(1-t)
      const shift=.084*Math.sin(angle*2.7+.3*i)*(1-.43*t)
      pineBough(g,up(base,g.spread(.042)+shift),angle,span*g.between(.86,1.11)*extension,t)
    }
    if(i>0&&i<tiers-1){
      const a=turn+i*GOLDEN+.73,origin=up(base,.109)
      const sideBud=out(origin,a,span*.36,.13),tip=out(sideBud,a+.15,span*.17,.14)
      g.branch([origin,sideBud,tip],.034,.009,{bark:'dark',flex:.46})
      g.spray([origin,sideBud,tip],.36,{form:'needle',side:side(a),count:11,flex:.68,shade:-.098})
      g.cloud(sideBud,[.47,.226,.36],{form:'needle',turn:-a,tilt:.14,density:.87,shade:-.16,flex:.57})
      const hanging=out(origin,a+2.53,.39,-.138),end=out(hanging,a+2.89,.32,.11)
      g.spray([origin,hanging,end],.38,{form:'needle',side:side(a+2.53),count:15,flex:.71,shade:-.14})
      g.cloud(hanging,[.43,.262,.312],{form:'needle',turn:-a-2.53,tilt:-.187,density:.84,shade:-.13,flex:.61})
    }
  }
  g.spray([high,leader,up(leader,.39)],.33,{form:'needle',count:15,flex:.79,shade:.19})
  g.cloud(leader,[.24,.39,.24],{form:'needle',density:1.12,shade:.17,flex:.73})
  for(let i=0;i<4;i++){
    const angle=turn+i*TAU/4
    g.spray([leader,out(leader,angle,.28,.18)],.14,{form:'needle',count:7,side:side(angle),flex:.82})
  }
}

function dragonBloom(g,base,a,r){
  const stalk=out(base,a,.57*r,.69*r),tip=out(stalk,a,.32*r,.42*r)
  g.branch([base,stalk,tip],.032,.012,{bark:'green',flex:.58})
  g.spray([stalk,tip],.24,{form:'bloom',count:9,color:'#ebba53',flex:.74})
  for(let i=0;i<3;i++){
    const angle=a+GOLDEN*i
    const fork=along(stalk,tip,.29*i)
    const bud=out(fork,angle,.15,.13)
    g.branch([fork,bud],.017,.006,{bark:'green',flex:.66})
    g.accent(bud,.056,{form:'fruit',color:'#dc7026',flex:.74})
    g.accent(fork,.044,{form:'flower',color:'#fff4bb',axis:direction(angle,.79),flex:.66})
  }
}

// The outer swords bend under their weight. A short central tuft hides the leaf bases.
function rosette(g,{base,a,r},budget){
  const n=g.count(budget-1,budget),turn=a+g.spread(.83)
  const lean=g.between(.11,.31),spread=g.between(.49,.84)
  g.cloud(up(base,r*.21),[r*.23,r*.37,r*.22],{
    form:'lance',turn:-a,tilt:g.spread(.26),density:.82,flex:.45,shade:-.14
  })
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=turn+i*GOLDEN+g.spread(.113)
    const facing=Math.cos(angle-a)
    const pitch=-.58+t*2.08+g.spread(.19)-lean*facing
    const length=r*g.between(.93,1.34)*(1+.12*facing)
    const droop=spread*(1-.79*t)
    const outer=(1-t)**2,arch=pitch+droop*1.24
    const color=i===0&&Math.cos(a*4)>.12?'#825632':null
    const reach=length*(1.19-.28*t*t+.076*Math.sin(angle*2))*(color?.54:1)
    const heel=out(base,angle,Math.cos(arch)*reach*.26,Math.sin(arch)*reach*.26)
    const knee=out(heel,angle,Math.cos(pitch)*reach*.36,Math.sin(pitch)*reach*.36,g.spread(.066))
    const endPitch=pitch-.77*outer
    const end=out(knee,angle,Math.cos(endPitch)*reach*.38,Math.sin(endPitch)*reach*.38,g.spread(.092))
    g.spray([base,heel,knee,end],length*g.between(.116,.178)*(color?.64:1),{
      form:'strap',sword:true,side:side(angle,arch,g.spread(.66)),color,count:8,
      twin:color?0:.19+.09*Math.sin(3*angle),shade:.29*t-.098+.083*Math.cos(a),flex:g.between(.54,.83)
    })
  }
  for(let i=0;i<6;i++){
    const angle=turn+.74+i*GOLDEN,reach=r*g.between(.46,.93)
    const lift=r*(.32+.115*i)
    g.branch([base,out(base,angle,reach*.43,lift*.72),out(base,angle,reach,lift)],
      .039,.005,{bark:'green',flex:.62})
  }
  if(g.stage&&g.random()<.47)dragonBloom(g,base,a,r)
}

function dragonFork(g,heads,from,a,run,rise,r,back){
  const knee=out(from,a,run*.49,rise*.38)
  const elbow=out(from,a,run*.82,rise*.62,g.spread(.19))
  const joint=out(from,a,run,rise)
  const profile=[r,r*.89,r*.71,r*.68]
  g.branch([from,knee,elbow,joint],r,r*.68,{bark:'bark',bulge:.11,flex:.115,profile})
  if(g.stage===0){
    heads.push({base:joint,a,r:g.between(1.14,1.36)})
    return
  }
  const span=g.between(.51,.89)
  for(const sign of [-1,1]){
    const angle=a+sign*g.between(.77,1.33)
    const hook=out(joint,angle,span*g.between(.51,.91),g.between(.23,.44))
    const tip=out(hook,angle+g.spread(.35),span*.56,g.between(.28,.61))
    g.branch([joint,hook,tip],r*.59,r*.42,{bark:'bark',bulge:.16,flex:.22})
    heads.push({base:tip,a:angle,r:g.between(1.17,1.48)*(.93+.16*Math.cos(angle*3))})
  }
  if(back){
    const angle=a+g.pick([-1,1])*2.46
    const shoulder=out(elbow,angle,.41,.72)
    const crest=out(shoulder,angle-.19,.28,g.between(.62,.95))
    g.branch([elbow,shoulder,crest],r*.63,r*.38,{bark:'bark',flex:.21})
    heads.push({base:crest,a:angle,r:g.between(1.02,1.31)})
  }
}

export function dragonTree(g){
  const {stage}=g,a=heading(g),h=g.between(1.89,2.37)+stage*.28
  const r=[.325,.521,.69][stage]+g.spread(.038)
  const foot=[0,.24,0],crook=out([0,h*.51,0],a,.23)
  const shoulder=out([0,h*.84,0],a,.18,.07),head=out([0,h,0],a,g.between(.08,.38))
  g.branch([[0,-.12,0],foot,crook,shoulder,head],r,r*.73,{flex:.08,flare:.47,bulge:.13})
  roots(g,foot,r*.71,7+stage)
  const heads=[],n=g.count(3,4)+stage,turn=g.random()*TAU,span=[1.11,1.39,1.77][stage]+g.spread(.17)
  for(let i=0;i<n;i++){
    const angle=turn+i*TAU/n+g.spread(.19),from=along(shoulder,head,g.random())
    dragonFork(g,heads,from,angle,span*g.between(.88,1.13)*1.16,
      g.between(1.23,1.72)+.24*Math.cos(angle),r*g.between(.38,.49),i%2===0)
  }
  dragonFork(g,heads,head,turn+GOLDEN,.29,g.between(1.76,2.09),r*.45,false)
  // Reserve one spray per rosette for its flower stalk.
  const budget=Math.min(23,Math.floor(240/heads.length)-1)
  for(const head of heads)rosette(g,head,budget)
}
