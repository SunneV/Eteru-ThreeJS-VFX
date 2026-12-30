import {along,direction,GOLDEN,heading,out,roots,side,TAU,up} from './growth.js'
import {feather,heels,panicle,spear} from './fronds.js'

function coconuts(g,seat,a){
  const wrist=out(seat,a,.38,.07),bunch=out(seat,a,g.refined?.63:.55,g.refined?-.34:-.24)
  g.branch([seat,wrist,bunch],.065,.033,{bark:'green',flex:.4})
  const n=g.count(4,5),husk=g.pick(['#bec63b','#d8a43a','#9faf26'])
  for(let i=0;i<n;i++){
    const angle=a+i*GOLDEN
    const end=out(bunch,angle,i===0?.025:.23,i===0?-.3:g.spread(.11))
    g.branch([bunch,end],.033,.017,{bark:'green',flex:.47})
    const size=g.between(.124,.163)
    const color=i===0?'#ab752d':g.refined&&i===2?'#b9983d':husk
    g.accent(end,size,{
      form:'fruit',color,aspect:g.refined?1.18+.13*(i%3):1.26,axis:direction(angle,-1.04),flex:.47
    })
    if(g.refined){
      const cap=out(end,angle,-size*.47,size*.89)
      g.accent(cap,size*.49,{form:'bud',axis:direction(angle,1.1),color:'#6b682a',flex:.47})
    }
  }
  if(!g.refined)return
  const sheath=out(wrist,a,.38,.16),end=out(sheath,a,.31,-.051)
  g.spray([seat,wrist,sheath,end],.145,{form:'strap',color:'#b28845',count:8,side:side(a),flex:.54})
  for(const sign of [-1,1]){
    const turn=a+sign*.44,crook=out(wrist,turn,.41,.03),tip=out(crook,turn,.26,-.32)
    g.spray([wrist,crook,tip],.133,{form:'bloom',count:8,color:'#ccb060',side:side(turn),flex:.68})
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
  roots(g,foot,g.refined?r*.68:r,6+stage)
  heels(g,seat,heart,.164,7)
  const start=g.random()*TAU,n=g.count(12,15)+stage*4,reach=g.between(3.14,3.8)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=start+i*GOLDEN+g.spread(.12)
    const spread=g.refined?(stage?1.08:.992)+.08*Math.cos(angle-a):1
    const length=reach*(1-.28*t**3)*g.between(.86,1.08)*spread
    const tilt=.33+t*1.18+g.spread(.09)+(g.refined&&!stage?.075*(1-t):0)
    const sag=1.84-.68*t+g.spread(.18)
    const curl=g.refined?.17*Math.sin(angle-a)-.15*t:0
    feather(g,along(seat,heart,t),angle,length,tilt,sag+curl,length*g.between(.24,.32),
      {count:g.count(23,31),shade:g.refined?.34*t-.111:t*.35-.18,flex:g.between(.82,1)})
  }
  spear(g,heart,start,1.78,.17)
  if(g.refined){
    for(let i=0;i<3;i++){
      const a=start+i*GOLDEN
      feather(g,heart,a,reach*(.54+.062*i),1.24+.12*i,.68-.15*i,.47,
        {count:18,shade:.08+.035*i,flex:.87})
    }
  }
  if(stage){
    const groups=g.refined?3:g.count(2,3)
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
  roots(g,foot,g.refined?r*.61:r,8)
  heels(g,collar,seat,r*.92,g.count(15,19)+stage*5)
  heels(g,seat,heart,r*.93,13)
  const turn=g.random()*TAU,n=g.count(23,28)+stage*8,span=g.between(2.58,3.14)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=turn+i*GOLDEN+g.spread(.085)
    const length=span*(.88+.15*Math.sin(t*Math.PI))*g.between(.91,1.07)
    const fountain=g.refined?.14*Math.sin(Math.PI*t)+.06*Math.sin(angle-a)+(stage?0:.19*(1-t)**3):0
    feather(g,along(seat,heart,t),angle,length,t*1.47+g.spread(.088)+fountain,.96-.51*t+g.spread(.14),
      length*g.between(.23,.275),{shade:g.refined?.19*t-.136+.047*Math.cos(angle):.36*t-.19,
        flex:.66,count:g.count(21,27),bark:'pale'})
  }
  for(let i=0;i<3;i++)spear(g,heart,turn+i*GOLDEN,g.between(1.63,2.33),.16)
  if(stage){
    const n=g.count(3,5)
    for(let i=0;i<n;i++)dates(g,seat,turn+i*TAU/n+g.spread(.13))
  }
  // Old diamond-shaped petiole bases persist below the living crown.
  if(g.refined)heels(g,along(foot,collar,.48),collar,r*.95,14+stage*5)
}

