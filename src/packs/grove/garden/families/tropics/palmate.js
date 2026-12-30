import {along,GOLDEN,heading,out,roots,side,TAU,up} from './growth.js'
import {fan,heels,panicle,spear} from './fronds.js'

function skirt(g,seat,start){
  const n=g.count(17,21)+g.stage*5,span=[.86,1.58,2.24][g.stage]+g.spread(.14)
  const straw=['#986039','#79452a','#b98549','#c99d5c','#8e5632']
  for(let i=0;i<n;i++){
    const a=start+i*GOLDEN+g.spread(.092),layer=i/n
    const radius=.32+layer*.34+g.spread(.078)
    const length=span*(1-.46*layer)*g.between(.81,1.2)*(.91+.14*Math.cos(a-start))
    const fold=out(seat,a,radius,-.16*length)
    const edge=out(seat,a,radius+.088,-.61*length)
    const tip=out(seat,a,radius+g.spread(.18),-length,g.spread(.14))
    g.branch([seat,fold],.058,.032,{bark:'dark',flex:.21})
    const color=g.pick(straw)
    g.spray([fold,edge,tip],g.between(.22,.38),{
      form:'strap',side:side(a,-1.42,g.spread(.4)),flex:.66,count:8,color
    })
    if(i%2===0){
      const torn=out(tip,a,.04,-g.between(.1,.33),.13)
      g.spray([edge,torn],.081,{form:'strap',side:side(a),flex:.86,count:6,color})
    }
  }
}

export function washingtonia(g){
  const {stage}=g,a=heading(g),lean=g.between(.19,.86)
  const h=[3.04,6.51,7.23][stage]+g.spread(.41),r=.184+stage*.032+g.spread(.015)
  const foot=[0,.23,0],seat=out([0,h,0],a,lean),heart=out(seat,a,.041,.44)
  g.branch([[0,-.08,0],foot,out(foot,a,lean*.46,h*.3,.12),out(foot,a,lean*.78,h*.61,-.012),seat],
    r,.133,{bark:'palm',rings:Math.round(h*4.3),flex:.39,flare:.65})
  g.branch([seat,heart],.191,.157,{bark:'bark',flex:.4})
  roots(g,foot,r,6)
  const start=g.random()*TAU,n=g.count(18,21)+3*stage
  skirt(g,seat,start)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=start+i*GOLDEN+g.spread(.11)
    const blade=g.between(.87,1.13)
    fan(g,along(seat,heart,t),angle,g.between(.64,1.02),blade,-.52+t*1.99+g.spread(.13),blade*1.84,
      {drape:.33,unfold:.39*(1-t),shade:t*.39-.18,count:g.count(15,21),flex:.9,bark:'green'})
  }
  spear(g,heart,start,1.16,.129)
  if(stage){
    for(let i=0;i<stage+1;i++)panicle(g,seat,start+i*GOLDEN,g.between(.91,1.23),1.16,'#e1c887')
  }
}

function openFans(g,seat,heart,start){
  const {stage}=g,n=g.count(18,21)+stage*4,reach=g.between(1.09,1.34)
  for(let i=0;i<n;i++){
    const angle=start+i*GOLDEN+g.spread(.11),t=i/(n-1)
    const blade=reach*g.between(.94,1.1),stalk=reach*g.between(.7,.97)
    // Keep the rolled outer edge of a juvenile fan clear of the ground.
    const pitch=(stage?-.53:-.11)+t*(stage?2.03:1.61)+g.spread(.091)
    const unfold=.72*Math.sin(Math.PI*t)
    fan(g,along(seat,heart,t),angle,stalk,blade,pitch,blade*g.between(1.8,1.96),
      {drape:g.between(.087,.36),unfold,count:g.count(24,29),shade:t*.36-.16,flex:.58,bark:'silver'})
  }
  // Shorter overlapping leaves fill the gap where old fans start to turn down.
  for(let i=0;i<6+stage;i++){
    const blade=reach*g.between(.75,.88),angle=start+.72+i*GOLDEN
    const unfold=i<3?-.97:.64
    fan(g,along(seat,heart,.21+.042*i),angle,reach*.51,blade,g.between(.1,.25),blade*1.93,
      {drape:.09,unfold,count:18,shade:-.083,flex:.61,bark:'silver'})
  }
}

