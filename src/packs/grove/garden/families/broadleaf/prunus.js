import {at,circle,forked,roots,spiral,spray,stalk,tangent,trunk,twig} from './growth.js'

const petals=['#ffb6bc','#f68eab','#ffd7ce','#ffbdc9','#ee99b3']
const rose=['#ef91a5','#db708f','#f4acb5','#d97999','#f9b9ba','#e286a8']

function blossomSpur(g,from,a,radius){
  const tip=twig(g,from,a,radius*(g.refined?.87:.8),g.between(-.28,.21),.02,{bark:'dark',flex:.68})
  g.cloud(tip,[radius*.58,radius*.33,radius*.44],{
    form:'bloom',turn:a,tilt:-.18,color:g.pick(petals),shade:.06,flex:.79,density:1.04
  })
  if(g.refined){
    const end=twig(g,tip,a,.23,radius*.34,.012,{bark:'dark',flex:.73})
    const axis=at([0,1,0],a,.61)
    g.accent(end,.112+.054*g.detail(),{form:'flower',axis,color:g.pick(petals),flex:.8,style:'sakura'})
  }else spray(g,tip,a,.37,g.between(-.29,.19),.17,{form:'bloom',color:g.pick(petals),count:6})
  for(const sign of [-1,1]){
    const flower=twig(g,tip,a+sign*1.14,g.refined?.32+g.detail()*.12:.24,g.spread(.15),.011,{bark:'dark',flex:.71})
    const axis=at([0,0,0],a+sign*1.14,1,g.spread(.58))
    const size=g.refined?g.between(.103,.158):g.between(.059,.09)
    g.accent(flower,size,{form:'flower',axis,color:g.pick(petals),flex:.8,...(g.refined&&{style:'sakura'})})
  }
}

function blossomMass(g,from,a,size,shade){
  const color=g.pick(g.refined?rose:petals)
  const breath=g.refined?.82+.29*g.detail():1
  g.cloud(from,[size*1.13*breath,size*g.between(.51,.68),size*.91*breath],{
    form:'bloom',turn:a,tilt:g.spread(.27),color,shade:shade*(g.refined?.63:1),flex:.66,density:1.19
  })
}

