import {along,direction,GOLDEN,heading,out,roots,side,TAU} from './growth.js'

// Each prop root leaves the stem nearly sideways, then forks as it meets the mud.
function stilt(g,from,a,run,r){
  const turn=g.spread(.39),height=from[1]
  const shoulder=out(from,a,run*.36,-.09*height)
  const arch=out(from,a+turn*.42,run*.69,-g.between(.19,.36)*height)
  const knee=out(from,a+turn,run*.81,-.59*height)
  const ankle=out(from,a+turn,run*.91,-.89*height,g.refined?.097*Math.sin(a*4):0)
  const toe=out(from,a+turn,run,-height-.088)
  const skin=g.refined?{profile:[1,.88,.76,.56,.52,.36].map(x=>r*x)}:null
  g.branch([from,shoulder,arch,knee,ankle,toe],r,r*.39,{bark:'root',flex:.045,...skin})
  const sign=g.pick([-1,1]),fork=a+sign*g.between(.53,1.21)
  const elbow=out(arch,fork,run*.37,-arch[1]*.34)
  const foot=out(elbow,fork,run*.16,-elbow[1]-.08)
  g.branch([arch,elbow,foot],r*.54,r*.19,{bark:'root',flex:.03})
  if(run>1.3){
    const spur=out(elbow,a-sign*.74,.33,-elbow[1]*.42)
    g.branch([elbow,spur,out(spur,a,.08,-spur[1]-.083)],r*.32,r*.11,{bark:'root',flex:.04})
  }
  if(g.stage||g.random()<.58){
    const lower=out(knee,a-sign,run*.25,-knee[1]*.42)
    const tip=out(lower,a-sign,run*.1,-lower[1]-.07)
    g.branch([knee,lower,tip],r*.42,r*.14,{bark:'root',flex:.025})
  }
  if(g.refined&&run>1.5){
    const rootlet=out(ankle,a-sign*.91,.15,-ankle[1]*.54)
    const point=out(rootlet,a-sign*1.23,.17,-rootlet[1]-.045)
    g.branch([ankle,rootlet,point],r*.28,r*.093,{bark:'root',flex:0})
  }
}

function propagule(g,from,a){
  const neck=out(from,a,.097,-.128),tip=out(neck,a,.036,-g.between(.43,.75))
  g.branch([from,neck],.021,.014,{bark:'green',flex:.47})
  g.accent(neck,.07,{form:'bud',axis:[0,-1,0],aspect:1.26,color:'#a66e31',flex:.57})
  g.branch([neck,tip],.034,.021,{bark:'green',flex:.64,bulge:.26})
  if(g.refined)g.accent(tip,.029,{form:'bud',axis:direction(a,-1.43),aspect:1.55,color:'#8b4d2a',flex:.64})
}

function tidalShade(g,at,shade){
  if(!g.refined)return {shade}
  const inner=Math.max(0,1-Math.hypot(at[0],at[2])*.34)
  const cool=inner>.49&&at[1]<4.72||at[1]<3.21
  return {shade:shade-.211*inner-.029,...(cool?{color:'#285f32'}:null)}
}

function mangroveTip(g,from,a,r,shade){
  const rise=g.between(-.19,.47)
  const elbow=out(from,a,.38,rise*.42)
  const tip=out(elbow,a+g.spread(.39),.37,rise*.58+.12)
  g.branch([from,elbow,tip],r*.21,.014,{bark:'dark',flex:.48})
  const size=g.between(.47,.81)
  g.cloud(tip,[size,size*(g.refined?.48:.57),size*.64],{
    form:'round',turn:-a,tilt:g.spread(.39),...tidalShade(g,tip,shade),density:.9,flex:.68
  })
  for(const sign of [-1,1]){
    const angle=a+sign*.72
    const bend=out(tip,angle,.31,.14)
    g.spray([tip,bend,out(bend,angle,.34,-.085)],.36,{
      form:'leaf',count:7,side:side(angle,.19,g.spread(.63)),flex:.78,shade
    })
  }
}

