import {along,direction,GOLDEN,heading,out,roots,side,TAU,up} from './growth.js'
import {fan,heels,panicle,spear} from './fronds.js'

function thatch(g,seat,start){
  const n=14+g.stage*4,span=[1.11,1.94,2.54][g.stage]
  const straw=['#b77841','#78452d','#ce9754','#dfb876','#a86337']
  for(let i=0;i<n;i++){
    const angle=start+GOLDEN*i+g.spread(.16),t=i/n
    const curl=.5+.5*Math.sin(angle*3.1+i*.36)
    const hinge=out(seat,angle,.21+.17*t+.105*curl,-.17*(1-t))
    const blade=span*(1-.59*t)*g.between(.69,1.16)
    const aperture=g.between(.29,.64)+.19*t
    const color=g.pick(straw)
    g.branch([seat,hinge],.074,.039,{bark:'dark',flex:.18})
    fan(g,hinge,angle,.23+.24*t,blade,-1.02+.83*t,blade*1.1,{
      aperture,color,unfold:-.47-.63*t+.25*(curl-.5),drape:.14,shade:.08+.21*curl+.12*t,
      count:g.count(8,12),bark:'bark',flex:.64
    })
    if(i%2===0){
      const ridge=out(hinge,angle,.27+.16*t,-blade*.34)
      const fold=out(ridge,angle,.06+.09*curl,-blade*.39,.125)
      const tip=out(fold,angle,.14,-blade*(.31+.25*curl),-.16)
      g.spray([hinge,ridge,fold,tip],.061+.032*curl,{
        form:'strap',side:side(angle),color:i%4===0?'#dca968':color,count:6,flex:.79,shade:.13
      })
    }
  }
}

export function washingtonia(g){
  const {stage}=g,a=heading(g),bend=stage?1:.56
  const lean=g.between(.19,.86)*bend
  const h=[3.04,6.51,7.23][stage]+g.spread(.41),r=.184+stage*.032+g.spread(.015)
  const foot=[0,.23,0],seat=out([0,h,0],a,lean),heart=out(seat,a,.041,.44)
  const path=[[0,-.08,0],foot,out(foot,a,lean*.29,h*.17,.09*bend),
    out(foot,a,lean*.88+.14*bend,h*.43,.21*bend),out(foot,a,lean+.18*bend,h*.62,.187*bend),
    out(foot,a,lean+.066*bend,h*.81,.076*bend),seat]
  const profile=[r,r*.94,r*.76,r*.65,r*.61,r*.59,.133]
  g.branch(path,r,.133,{bark:'palm',rings:Math.round(h*4.3),flex:.39,flare:.65,profile})
  g.branch([seat,heart],.191,.157,{bark:'bark',flex:.4})
  roots(g,foot,r*.69,6)
  const start=g.random()*TAU,n=g.count(18,21)+3*stage
  thatch(g,seat,start)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=start+i*GOLDEN+g.spread(.11)
    const blade=g.between(.87,1.13)*(1.27+.12*Math.sin(Math.PI*t))
    fan(g,along(seat,heart,t),angle,g.between(.64,1.02),blade,-.52+t*1.99+g.spread(.13),blade*1.84,
      {aperture:1.56-.54*t**3,unfold:.23+.18*Math.sin(t*Math.PI)-.39*t**3,drape:.33,
        shade:t*.29+.08+.091*Math.cos(3*angle),count:g.count(15,21),flex:.9})
  }
  for(let i=0;i<8;i++){
    const t=i/7,angle=start+i*GOLDEN+.73,base=along(seat,heart,.23+.77*t)
    const blade=g.between(.86,1.13)
    fan(g,base,angle,.44,blade,.12+1.22*t,blade*1.77,{
      aperture:1.41-.75*t*t,unfold:.29-.85*t,drape:.22,shade:.081+.29*t,count:14,flex:.76
    })
  }
  spear(g,heart,start,1.16,.129)
  if(stage){
    for(let i=0;i<stage+1;i++)panicle(g,seat,start+i*GOLDEN,g.between(.91,1.23),1.16,'#e1c887')
  }
}