// Leaf scars mark successive growth intervals. Closer knots at the base
// and on the shoulder bunch the scars without pinching the swollen trunk.
function swollenStem(g,base,neck,a,lean,h,r){
  const levels=[0,.062,.157,.294,.532,.727,.866,1]
  const crown=.184,belly=r*([1.37,1.56,1.64][g.stage]+g.spread(.07))
  const peak=g.between(.224,.367),bow=r*g.between(.27,.44),drift=r*g.spread(.21)
  const path=levels.map((level,i)=>{
    if(!level)return base
    if(level===1)return neck
    const t=level+g.spread(i===1 ? .013 : .027),arc=Math.sin(Math.PI*t)
    return out([0,h*t,0],a,lean*t-bow*arc*(.43+t),0,drift*arc*Math.sin(5*t))
  })
  const shoulder=g.between(1.39,1.77),steps=5
  const profile=Array.from({length:(path.length-1)*steps+1},(_,i)=>{
    const k=Math.min(path.length-2,Math.floor(i/steps))
    const t=along(path[k],path[k+1],i/steps-k)[1]/h
    if(t<peak)return r+(belly-r)*Math.sin(Math.max(0,t)*Math.PI*.5/peak)
    const u=Math.min(1,(t-peak)/(1-peak))
    return crown+(belly-crown)*((1-u)**2*(1+2*u))**shoulder
  })
  g.branch(path,r,crown,{bark:'palm',rings:g.count(6,8)+g.stage,profile,flex:.085})
  return path[1]
}

function sheaths(g,neck,seat,turn){
  // The rolled lower edges of old leaf sheaths hug the crownshaft.
  for(let i=0;i<5;i++){
    const a=turn+i*GOLDEN
    const heel=out(along(neck,seat,.12),a,.183)
    const fold=out(along(neck,seat,.34),a+.24,.201)
    const tip=out(along(neck,seat,g.between(.5,.91)),a+.48,g.between(.179,.217))
    g.branch([neck,heel,fold,tip],.032,.006,{bark:'green',flex:.17})
  }
  // The green bases of younger sheaths lap over a dry collar at different heights.
  for(let i=0;i<13;i++){
    const a=turn+i*TAU/13
    const ridge=out(neck,a,.173,-.046)
    const seam=out(neck,a+.12,.188,.035)
    const lip=out(neck,a+.21,.16,g.between(.095,.29))
    g.branch([neck,ridge,seam,lip],.053,.009,{bark:i%4?'green':'palm',rings:0,flex:.095})
  }
}

function bottleHeart(g,seat,heart,turn,span){
  // Successively narrower leaves overlap the sheaths above the green neck.
  for(let i=0;i<4;i++){
    const t=i/3,angle=turn+i*GOLDEN+g.spread(.17)
    const length=span*(.72+.16*t+g.spread(.048))
    feather(g,along(seat,heart,.61+.39*t),angle,length,1.09+.39*t,1.19-.75*t,length*(.34-.125*t),
      {count:g.count(19,25),shade:.11+.16*t,flex:.73})
  }
  spear(g,heart,turn+.48,span*.84,.166)
  spear(g,heart,turn+2.94,span*.53,.139)
}

