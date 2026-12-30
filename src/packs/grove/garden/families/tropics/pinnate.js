import {along,direction,GOLDEN,heading,out,roots,TAU,up} from './growth.js'
import {feather,heels,panicle,spear} from './fronds.js'

function coconuts(g,seat,a){
  const wrist=out(seat,a,.38,.07),bunch=out(seat,a,.55,-.24)
  g.branch([seat,wrist,bunch],.065,.033,{bark:'green',flex:.4})
  const n=g.count(4,5),husk=g.pick(['#bec63b','#d8a43a','#9faf26'])
  for(let i=0;i<n;i++){
    const angle=a+i*GOLDEN
    const end=out(bunch,angle,i===0?.025:.23,i===0?-.3:g.spread(.11))
    g.branch([bunch,end],.033,.017,{bark:'green',flex:.47})
    g.accent(end,g.between(.124,.163),{
      form:'fruit',color:i===0?'#ab752d':husk,aspect:1.26,axis:direction(angle,-1.04),flex:.47
    })
  }
}

export function coconut(g){
  const {stage}=g,a=heading(g),bend=g.between(.98,2.4)*[.56,1,1.3][stage]
  const h=[3.35,5.63,6.37][stage]+g.spread(.51),r=[.19,.222,.265][stage]+g.spread(.017)
  const bow=bend*g.between(.04,.19),crook=g.spread(.48)
  const foot=out([0,.17,0],a,bend*.035)
  const seat=out(foot,a,bend,h-.17,crook)
  const heart=out(seat,a,.04,.33)
  g.branch([[0,-.08,0],foot,out(foot,a,.34*bend,h*.19,crook*.5),
    out(foot,a,.72*bend+bow*.4,h*.42,crook*.93),out(foot,a,bend+bow*.67,h*.7,crook*1.16),seat],
    r,.133,{bark:'palm',rings:Math.round(h*g.between(4,6)),flex:.39,flare:.65})
  g.branch([seat,heart],.168,.189,{bark:'green',flex:.38})
  roots(g,foot,r,6+stage)
  heels(g,seat,heart,.164,7)
  const start=g.random()*TAU,n=g.count(12,15)+stage*4,reach=g.between(3.14,3.8)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=start+i*GOLDEN+g.spread(.12)
    const length=reach*(1-.28*t**3)*g.between(.86,1.08)
    const tilt=.33+t*1.18+g.spread(.09),sag=1.84-.68*t+g.spread(.18)
    feather(g,along(seat,heart,t),angle,length,tilt,sag,length*g.between(.24,.32),
      {count:g.count(23,31),shade:t*.35-.18,flex:g.between(.82,1)})
  }
  spear(g,heart,start,1.78,.17)
  if(stage){
    const groups=g.count(2,3)
    for(let i=0;i<groups;i++)coconuts(g,seat,Math.PI*.5+i*TAU/groups+g.spread(.42))
  }
}

function dates(g,seat,angle){
  const shoulder=out(seat,angle,.51,.06),fork=out(seat,angle,g.between(.72,1.02),-.47)
  g.branch([seat,shoulder,fork],.046,.023,{bark:'pale',flex:.4})
  const drop=g.between(.71,1.08),n=g.count(5,7)
  const ripe=g.pick(['#b84d19','#d47a17','#edaa24'])
  for(let i=0;i<n;i++){
    const a=angle+i*GOLDEN,bow=out(fork,a,.135,-drop*.31)
    const end=out(fork,a,.18,-drop*g.between(.72,1.06))
    const color=i%3?ripe:'#eda432'
    const fruit=[.38,.64,.92].map(t=>along(bow,end,t))
    const stalk=[fork,bow,...fruit,end]
    g.branch(stalk,.018,.006,{bark:'green',flex:.59})
    g.spray(stalk,.14,{form:'bloom',count:11,color,flex:.71})
    for(const at of fruit){
      g.accent(at,.047,{form:'fruit',color,aspect:1.55,axis:direction(a,-1.36),flex:.71})
    }
  }
}

