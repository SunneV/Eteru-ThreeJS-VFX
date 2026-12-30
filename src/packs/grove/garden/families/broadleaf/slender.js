import {at,circle,forked,spiral,spray,stalk,tangent,trunk,twig} from './growth.js'

// The long, dark terminal shoots turn down well beyond the last white fork.
function tassel(g,node,a,drop,shade){
  const elbow=at(node,a,.19,-.045,g.spread(.07))
  const hang=at(node,a,.36,-drop*.29,g.spread(.08))
  const tail=at(hang,a,g.between(-.02,.16),-drop*.71,g.spread(.13))
  g.branch([node,elbow,hang],.012,.004,{bark:'dark',flex:.83})
  const turn=a+g.spread(.65)
  g.spray([hang,at(hang,turn,.09,-drop*.32),tail],g.between(.13,.185),{
    form:'trail',flex:g.between(.86,1),count:g.count(6,10),side:tangent(turn),shade:shade-.04,
    ...(g.refined&&{botany:'birch'})
  })
  if(drop>1.27){
    g.cloud(hang,[.17,.38,.16],{form:'lance',turn:a,tilt:-.14,shade:shade-.07,flex:.86,density:.72})
    spray(g,elbow,a+.93,.17,-drop*.49,.16,{form:'vine',flex:.91,count:6,shade})
  }
}

function birchFan(g,start,a,reach,rise,base,shade){
  const side=g.spread(.35),up=g.between(.26,.55)
  const fork=at(start,a,reach*.36,rise*.52+up,side*.57)
  const crest=at(start,a,reach*.73,rise+up,side)
  const end=at(start,a,reach,rise,side*.62)
  g.branch([start,fork,crest,end],base,.012,{bark:'pale',flex:.66})
  const width=g.refined?g.between(.46,.69):g.between(.52,.79)
  g.cloud(crest,[width*1.34,width*.81,width],{form:'round',turn:a,shade,tilt:.13,density:.86,flex:.79})
  if(reach>1.17){
    const [high,low]=forked(g,fork,a+.84,.71,.61,.031,1,{bark:'dark',flex:.7})
    g.cloud(high,[.66,.52,.62],{form:'round',turn:a,shade:shade+.05,tilt:.29,density:.85,flex:.7})
    g.cloud(low,[.41,.63,.39],{form:'round',turn:a+1.23,shade:shade-.09,tilt:.43,density:.8,flex:.78})
  }
  const drop=g.between(.87,1.63)*(.85+.12*g.stage)*(g.refined?1.11:1)
  tassel(g,end,a,drop,shade-.03)
  for(const sign of [-1,1]){
    const facing=a+g.between(.77,1.2)*sign
    const tip=twig(g,crest,facing,g.between(.51,.81),g.spread(.29)-.1,.027,{bark:'dark',flex:.72})
    g.cloud(tip,[.68,.37,.45],{form:'round',turn:facing,tilt:-.66,shade:shade+.04,density:.79,flex:.84})
    tassel(g,tip,facing,drop*g.between(.61,1.18),shade)
    if(sign>0)tassel(g,tip,facing+.95,drop*.71,shade+.05)
  }
  if(g.stage&&g.random()<.66){
    const stalkEnd=stalk(g,end,a,.19)
    g.accent(stalkEnd,.032,{form:'bud',axis:[0,-1,0],aspect:3.3,color:'#c8943a',flex:.91})
    if(g.refined&&g.detail()<.48){
      const second=stalk(g,end,a,.27,.078)
      g.accent(second,.027,{form:'bud',axis:at([0,-1,0],a,0,0,.17),aspect:3.7,color:'#b47537',flex:.91})
    }
  }
}

export function birch(g){
  const h=g.between(7.7,8.48),r=g.between(.118,.151)*[.73,1,1.24][g.stage]
  const stem=trunk(g,[1.96,3.04,4.23,5.51,6.63,h],r,{lean:.86,bow:.2,bark:'pale',flex:.52,flare:.64})
  const turn=g.between(0,circle),n=g.count(8,9)+2*g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.31)
    const start=stem[Math.floor(t*4.77)]
    const reach=(1.87-.72*t)*g.between(.8,1.19)*(.84+.13*g.stage)
    const sweep=g.refined?.81*((t*4.77)%1-.5):0
    birchFan(g,start,a,reach,g.between(.86,1.42)+sweep,r*(.46-.23*t),t*.24-.11)
  }
  if(g.stage||g.random()<.49){
    const a=turn+1.63
    const crotch=at(stem[0],a,.74,1.84,.13)
    const middle=at(stem[0],a,1.22,3.44,-.15)
    const tip=at(stem[0],a,1.46,4.58,.08)
    g.branch([stem[0],crotch,middle,tip],r*.72,.024,{bark:'pale',flex:.51})
    birchFan(g,crotch,a+.45,1.09,.93,r*.24,-.05)
    birchFan(g,middle,a-1.17,.95,1.04,r*.24,.06)
    birchFan(g,tip,a,.68,.59,.023,.1)
  }
  g.cloud(stem[5],[.57,.79,.64],{turn,tilt:-.24,form:'round',shade:.17,flex:.88})
  for(let i=0;i<3;i++){
    const a=turn+circle*i/3
    const tip=twig(g,stem[5],a,.54,g.spread(.3),.028,{bark:'dark',flex:.81})
    tassel(g,tip,a,g.between(.62,1.04),.13)
  }
  // Short, shaded shoots hang between the two pale leaders.
  const count=g.refined?7:4
  for(let i=0;i<count;i++){
    const a=turn+spiral*i+.83,shade=i*.2/count-.12
    const riseBy=g.refined?1.02+.71*g.detail():1.16
    const reach=g.refined?.76+.68*g.detail():.89
    const [rise,fall]=forked(g,stem[1+Math.floor(i*3/count)],a,reach,riseBy,r*.25,-1,{bark:'dark',flex:.66})
    g.cloud(rise,[.72,g.refined?1.07:.87,.61],{form:'round',turn:a,tilt:-.45,shade,flex:.74})
    g.cloud(fall,[.52,.68,.43],{form:'round',turn:a-1,tilt:.29,shade:shade-.09,flex:.78})
    tassel(g,fall,a-.94,g.between(.85,1.27),shade)
  }
  if(g.refined){
    for(let i=0;i<2;i++){
      const angle=turn+.73+spiral*i
      const [tip,side]=forked(g,stem[2+i],angle,.79,1.39-.37*i,.039,1,{bark:'dark',flex:.7})
      g.cloud(tip,[.69,.84,.64],{turn:angle,tilt:-.43,shade:.03,flex:.76})
      g.cloud(side,[.59,.48,.41],{turn:angle+.91,tilt:.16,shade:-.06,flex:.83})
      tassel(g,tip,angle,.97,.07)
    }
  }
}