function silverFans(g,seat,heart,start){
  const n=g.count(17,19)+g.stage*3,reach=g.between(1.26,1.43)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=start+i*GOLDEN+g.spread(.13)
    const arch=Math.sin(t*Math.PI),pitch=(g.stage?-.26:.2)*(1-t)+1.19*t+g.spread(.105)
    const blade=reach*g.between(.96,1.13)*(1-.18*t**4)
    const stalk=reach*g.between(.78,1.08)*(.91+.19*arch)
    fan(g,along(seat,heart,t),angle,stalk,blade,pitch,blade*1.94,{
      aperture:g.between(1.53,1.86),unfold:.2+.33*arch+g.spread(.16),bark:'silver',
      drape:.12+.31*(1-t)+g.spread(.075),shade:.36*t-.02,count:g.count(19,25),flex:.62
    })
  }
  // Older leaf bases hold a low ruff of blades facing out and down.
  for(let i=0;i<5;i++){
    const angle=start+(i+.66)*TAU/5+g.spread(.15),blade=reach*g.between(.73,.88)
    const pitch=g.stage?g.between(-.06,.22):.38
    fan(g,along(seat,heart,.16+.05*i),angle,.57*reach,blade,pitch,blade*1.95,{
      aperture:g.between(1.48,1.74),unfold:-.72,drape:.16,shade:-.08,count:18,flex:.59,bark:'silver'
    })
  }
  // The youngest leaves are still unfolding along the strong central costa.
  for(let i=0;i<7;i++){
    const t=i/6,angle=start+.65+i*GOLDEN,blade=reach*g.between(.89,1.02)
    const aperture=1.53-.84*t
    fan(g,along(seat,heart,.36+.63*t),angle,.38*reach,blade,.3+1.02*t,2*blade*Math.sin(aperture),{
      aperture,unfold:.39-.96*t,drape:.11,shade:.14+.23*t,count:15,flex:.53,bark:'silver'
    })
  }
}

export function bismarckia(g){
  const {stage,refined}=g,h=[1.43,2.64,3.8][stage]+g.spread(.21),r=.308+.059*stage+g.spread(.027)
  const a=heading(g),foot=[0,refined?.16:.22,0]
  const seat=out([0,h,0],a,g.between(.09,.28)),heart=out(seat,a,.084,.72)
  const collar=along(foot,seat,.48)
  g.branch([[0,-.09,0],foot,collar,seat],r,r*.84,{bark:'palm',flex:.12,rings:Math.round(h*3.9),flare:refined?.21:.56})
  g.branch([seat,heart],r*.95,.196,{bark:'dark',flex:.15})
  roots(g,foot,r*(refined?.45:.73),7)
  heels(g,collar,seat,r*.93,g.count(13,17)+4*stage)
  heels(g,seat,heart,r*.93,11)
  const start=g.random()*TAU
  if(refined)silverFans(g,seat,heart,start)
  else openFans(g,seat,heart,start)
  for(let i=0;i<2;i++)spear(g,heart,start+i*2.7,g.between(1.57,1.84),.21)
  if(stage)panicle(g,seat,start,1,.96,'#9b5836')
}