function mangroveLimb(g,base,a,run,rise,r){
  const low=out(base,a,run*.37,rise*.52,g.spread(.16))
  const elbow=out(base,a,run*.61,rise*.39)
  const wrist=out(base,a,run*.81,rise*.75,g.spread(.21))
  const tip=out(base,a,run,rise)
  g.branch([base,low,elbow,wrist,tip],r,r*.23,{bark:'dark',flex:.29})
  if(g.stage&&run>1.82&&g.random()<.46)stilt(g,elbow,a,g.between(.7,1.25),r*.44)
  const n=g.refined&&g.stage===2&&(run<1||run>2.37)?3:g.count(3,4)
  for(let i=0;i<n;i++){
    const angle=a+i*GOLDEN+g.spread(.22)
    const fork=i===0?elbow:i===1?wrist:tip
    const knuckle=out(fork,angle,.4,g.between(.08,.31))
    const end=out(knuckle,angle,.31,g.between(.16,.59)+(g.refined?.16*Math.sin(angle*3):0))
    g.branch([fork,knuckle,end],r*.37,.024,{bark:'bark',flex:.41})
    const size=g.between(.78,1.11),shade=g.spread(.14)+(i===0?-.086:.07)
    g.cloud(end,[size,size*.53,size*.76],{
      form:'round',turn:-angle,tilt:g.spread(.32),...tidalShade(g,end,shade),flex:.62
    })
    const spray=out(end,angle,.57,.13)
    g.spray([end,spray,out(spray,angle,.31,.16)],.38,{
      form:'leaf',count:7,side:side(angle),flex:.73,shade:shade+.03
    })
    const turn=i%2===0?1:-1
    mangroveTip(g,knuckle,angle+turn*1.14,r,shade-.04)
    if(i===1||i===2)mangroveTip(g,end,angle-turn*.94,r,shade+.013)
    if(g.stage&&i===0)propagule(g,knuckle,angle)
    if(i===2){
      const bud=out(spray,angle,.22,.18)
      g.branch(g.refined?[end,spray,bud]:[spray,bud],.021,.011,{bark:'green',flex:.62})
      g.accent(bud,.09,{form:'flower',axis:direction(angle,.81),color:'#f9e485',flex:.69})
      if(g.refined){
        const twin=out(spray,angle+.84,.173,.07)
        g.spray([spray,twin],.14,{form:'bloom',count:5,color:'#f2eaad',flex:.69})
        g.accent(twin,.067,{form:'bud',axis:direction(angle+.84,.67),color:'#ebcf72',flex:.69})
      }
    }
  }
}

export function mangrove(g){
  const {stage}=g,a=heading(g),h=g.between(2.26,2.77),r=.193+stage*.063+g.spread(.02)
  const lean=g.between(.18,.68),knot=out([0,h*.39,0],a,lean*.41)
  const hip=out([0,h*.63,0],a,lean,.073),fork=out([0,h*.84,0],a,lean*.7,-.12)
  const crown=out([0,h,0],a,lean,.05)
  g.branch([[0,-.116,0],knot,hip,fork,crown],r*.48,r*.76,{bark:'dark',bulge:g.refined?.36:.52,flex:.095})
  const start=g.random()*TAU,n=g.count(5,6)+2*stage
  for(let i=0;i<n;i++){
    const angle=start+i*TAU/n+g.spread(.14)
    const base=i%2?along(knot,hip,g.random()):along(hip,fork,g.random())
    stilt(g,base,angle,g.between(1.34,2.13)+stage*.16,r*g.between(.4,.62))
  }
  const arms=g.count(4,5)+stage
  for(let i=0;i<arms;i++){
    const angle=start+i*TAU/arms+g.spread(.26),from=along(fork,crown,g.random())
    const run=g.between(1.48,2.29)+stage*.27
    const level=g.between(.76,1.74)+(g.refined?.21*Math.sin(2*angle):0)
    mangroveLimb(g,from,angle,run,level,r*g.between(.39,.57))
  }
  mangroveLimb(g,crown,a+GOLDEN,.71,g.between(1.64,2.26)-(g.refined?.096:0),r*.48)
  // Younger props hug the stem, below the high arches of the older ones.
  for(let i=0;i<4+stage;i++){
    const angle=start+GOLDEN*i
    const shoulder=out(knot,angle,r*1.14,-knot[1]*.34)
    const knee=out(shoulder,angle+.27,r*.58,-knot[1]*.36)
    const toe=out(knee,angle-.3,r*.63,-knee[1]-.08)
    g.branch([knot,shoulder,knee,toe],r*.47,r*.14,{bark:'root',flex:.02})
  }
}