function silverFans(g,seat,heart,start){
  const n=g.count(17,19)+g.stage*3,reach=g.between(1.26,1.43)*(g.stage?1:.94)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=start+i*GOLDEN+g.spread(.13)
    const arch=Math.sin(t*Math.PI),pitch=(g.stage?-.26:.2)*(1-t)+1.19*t+g.spread(.105)
    const blade=reach*g.between(.96,1.13)*(1-.18*t**4)
    const stalk=reach*g.between(.73,.97)*(.86+.2*arch)
    fan(g,along(seat,heart,t),angle,stalk,blade,pitch,blade*1.94,{
      aperture:g.between(1.53,1.86),unfold:.2+.33*arch+g.spread(.16),bark:'silver',
      drape:.12+(g.stage?.31:.21)*(1-t)+g.spread(.075),shade:.31*t+.024,count:g.count(19,25),flex:.62
    })
  }
  // Older leaf bases hold a low ruff of blades facing out and down.
  for(let i=0;i<6;i++){
    const angle=start+(i+.66)*TAU/6+g.spread(.15),blade=reach*g.between(.75,.91)
    const pitch=g.stage?g.between(-.06,.22):.38
    fan(g,along(seat,heart,.16+.05*i),angle,.48*reach,blade,pitch,blade*1.95,{
      aperture:g.between(1.48,1.74),unfold:-.72,drape:.16,shade:-.023,count:18,flex:.59,bark:'silver'
    })
  }
  // The youngest leaves are still unfolding along the strong central costa.
  for(let i=0;i<9;i++){
    const t=i/8,angle=start+.65+i*GOLDEN,blade=reach*g.between(.89,1.02)
    const aperture=1.53-.84*t
    fan(g,along(seat,heart,.23+.76*t),angle,(.43-.22*t)*reach,blade,.19+1.16*t,2*blade*Math.sin(aperture),{
      aperture,unfold:.54-1.11*t,drape:.11,shade:.14+.23*t,count:15,flex:.53,bark:'silver'
    })
  }
}

export function bismarckia(g){
  const {stage}=g,h=[1.64,2.64,3.8][stage]+g.spread(.21),r=.308+.059*stage+g.spread(.027)
  const a=heading(g),foot=[0,.16,0]
  const seat=out([0,h,0],a,g.between(.09,.28)),heart=out(seat,a,.084,.72)
  const collar=along(foot,seat,.48)
  g.branch([[0,-.09,0],foot,collar,seat],r,r*.84,{bark:'palm',flex:.12,rings:Math.round(h*3.9),flare:.21})
  g.branch([seat,heart],r*.95,.196,{bark:'dark',flex:.15})
  roots(g,foot,r*.45,7)
  heels(g,collar,seat,r*.93,g.count(13,17)+4*stage)
  heels(g,seat,heart,r*.93,11)
  const start=g.random()*TAU
  silverFans(g,seat,heart,start)
  for(let i=0;i<2;i++)spear(g,heart,start+i*2.7,g.between(1.57,1.84),.21)
  if(stage)panicle(g,seat,start,1,.96,'#9b5836')
}

// A short, heavy fruit cluster bends past the lower ring of fans.
function dwarfCluster(g,seat,a){
  const elbow=out(seat,a,.28,.027),fork=out(elbow,a,.23,-.14,.043)
  g.branch([seat,elbow,fork],.027,.013,{bark:'green',flex:.48})
  const colors=['#d65b21','#f09d2e','#b74819','#edb749']
  for(let i=0;i<4;i++){
    const angle=a+i*GOLDEN,drop=.185+.041*Math.sin(angle*3)
    const node=out(fork,angle,.089,-drop*.42)
    const tip=out(fork,angle,.124,-drop)
    g.branch([fork,node,tip],.011,.005,{bark:'green',flex:.64})
    for(let j=0;j<3;j++){
      const fruit=j===0?along(fork,node,.61):j===1?along(node,tip,.32):tip
      g.accent(fruit,.043+.006*Math.cos(i+j*4),{
        form:'fruit',color:colors[(i+3*j)%4],aspect:1.16,axis:direction(angle,-1.27),flex:.64
      })
    }
  }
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
    const blade=g.between(.44,.62)*(main?1:.92)*1.39
    const length=blade*g.between(.94,1.31)*(1+.12*Math.cos(a-angle))*.53
    fan(g,along(seat,heart,t),a,length,blade,-.19+t*1.57+g.spread(.061),blade*1.71,
      {aperture:1.29-.38*t**3,drape:.06,unfold:.16+.12*(1-t),count:g.count(11,15),shade:t*.28-.08,flex:.66})
  }
  if(main){
    for(let j=0;j<5;j++){
      const a=start+TAU*(j+.53)/5
      fan(g,seat,a,.39,.61,-.23,1.14,{aperture:1.2,drape:.18,unfold:-.19,shade:-.066,count:12})
    }
  }
  spear(g,heart,angle,.72,.066)
  if(g.stage&&(main||g.random()<.36))panicle(g,seat,angle,.36,.28,'#c45b1c')
  return seat
}