function dwarfStem(g,base,angle,height,reach,radius,main){
  const foot=up(base,.16)
  const crook=out(foot,angle,reach*.72,height*.5,g.spread(.071))
  const seat=out(foot,angle,reach,height),heart=out(seat,angle,.04,.194)
  g.branch([base,foot,crook,seat],radius,radius*.81,{bark:'palm',rings:0,flex:.13,flare:.3})
  g.branch([seat,heart],radius*.93,radius*.6,{bark:'dark',flex:.18})
  if(main)roots(g,foot,radius,5)
  heels(g,crook,seat,radius,g.count(5,8))
  const n=g.count(9,12)+(main?4:0),start=g.random()*TAU
  for(let i=0;i<n;i++){
    const a=start+GOLDEN*i+g.spread(.14),t=i/(n-1)
    const blade=g.between(.44,.62)*(main?1:.92)
    const length=blade*g.between(.94,1.31)*(1+.12*Math.cos(a-angle))
    fan(g,along(seat,heart,t),a,length,blade,-.19+t*1.57+g.spread(.061),blade*1.71,
      {drape:.06,unfold:.36*(1-t),count:g.count(11,15),shade:t*.34-.17,flex:.66})
  }
  spear(g,heart,angle,.72,.066)
  if(g.stage&&(main||g.random()<.36))panicle(g,seat,angle,.36,.28,'#c45b1c')
}

export function chamaerops(g){
  const {stage}=g,n=g.count(1,2)+stage*2,turn=g.random()*TAU
  const height=g.between(.76,1.13)+stage*.22,reach=g.between(.41,.78)
  dwarfStem(g,[0,-.084,0],turn,height,.14+reach*.34,.132+.027*stage,true)
  for(let i=0;i<n;i++){
    const a=turn+(i+.39)*TAU/n+g.spread(.18)
    const base=out([0,-.082,0],a,g.between(.12,.33))
    dwarfStem(g,base,a,g.between(.49,height*.76),reach*g.between(.7,1.24),g.between(.096,.14),false)
  }
  for(let i=0;i<=stage;i++){
    const a=turn+i*GOLDEN+1.23,base=out([0,-.06,0],a,.32)
    const seat=out(base,a,.31,g.between(.41,.57))
    g.branch([base,seat],.089,.061,{bark:'dark',flex:.14})
    for(let j=0;j<4;j++)fan(g,seat,a+j*GOLDEN,.41,.42,.31+j*.29,.72,{unfold:.31,count:10})
  }
}

export function livistona(g){
  const {stage}=g,h=[1.75,3.88,4.62][stage]+g.spread(.29),r=.227+.039*stage+g.spread(.021)
  const a=heading(g),lean=g.between(.14,.68)
  const foot=[0,.23,0],collar=out([0,h*.75,0],a,lean*.91),seat=out([0,h,0],a,lean)
  const heart=out(seat,a,.073,.53)
  g.branch([[0,-.085,0],foot,out(foot,a,lean*.38,h*.38,.12),collar,seat],
    r,r*.84,{bark:'palm',rings:Math.round(h*4.8),flex:.26,flare:.61})
  g.branch([seat,heart],r*.94,.165,{bark:'green',flex:.28})
  roots(g,foot,r,7)
  heels(g,collar,seat,r,g.count(9,14))
  const start=g.random()*TAU,n=g.count(18,21)+4*stage,reach=g.between(1.1,1.34)
  for(let i=0;i<n;i++){
    const angle=start+i*GOLDEN+g.spread(.14),t=i/(n-1)
    const blade=reach*g.between(.91,1.11),stalk=reach*g.between(.84,1.19)
    const pitch=(stage?-.45:-.13)+t*(stage?1.86:1.54)+g.spread(.11)
    fan(g,along(seat,heart,t),angle,stalk,blade,pitch,blade*1.88,
      {drape:1-.23*t,unfold:.15,count:g.count(21,27),shade:.36*t-.17,flex:g.between(.84,.97)})
  }
  spear(g,heart,start,1.91,.158)
  if(stage){
    for(let i=0;i<stage+1;i++)panicle(g,seat,start+i*GOLDEN,1.06,.87,'#374f7e')
  }
}