const scarlet=['#db2821','#f3411c','#ed521b','#c9222e','#ff6529']

function poincianaSpray(g,end,a,size){
  const bend=out(end,a,size*.47,.11)
  const tip=out(end,a,size*.81,-.079)
  g.spray([end,bend,tip,out(tip,a,.13,g.between(-.19,.06))],size*.34,{
    form:'feather',side:side(a,-.08,g.spread(.68)),count:13,shade:g.spread(.16)-.08,flex:.86
  })
}

function poincianaFlowers(g,base,a,size){
  const knee=out(base,a,size*.41,.35),tip=out(knee,a,.24,.14)
  g.branch([base,knee,tip],.035,.013,{bark:'green',flex:.58})
  const color=g.pick(g.refined?['#db2821','#f3411c','#ed521b','#c9222e','#da3525']:scarlet)
  const width=size*g.between(.62,1.01)*(g.refined?1.04:1)
  g.cloud(knee,[width,width*(g.refined?.33:.41),width*(g.refined?.84:.71)],{
    form:'bloom',color,tilt:g.spread(.25),turn:-a,flex:.76,density:g.refined?1.01:1.19
  })
  g.accent(tip,.128,{form:'flower',color:'#ffad46',axis:direction(a,.74),flex:.74})
  if(g.refined){
    const spray=out(tip,a+.57,.36*size,.083)
    const center=out(spray,a+.72,.116,.015)
    g.spray([tip,spray,center],.23,{form:'bloom',count:6,color,flex:.76})
    g.accent(center,.081,{form:'flower',axis:direction(a+.57,1.13),color:'#ff8644',flex:.76})
  }
  if(g.random()<.58){
    const bud=out(knee,a+.92,.33,.13)
    g.spray([knee,bud],.24,{form:'bloom',color:g.pick(scarlet),count:6,flex:.78})
    g.accent(bud,.094,{form:'flower',axis:direction(a+.92,.62),color:'#ffd178',flex:.77})
  }
}

function poincianaPods(g,base,a){
  for(const sign of [-1,1]){
    const angle=a+sign*.71,hook=out(base,angle,.12,-.14)
    const mid=out(hook,angle,.08,-.32),tip=out(mid,angle,-.08,-g.between(.26,.41))
    g.branch([base,hook,mid,tip],.032,.017,{bark:'dark',bulge:.46,flex:.69})
  }
}

function poincianaCrest(g,from,a,level,r){
  const sweep=a+g.pick([-1,1])*g.between(.99,1.47),rise=level-from[1]
  const elbow=out(from,sweep,.57,rise*.49)
  const fork=out(elbow,sweep+.31,.24,rise*.24)
  const heart=out(fork,sweep-.24,.13,rise*.27)
  g.branch([from,elbow,fork,heart],r*.64,r*.22,{bark:'bark',flex:.33})
  g.cloud(heart,[1.06,.54,.87],{form:'leaf',turn:-sweep,tilt:g.spread(.19),shade:.02,flex:.64})
  poincianaFlowers(g,heart,sweep,.89)
  for(const sign of [-1,1]){
    const angle=sweep+sign*1.14
    const start=sign===1?heart:fork
    const joint=out(start,angle,.52,.09)
    const tip=out(joint,angle-.27,.47,g.between(.05,.46))
    g.branch([start,joint,tip],r*.24,.021,{bark:'dark',flex:.47})
    const size=g.between(.64,.95)
    g.cloud(tip,[size,size*.53,size*.83],{
      form:'leaf',turn:-angle,tilt:g.spread(.26),density:.93,shade:g.spread(.14),flex:.76
    })
    poincianaFlowers(g,tip,angle,size)
    poincianaSpray(g,tip,angle+.55,size)
    poincianaSpray(g,tip,angle-.61,size)
  }
}