export function chamaerops(g){
  const {stage}=g,n=g.count(1,2)+stage*2,turn=g.random()*TAU
  const height=g.between(.76,1.13)+stage*.22,reach=g.between(.41,.78)
  dwarfStem(g,[0,-.084,0],turn,height,.14+reach*.34,.132+.027*stage,true)
  for(let i=0;i<n;i++){
    const a=turn+(i+.39)*TAU/n+g.spread(.18)
    const base=out([0,-.082,0],a,g.between(.12,.33))
    const seat=dwarfStem(g,base,a,g.between(.49,height*.76),reach*g.between(.7,1.24),g.between(.096,.14),false)
    if(stage&&(i===0||i===Math.floor(n/2)))dwarfCluster(g,seat,a+(i===0?.34:-.39))
  }
  for(let i=0;i<=stage;i++){
    const a=turn+i*GOLDEN+1.23,base=out([0,-.06,0],a,.32)
    const seat=out(base,a,.31,g.between(.41,.57))
    g.branch([base,seat],.089,.061,{bark:'dark',flex:.14})
    for(let j=0;j<4;j++){
      fan(g,seat,a+j*GOLDEN,.21,.63,.31+j*.29,.72,
        {unfold:.31,count:10,aperture:1.04,drape:.09,shade:.13*j-.16})
    }
  }
}

export function livistona(g){
  const {stage}=g,young=!stage
  const h=[1.97,3.88,4.62][stage]+g.spread(.29),r=.227+.039*stage+g.spread(.021)
  const a=heading(g),lean=g.between(.14,.68)
  const foot=[0,.23,0],collar=out([0,h*.75,0],a,lean*.91),seat=out([0,h,0],a,lean)
  const heart=out(seat,a,.073,.53)
  g.branch([[0,-.085,0],foot,out(foot,a,lean*.38,h*.38,.12),collar,seat],
    r,r*.84,{bark:'palm',rings:Math.round(h*4.8),flex:.26,flare:.61})
  g.branch([seat,heart],r*.94,.165,{bark:'green',flex:.28})
  roots(g,foot,r*.64,7)
  heels(g,collar,seat,r,g.count(9,14))
  const start=g.random()*TAU,n=g.count(18,21)+4*stage,reach=g.between(1.1,1.34)
  for(let i=0;i<n;i++){
    const angle=start+i*GOLDEN+g.spread(.14),t=i/(n-1)
    const blade=reach*g.between(.91,1.11)*(young?1.08:1.21)
    const stalk=reach*g.between(.84,1.19)*.89
    const pitch=(stage?-.45:-.13)+t*(stage?1.86:1.54)+g.spread(.11)+(young?.16*(1-t):0)
    fan(g,along(seat,heart,t),angle,stalk,blade,pitch,blade*1.88,
      {aperture:1.56-.64*t**4,unfold:.47-.19*t-.86*t**3,drape:(young?.82:1)*(.63-.39*t+.077*Math.sin(angle*5)),
        shade:.34*t+.077+.124*Math.cos(3*angle),count:g.count(21,27),flex:g.between(.84,.97)})
  }
  for(let i=0;i<8;i++){
    const t=i/7,angle=start+i*GOLDEN+.73,blade=reach*g.between(.84,1.03)
    fan(g,along(seat,heart,.29+.69*t),angle,.52,blade,.19+.92*t,blade*1.82,
      {aperture:1.41-.43*t,unfold:.22-.89*t,drape:.55-.32*t,count:18,shade:.51*t-.031,flex:.84})
  }
  spear(g,heart,start,1.91,.158)
  if(stage){
    for(let i=0;i<stage+1;i++)panicle(g,seat,start+i*GOLDEN,1.06,1.18,'#374f7e')
  }
}