export function date(g){
  const {stage}=g,a=g.random()*TAU,lean=g.between(.09,.55)
  const h=[2.09,4.35,5.29][stage]+g.spread(.39),r=[.25,.331,.392][stage]+g.spread(.017)
  const foot=[0,.24,0],collar=out(foot,a,.84*lean,h*.72-.24),seat=out(foot,a,lean,h-.24)
  const heart=out(seat,a,.015,.59)
  g.branch([[0,-.1,0],foot,out(foot,a,lean*.41,h*.32,-.095),collar,seat],r,r*.87,
    {bark:'palm',flex:.2,flare:.39,rings:Math.round(h*6)})
  g.branch([seat,heart],r*.93,r*.61,{bark:'bark',flex:.27})
  roots(g,foot,r,8)
  heels(g,collar,seat,r*.92,g.count(15,19)+stage*5)
  heels(g,seat,heart,r*.93,13)
  const turn=g.random()*TAU,n=g.count(23,28)+stage*8,span=g.between(2.58,3.14)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=turn+i*GOLDEN+g.spread(.085)
    const length=span*(.88+.15*Math.sin(t*Math.PI))*g.between(.91,1.07)
    feather(g,along(seat,heart,t),angle,length,t*1.47+g.spread(.088),.96-.51*t+g.spread(.14),
      length*g.between(.23,.275),{shade:.36*t-.19,flex:.66,count:g.count(21,27),bark:'pale'})
  }
  for(let i=0;i<3;i++)spear(g,heart,turn+i*GOLDEN,g.between(1.63,2.33),.16)
  if(stage){
    const n=g.count(3,5)
    for(let i=0;i<n;i++)dates(g,seat,turn+i*TAU/n+g.spread(.13))
  }
}

export function bottle(g){
  const {stage}=g,a=heading(g),lean=g.between(.07,.38)
  const h=[1.43,2.47,3.03][stage]+g.spread(.24),r=[.31,.397,.482][stage]+g.spread(.023)
  const base=[0,-.085,0],waist=out([0,h*.32,0],a,lean*.41,.046)
  const foot=along(base,waist,.29),neck=out([0,h,0],a,lean)
  const seat=out(neck,a,.074,.72),heart=up(seat,.28)
  // Mesh swelling peaks near the second knot of a four-knot path.
  g.branch([base,waist,out([0,h*.68,0],a,lean*.84,.068),neck],r,.19,
    {bark:'palm',rings:g.count(9,12)+stage*2,bulge:[.68,.89,1.02][stage],flex:.085})
  g.branch([neck,seat,heart],.194,.152,{bark:'green',bulge:.19,flex:.22})
  roots(g,foot,r*.64,5+stage)
  const turn=g.random()*TAU,n=g.count(8,10)+stage,span=g.between(2.48,2.9)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=turn+i*GOLDEN+g.spread(.12)
    const length=span*g.between(.88,1.05)
    feather(g,along(seat,heart,t),angle,length,.61+.83*t,1.96-.88*t+g.spread(.18),length*.33,
      {shade:.39*t-.16,count:24,flex:g.between(.72,.93),bark:'green'})
  }
  spear(g,heart,turn+.48,1.6,.15)
  if(stage)panicle(g,neck,Math.PI*.5+g.spread(1),.68,.64,g.pick(['#b3b243','#5f3c45']))
}

function arecaCane(g,base,angle,height,reach,thickness){
  const foot=up(base,.22)
  const shoulder=out(foot,angle,reach*.88,height*.81-.12,g.spread(.09))
  const seat=out(foot,angle,reach,height-.12)
  const heart=out(seat,angle,.058,.24)
  g.branch([base,foot,out(foot,angle,reach*.45,height*.36),shoulder,seat],thickness,thickness*.76,
    {bark:'bamboo',rings:Math.round(height*3.6),flex:.52,flare:.33})
  g.branch([seat,heart],thickness*.94,thickness*.76,{bark:'green',flex:.57})
  const n=g.count(6,9),turn=g.random()*TAU,span=.85+height*.19
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+i*GOLDEN+g.spread(.14)
    const length=span*(1+.14*Math.cos(a-angle))*g.between(.91,1.12)
    feather(g,along(seat,heart,t),a,length,.38+1.08*t,1.52-t*.73+g.spread(.16),length*.29,
      {count:g.count(14,19),shade:g.spread(.12)+t*.13-.09,flex:g.between(.83,1),bark:'green'})
  }
  spear(g,heart,angle+.31,span*.71,.074)
  if(g.stage&&height>2.8&&g.random()<.54)panicle(g,shoulder,angle,.39,.45,'#ebaa35')
}

export function areca(g){
  const {stage}=g,n=g.count(3,4)+stage*2,turn=g.random()*TAU
  const height=g.between(2.95,3.68)+stage*.31,spread=g.between(.62,1.06)
  arecaCane(g,[0,-.1,0],turn,height,g.between(.09,.34),.074+stage*.009)
  for(let i=1;i<n;i++){
    const a=turn+i*GOLDEN+g.spread(.11),age=1-i/n
    const base=out([0,-.1,0],a,g.between(.18,.37))
    arecaCane(g,base,a,height*(.35+.64*age),spread*g.between(.67,1.18),.05+.037*age)
  }
}