export function bottle(g){
  const {stage}=g,a=heading(g),lean=g.between(.07,.38)
  const h=[1.43,2.47,3.03][stage]+g.spread(.24),r=[.31,.397,.482][stage]+g.spread(.023)
  const base=[0,-.085,0]
  const neck=out([0,h,0],a,lean)
  const seat=out(neck,a,.074,.72),heart=up(seat,.28)
  if(g.refined){
    const foot=swollenStem(g,base,neck,a,lean,h,r)
    g.branch([neck,seat,heart],.155,.118,{bark:'green',profile:[.155,.141,.15,.167,.191,.18,.17,.142,.118],flex:.22})
    roots(g,foot,r*.49,5+stage)
  }else{
    const waist=out([0,h*.32,0],a,lean*.41,.046)
    g.branch([base,waist,out([0,h*.68,0],a,lean*.84,.068),neck],r,.19,
      {bark:'palm',rings:g.count(9,12)+stage*2,bulge:[.68,.89,1.02][stage],flex:.085})
    g.branch([neck,seat,heart],.194,.152,{bark:'green',bulge:.19,flex:.22})
    roots(g,along(base,waist,.29),r*.64,5+stage)
  }
  const turn=g.random()*TAU,n=g.count(8,10)+stage,span=g.between(2.48,2.9)
  for(let i=0;i<n;i++){
    const t=i/(n-1),angle=turn+i*GOLDEN+g.spread(g.refined?.07:.12)
    const length=span*g.between(.88,1.05)*(g.refined?1.13-.19*t:1)
    const pitch=g.refined?.54+.93*t+.07*Math.sin(angle-a)+(stage?0:.12*(1-t)**2):.61+.83*t
    feather(g,along(seat,heart,t),angle,length,pitch,1.96-.88*t+g.spread(.18),length*(g.refined?.296:.33),
      {shade:g.refined?.31*t-.165:.39*t-.16,count:24,flex:g.between(.72,.93),bark:'green'})
  }
  if(g.refined)bottleHeart(g,seat,heart,turn+n*GOLDEN,span)
  else spear(g,heart,turn+.48,1.6,.15)
  if(stage)panicle(g,neck,Math.PI*.5+g.spread(1),.68,.64,g.pick(['#b3b243','#5f3c45']))
  if(g.refined)sheaths(g,neck,seat,turn)
}

function arecaCane(g,base,angle,height,reach,thickness){
  const foot=up(base,.22)
  const shoulder=out(foot,angle,reach*.88,height*.81-.12,g.spread(.09))
  const seat=out(foot,angle,reach,height-.12)
  const heart=out(seat,angle,.058,.24)
  const wrist=out(foot,angle,reach*.45,height*.36)
  const path=g.refined?[base,foot,wrist,out(foot,angle,reach*.81,height*.59,.06),shoulder,seat]:
    [base,foot,wrist,shoulder,seat]
  g.branch(path,thickness,thickness*.76,
    {bark:'bamboo',rings:Math.round(height*3.6),flex:.52,flare:.33})
  g.branch([seat,heart],thickness*.94,thickness*.76,{bark:'green',flex:.57})
  const n=g.count(6,9),turn=g.random()*TAU,span=.85+height*.19
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+i*GOLDEN+g.spread(.14)
    const length=span*(1+.14*Math.cos(a-angle))*g.between(.91,1.12)*(g.refined?1.16-.07*t:1)
    const lift=!g.stage?.085*(1-t):0
    const pitch=g.refined?.4+.95*t+.15*Math.cos(a-angle)+lift:.38+1.08*t
    feather(g,along(seat,heart,t),a,length,pitch,1.52-t*.73+g.spread(.16),length*(g.refined?.246:.29),
      {count:g.count(14,19),shade:g.spread(.12)+t*.13-(g.refined?.175:.09),flex:g.between(.83,1),bark:'green'})
  }
  spear(g,heart,angle+.31,span*.71,.074)
  if(g.stage&&height>2.8&&g.random()<.54)panicle(g,shoulder,angle,.39,.45,'#ebaa35')
}

export function areca(g){
  const {stage}=g,n=g.count(3,4)+stage*2,turn=g.random()*TAU
  const young=g.refined&&!stage
  const height=(g.between(2.95,3.68)+stage*.31)*(young?.83:1)
  const spread=g.between(.62,1.06)*(young?.92:1)
  arecaCane(g,[0,-.1,0],turn,height,g.between(.09,.34),.074+stage*.009)
  for(let i=1;i<n;i++){
    const a=turn+i*GOLDEN+g.spread(.11),age=1-i/n
    const base=out([0,-.1,0],a,g.between(.18,.37))
    arecaCane(g,base,a,height*(.35+.64*age),spread*g.between(.67,1.18),.05+.037*age)
  }
  if(!g.refined)return
  for(let i=0;i<=Math.max(1,stage);i++){
    const a=turn+i*GOLDEN+1.18,base=out([0,-.074,0],a,.28+.094*i)
    const top=out(base,a,.23,young&&i===1?g.between(.86,1.16):g.between(.49,1.03))
    const fold=out(base,a,.086,.34)
    g.branch([base,fold,top],.059,.028,{bark:'bamboo',rings:4,flex:.41})
    for(let j=0;j<4;j++){
      const angle=a+GOLDEN*j
      feather(g,top,angle,g.between(.74,1.21),.61+.22*j,.84,.299,{count:11,flex:.84,shade:-.127})
    }
    spear(g,top,a,.68,.069)
  }
}