// A long ascending lateral and its short parallel side shoot build a column.
// Narrowing both reach and foliage width keeps the tip free of a heavy cap.
export function poplar(g){
  const h=g.between(8.59,9.07),r=g.between(.162,.207)*[.65,1,1.23][g.stage]
  const stem=trunk(g,[.91,2.1,3.49,4.91,6.38,h],r,{lean:.26,bow:.12,flex:.42})
  const turn=g.between(0,circle),n=g.count(17,19)+3*g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.22)
    const node=stem[Math.floor(t*4.95)]
    const profile=.89+.24*Math.sin(t*Math.PI)-.29*t**3+(g.refined?.092*Math.sin(a*2)-.075*t**4:0)
    const reach=profile*g.between(.62,.95)*(.78+.18*g.stage)
    const rise=g.between(1.93,2.83)*(1-.18*t)+(g.refined?.57*((t*4.95)%1-.5):0)
    const drift=g.spread(.2),base=r*(.37-.15*t)
    const bend=at(node,a,reach*.6,rise*.26,drift*.49)
    const joint=at(node,a,reach*.93,rise*.64,drift)
    const end=at(node,a,reach,rise,drift*.73)
    g.branch([node,bend,joint,end],base,.012,{flex:.61})
    const width=profile*g.between(.34,.51)
    // Young outer shoots show their pale undersides along the column.
    // A short band crosses the lower branches above the exposed trunk.
    const face=g.refined?.5+.5*Math.cos(a*3+1.86*t):0
    const lift=g.refined?(.033+.149*face)*(1-.67*t):0
    g.cloud(joint,[width,.49*rise,width*1.23],{
      form:'round',turn:a,tilt:-g.between(.05,.24),shade:t*.23-.13+lift,flex:.74
    })
    const angle=a+g.pick([-1,1])*1.34
    const tip=twig(g,bend,angle,.45,rise*.52,base*.55,{bend:0,flex:.64})
    g.cloud(tip,[width*.84,rise*.35,width],{turn:angle,tilt:-.23,shade:t*.2-.13+.47*lift,form:'round',flex:.77})
    const edge=twig(g,joint,a-.94,.27,rise*.31,base*.41,{bend:0,flex:.71})
    g.cloud(edge,[width*.82,rise*.26,width*.69],{turn:a-.94,tilt:-.31,shade:t*.18-.05+lift,form:'round',flex:.79,
      ...(face>.72?{color:'#67a345'}:{})})
    spray(g,tip,angle,.16,rise*.36,width*.46,{count:8,flex:.94,botany:'poplar',
      ...(face>.33?{color:'#92bb6d',shade:.045}:{})})
    spray(g,end,a,.14,g.between(.39,.72),width*.46,{count:7,flex:.96,shade:.14,botany:'poplar'})
  }
  g.cloud(stem[5],g.refined?[.36,.71,.32]:[.47,.94,.46],{form:'round',shade:.17,flex:.86})
  for(let i=0;i<5;i++){
    const a=turn+spiral*i
    const tip=twig(g,stem[4],a,g.between(.31,.52),h-stem[4][1]-.39+g.spread(.39),.037,{bend:0,flex:.73})
    g.cloud(tip,g.refined?[.24,.64,.27]:[.29,.83,.31],{form:'round',turn:a,tilt:.16,shade:.08,flex:.81})
    spray(g,tip,a,.09,g.between(.61,.97),.17,{flex:.97,count:9,shade:.11,botany:'poplar'})
  }
  if(g.refined){
    for(let i=0;i<4;i++){
      const a=turn+spiral*i+.58
      const tip=twig(g,stem[5],a,.22+.18*g.detail(),.22+.16*i,.013,{bend:-.09,flex:.82})
      spray(g,tip,a,.14,.28+.16*g.detail(),.16,{botany:'poplar',shade:.17,flex:.98})
      const rise=twig(g,stem[i],a,.87+g.detail()*.31,1.43+.58*g.detail(),.021,{bend:-.14,flex:.69})
      spray(g,rise,a,.31,.89,.23,{botany:'poplar',shade:.04,flex:.93})
    }
  }
}