// A low, twisting fork opens into an uneven fan. The youngest sprays of
// blossom sit against darker petals under the older limbs.
export function sakura(g){
  const bearing=g.spread(.59)+g.pick([0,Math.PI])
  const base=g.between(.178,.222)*[.68,1,1.25][g.stage],lean=g.between(.34,.59)
  const foot=[0,-.066,0],heel=at(foot,bearing,.07,.29,-.03)
  const elbow=at(heel,bearing,lean*.48,.6,.11)
  const fork=at(heel,bearing,lean,.99,-.1)
  const crook=at(fork,bearing,-.08,.61,-.12)
  const high=at(crook,bearing,-.43,.68,.22)
  const crown=at(high,bearing,.19,.98,.14)
  g.branch([foot,heel,elbow,fork,crook,high,crown],base,.039,{bark:'dark',flare:.36,flex:.23})
  roots(g,heel,base)
  const n=g.count(5,6)+2*g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=bearing+Math.PI+i*spiral+g.spread(.24)
    const start=[fork,fork,crook,high][Math.floor(t*3.93)]
    const fan=g.refined?1+.13*Math.cos(2*(bearing-a)):1
    const reach=(2.67-1.18*t)*g.between(.91,1.08)*(.76+.22*g.stage)*fan
    const rise=g.between(1.33,1.82)+(g.refined?.32*Math.sin(a)-.11*t:0)
    const side=g.pick([-1,1])*g.between(.19,.46)
    const first=at(start,a,reach*.32,rise*.55,side*.6)
    const split=at(start,a,reach*.55,rise*.7,side)
    const joint=at(start,a,reach*.82,rise*.71,side*.46)
    const tip=at(start,a,reach,rise,side*.23)
    const r=base*(.52-.26*t),shade=t*.2-.15
    g.branch([start,first,split,joint,tip],r,r*.18,{bark:'dark',flex:.39})
    const size=g.between(.81,1.06)
    blossomMass(g,tip,a,size,shade+.12)
    const b=a+Math.sign(side)*1.17
    const [cap,spur]=forked(g,split,b,.88,g.between(.76,1.31),r*.56,Math.sign(side),{bark:'dark',bend:-.15})
    blossomMass(g,cap,b,size*.93,shade+.15)
    blossomMass(g,spur,b+Math.sign(side),size*.72,shade)
    const opposite=a-Math.sign(side)*1.03
    const [branch,distal]=forked(g,joint,opposite,.71,g.between(-.16,.33),r*.47,-Math.sign(side),{bark:'dark'})
    g.cloud(branch,[.81,.46,.73],{form:'bloom',turn:a,tilt:-.21,color:g.refined?'#cb507c':'#e57398',shade,flex:.74})
    g.cloud(distal,[.67,.39,.61],{form:'bloom',turn:opposite,tilt:-.24,color:'#f08fa9',shade,flex:.78})
    blossomSpur(g,branch,opposite,.76)
    blossomSpur(g,tip,a+.26,size)
    blossomSpur(g,cap,b,size*.93)
    if(i%2===0){
      const bud=twig(g,first,a-.9,.35,.29,.021,{bark:'dark'})
      g.cloud(bud,[.31,.24,.28],{turn:a,tilt:.32,form:'bloom',color:'#d96889',shade:-.12})
      spray(g,bud,a-.9,.33,.15,.13,{form:'vine',color:'#939b47',count:5})
    }
  }
  blossomMass(g,crown,bearing,1.02,.08)
  for(let i=0;i<4;i++){
    const a=bearing+spiral*i
    const [peak,edge]=forked(g,crown,a,g.between(.64,1.17),g.between(.48,1.07),.038,-1,{bark:'dark'})
    blossomMass(g,peak,a,.89,.16)
    blossomMass(g,edge,a-.81,.69,.08)
    blossomSpur(g,peak,a,.72)
  }
}

function plumShoot(g,from,a,size,shade){
  g.cloud(from,[size*.78,size*1.16,size*.82],{turn:a,tilt:-.57,shade,flex:.76})
  for(const sign of [-1,1]){
    const b=a+sign*.72
    const end=twig(g,from,b,size*.54,g.between(.09,.49),.021,{bark:g.refined?'bark':'dark',flex:.7})
    if(sign>0)g.cloud(end,[.48,.37,.45],{turn:b,tilt:.45,shade:shade-.06,flex:.79})
    spray(g,end,b,size*.51,g.between(.19,.42),.16,{shade:shade+.02,botany:'plum'})
  }
}