function poincianaWing(g,from,a,run,rise,r){
  const bend=g.spread(.37)
  const knuckle=out(from,a+bend,run*.31,rise*.51)
  const elbow=out(from,a,run*.64,rise*.61)
  const wrist=out(from,a+bend*.31,run*.86,rise*.93)
  const end=out(from,a,run,rise)
  g.branch([from,knuckle,elbow,wrist,end],r,r*.21,{bark:'bark',flex:.24})
  const n=g.refined?3:g.count(3,4)
  for(let i=0;i<n;i++){
    const base=i===n-1?end:i===1?wrist:elbow
    const angle=a+(i%2===0?-1:1)*g.between(.41,1.39)
    const split=out(base,angle,g.between(.36,.78),.25)
    const tip=out(split,angle,g.between(.24,.56),g.between(.11,.47))
    g.branch([base,split,tip],r*.39,.028,{bark:'dark',flex:.42})
    const size=g.between(.81,1.19)
    g.cloud(tip,[size,size*.53,size*.76],{
      form:'leaf',turn:-angle,tilt:g.spread(.24),shade:g.spread(.15)-.07,flex:.66
    })
    for(const sign of [-1,1])poincianaSpray(g,tip,angle+sign*.69,size)
    if(i>0||g.random()<.65)poincianaFlowers(g,tip,angle,size)
    if(g.stage&&i===0&&g.random()<.65)poincianaPods(g,split,angle)
    if(i<2){
      const fork=out(split,angle+.89,.48,-.17),bud=out(fork,angle,.31,.16)
      g.branch([split,fork,bud],.051,.019,{bark:'dark',flex:.51})
      g.cloud(bud,[.64,.32,.52],{form:'leaf',turn:-angle,tilt:.17,shade:-.22,flex:.68})
      poincianaSpray(g,bud,angle+.36,.71)
    }
  }
  if(run>1.51)poincianaCrest(g,knuckle,a,end[1]+(g.refined?g.between(.36,.79):g.between(.61,1.27)),r)
  const spur=out(wrist,a+.76,.45,.32),leaf=out(spur,a-.24,.34,.18)
  g.branch([wrist,spur,leaf],r*.31,.018,{bark:'bark',flex:.46})
  g.cloud(leaf,[1.02,.41,.69],{form:'leaf',turn:-a,tilt:.19,shade:-.12,flex:.61})
  poincianaSpray(g,leaf,a+.78,.72)
}

export function flamboyant(g){
  const {stage}=g,a=heading(g),r=.28+.058*stage+g.spread(.028)
  const lean=g.between(.37,.96),foot=[0,.24,0]
  const bend=out(foot,a,lean*.44,.83,.14)
  const fork=out(foot,a,lean*.69,g.between(1.31,1.72))
  const crook=out(fork,a+.84,.32,.76),head=out(crook,a-.95,.41,.87)
  g.branch([[0,-.114,0],foot,bend,fork,crook,head],r,r*.49,{bark:'bark',flex:.13,flare:.64})
  roots(g,foot,r,7+stage)
  const n=(g.refined?4:g.count(4,5))+stage,start=g.random()*TAU,span=[2.19,2.86,3.37][stage]+g.spread(.18)
  for(let i=0;i<n;i++){
    const angle=start+i*TAU/n+g.spread(.17),from=along(fork,crook,g.random())
    const height=g.refined?4.47+.23*Math.cos(angle-a)+g.spread(.23):4.37+.39*Math.cos(angle-a)+g.spread(.42)
    poincianaWing(g,from,angle,span*g.between(.79,1.14),height-from[1],r*g.between(.46,.61))
  }
  poincianaWing(g,head,a+Math.PI,g.between(.81,1.43),g.between(1.36,1.91)-(g.refined?.24:0),r*.45)
  const knee=out(head,a+Math.PI,.48,.93,-.31)
  const center=out(knee,a+2.42,.51,g.between(.75,1.24)-(g.refined?.27:0))
  g.branch([head,knee,center],r*.44,r*.17,{bark:'bark',flex:.28})
  g.cloud(center,[1.34,.66,1.07],{form:'leaf',turn:-a,tilt:.11,shade:.13,flex:.67})
  for(let i=0;i<3;i++){
    const angle=start+i*GOLDEN
    const bud=out(center,angle,.51,g.between(.11,.38))
    g.branch([center,bud],r*.144,.026,{bark:'dark',flex:.48})
    poincianaFlowers(g,bud,angle,g.between(.87,1.11))
    poincianaSpray(g,bud,angle+.53,.72)
  }
}