export function cherryPlum(g){
  const r=g.between(.112,.147)*[.69,1,1.21][g.stage]
  const bark=g.refined?'bark':'dark'
  const stem=trunk(g,[.62,1.21,1.94,2.52,3.21,g.refined?4.7:4.14],r,{lean:.49,bow:.16,bark,flex:.38})
  const turn=g.between(0,circle),n=g.count(7,9)+2*g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.24)
    const start=stem[Math.floor(t*4.91)]
    const oval=g.refined?.93+.08*Math.sin(a*2)+.18*(1-t):1
    const reach=(1.61+.44*Math.sin(Math.PI*t)-.61*t)*g.between(.81,1.17)*(.78+.18*g.stage)*oval
    const rise=g.between(1.29,1.99)+(g.refined?.28+.13*Math.cos(a)-.38*t:0),side=g.spread(.41)
    const elbow=at(start,a,reach*.53,rise*.49,side*.52)
    const fork=at(start,a,reach*.77,rise*.68,side)
    const tip=at(start,a,reach,rise,side*.7)
    const base=r*(.52-.26*t),shade=t*.23-.17
    g.branch([start,elbow,fork,tip],base,.017,{flex:.61,bark})
    if(i%2===0&&(!g.refined||t>.28))g.cloud(fork,[.63,.69,.58],{turn:a,shade:shade-.06,tilt:-.59,flex:.65})
    const size=g.between(.54,.77)*(g.refined?.93+.12*g.detail():1)
    plumShoot(g,tip,a,size,shade+.11)
    const sign=g.pick([-1,1]),b=a+sign*1.14
    const [secondary,inner]=forked(g,elbow,b,.83,g.between(.88,1.46),base*.62,sign,{
      bend:-.16,bark:g.refined?'silver':bark
    })
    plumShoot(g,secondary,b,.7,shade+.07)
    g.cloud(inner,[.58,.44,.49],{turn:b+sign,tilt:.29,shade:shade-.08})
    const low=twig(g,fork,a-sign*.86,.73,g.between(-.15,.28),base*.53,{bark:g.refined?'silver':bark})
    g.cloud(low,[.72,.47,.59],{turn:a-sign*.86,tilt:-.23,shade,flex:.78})
    if(i>g.stage*6)continue
    for(const sign of [-1,1]){
      const root=g.refined&&sign===1?(i%2===0?secondary:tip):low
      const reachBy=g.refined?(sign<0?.39:.57)+.19*g.detail():.47
      const spur=twig(g,root,a+sign*.73,reachBy,-.35,.017,{bark:'dark',bend:0})
      if(g.refined){
        const angle=a+sign*.73
        const shoot=at(spur,angle,-.35,.17)
        g.spray([spur,shoot],.16,{botany:'plum',form:'leaf',side:tangent(angle),shade:.07,count:4})
      }
      const fruit=stalk(g,spur,a,g.between(.1,.18))
      g.accent(fruit,g.refined?.065+.026*g.detail():.059,{
        form:'fruit',color:g.pick(g.refined?['#db3524','#ec5528','#d3302b']:['#db343c','#e74937','#bd243a']),
        aspect:1.09,axis:[0,-1,0],
        ...(g.refined&&{style:'plum'})
      })
      if(g.refined&&g.stage&&sign<0&&i%3===0){
        const second=stalk(g,spur,a,.19,.16)
        g.accent(second,.071,{form:'fruit',style:'plum',color:'#d33927',axis:[0,-1,0]})
      }
    }
  }
  plumShoot(g,stem[5],turn,.83,.14)
  if(g.refined){
    for(let i=0;i<3;i++){
      const a=turn+spiral*i+.69
      const elbow=at(stem[4],a,.44,.73,.11)
      const end=at(elbow,a,.13,.98+.24*g.detail(),-.08)
      g.branch([stem[4],elbow,end],r*.23,.017,{bark:'silver',flex:.56})
      g.cloud(end,[.76,.72,.69],{turn:a,shade:.08,tilt:-.29,flex:.71})
      g.cloud(elbow,[.59,.49,.42],{turn:a,shade:-.03,tilt:.18,flex:.68})
      if(g.stage&&i!==1){
        const spur=twig(g,end,a-.61,.78,.26,.014,{flex:.61})
        spray(g,spur,a-2.81,.32,.11,.16,{botany:'plum',shade:.06})
        const plum=stalk(g,spur,a,.12)
        g.accent(plum,.083,{form:'fruit',style:'plum',color:'#dc4225',axis:at([0,-1,0],a,.18)})
      }
    }
  }
  for(let i=0;i<3;i++){
    const a=turn+i*spiral-.76
    const reach=g.refined?1.78+.22*i:1.57
    const [lead,spur]=forked(g,stem[3],a,.84,reach,r*.23,-1,{bark:'dark',bend:-.13})
    g.cloud(lead,[.69,.84,.59],{turn:a,tilt:-.43,shade:.09})
    g.cloud(spur,[.58,.65,.49],{turn:a-1.11,tilt:.27,shade:-.08})
  }
  for(let i=0;i<=g.stage;i++){
    const a=turn+i*2.15
    const tip=twig(g,[0,-.06,0],a,.49,g.between(.82,1.29),.032,{bark:'dark',bend:-.2})
    g.cloud(tip,[.26,.39,.3],{turn:a,tilt:-.36,shade:-.15})
    spray(g,tip,a,.34,.47,.16,{count:7,shade:-.08,botany:'plum'})
  }
}
