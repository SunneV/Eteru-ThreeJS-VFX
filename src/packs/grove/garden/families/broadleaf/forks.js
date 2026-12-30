import {at,circle,forked,spiral,spray,stalk,tangent,trunk,twig} from './growth.js'

function samaras(g,from,a,size){
  const twigEnd=twig(g,from,a,size*(g.refined?.84:.68),-size*(g.refined?.49:.44),.023,{bend:-.04})
  const stem=stalk(g,twigEnd,a,.12),wing=g.pick(['#bd853a','#cda250','#c6a567'])
  if(g.refined){
    const tip=at(twigEnd,a+.77,.28,-.087)
    g.spray([twigEnd,at(twigEnd,a+.77,.12,.03),tip],.25,{form:'leaf',botany:'maple',side:tangent(a+.77),count:5})
  }
  for(const sign of [-1,1]){
    const angle=a+sign*1.35
    const nut=at(stem,angle,.034)
    g.branch([stem,nut],.006,.004,{bark:'green',flex:.77})
    g.accent(nut,g.refined?.036:.031,{form:'fruit',color:'#b88737'})
    spray(g,nut,angle,g.refined?.241:.166,-.08,g.refined?.083:.059,{
      form:'strap',color:wing,count:4,flex:.92,botany:'samara'
    })
  }
}

// Opposite forks rotate by a quarter turn on each successive level.
export function maple(g){
  const r=g.between(.206,.253)*[.71,1,1.21][g.stage]
  const stem=trunk(g,[1.76,2.4,3.24,4.07,5.08,6.11],r,{lean:.37,bow:.19})
  const turn=g.between(0,circle),pairs=4+Math.min(1,g.stage)
  for(let i=0;i<pairs;i++){
    const t=i/(pairs-1),start=stem[i]
    const bearing=turn+i*Math.PI*.53+g.spread(.22)
    const span=(1.74+.61*Math.sin(Math.PI*t)-.55*t*t)*(.81+.18*g.stage)*(g.refined?.98+.11*t:1)
    for(const sign of [-1,1]){
      const a=bearing+sign*Math.PI*.5+g.spread(.18)
      const shoulder=g.refined?.92+.16*g.detail()+.11*Math.sin(2*a):1
      const reach=span*g.between(.84,1.16)*shoulder
      const rise=g.between(1,1.56)+(g.refined?.34*Math.sin(2.7*a)+.17*(1-t):0)
      const base=r*(.49-.22*t),side=g.spread(.38)
      const fork=at(start,a,reach*.42,rise*.52,side*.44)
      const joint=at(start,a,reach*.84,rise*.71,side)
      const tip=at(start,a,reach,rise,side*.84)
      g.branch([start,fork,joint,tip],base,base*.22,{flex:.4})
      const radius=g.between(.82,1.05)*(g.refined?1.06-.22*t*g.detail():1),shade=t*.21-.1
      g.cloud(tip,[radius*1.09,radius*.77,radius*.93],{turn:a,shade,tilt:.29,flex:.71})
      for(const wing of [-1,1]){
        const b=a+wing*g.between(.92,1.19)
        const [end,lower]=forked(g,joint,b,radius*1.04,g.between(.21,.76),base*.49,wing,{bend:-.09})
        const fresh=g.refined&&t>.3&&wing===sign
        const pigment=fresh?{color:g.pick(['#559534','#658e2f','#4da739'])}:{}
        const span=g.refined?.71+.57*g.detail():1
        g.cloud(end,[.84*span,.55,.72*span],{turn:b,tilt:.28,shade:shade-.03,...pigment})
        g.cloud(lower,[.58,.44,.51],{turn:b+wing,tilt:-.26,shade:shade-.09})
        const fringe=twig(g,end,b,.67,.14,.026)
        if(g.refined){
          spray(g,fringe,b,.39,-.14,.36,{shade,botany:'maple'})
          spray(g,fringe,b+wing*1.35,.27,.15,.25,{shade:shade+.06,botany:'maple'})
        }else if(wing===sign){
          for(let j=-2;j<=2;j++){
            spray(g,fringe,b+j*.55,.26-.041*Math.abs(j),-.13,.091,{form:'strap',count:4,shade})
          }
        }else spray(g,fringe,b,.33,g.spread(.18),.19,{shade:shade+.02})
      }
      const [high,inner]=forked(g,fork,a+sign*1.17,.69,g.between(1,1.43),base*.51,sign,{bend:-.08})
      const height=g.refined?.83+.41*g.detail():1
      g.cloud(high,[.92,.87*height,.82],{turn:a,tilt:.34,shade:shade+.08})
      g.cloud(inner,[.7,.53,.74],{turn:a-.78,tilt:-.29,shade:shade-.11})
      if(i<=g.stage+1)samaras(g,tip,a,radius)
    }
  }
  g.cloud(stem[5],g.refined?[1.5,1.04,1.24]:[1.16,1.05,1.09],{shade:.14})
  for(let i=0;i<g.stage+2;i++){
    const a=turn+i*spiral
    const high=twig(g,stem[5],a,g.between(.57,.98),g.between(.48,.91)*(g.refined?.76:1),.046)
    const hue=g.refined&&i===0?{color:'#76a435'}:{}
    g.cloud(high,[.74,.61,.71],{turn:a,shade:.19,tilt:.12,...hue})
  }
  if(g.refined){
    for(let i=0;i<5;i++){
      const a=turn+spiral*i+.51
      const [lead,split]=forked(g,stem[3],a,1.83,1.61+.56*g.detail(),r*.23,1)
      g.cloud(lead,[1.03,.86,.97],{turn:a,tilt:.37,shade:.09})
      g.cloud(split,[.75,.54,.67],{turn:a+.92,tilt:-.13,shade:-.03})
      spray(g,lead,a,.42,-.19,.25,{botany:'maple',shade:.08})
    }
  }
}

function pinnae(g,tip,a,shade){
  const radius=g.refined?g.between(.58,.93):g.between(.66,.84)
  const texture=g.refined?.74+.38*g.detail():1
  g.cloud(tip,[radius,.47*texture,radius*.89*texture],{form:'lance',turn:a,tilt:.32,shade,density:.94,flex:.78})
  for(const sign of [-1,1]){
    const angle=a+sign*.86
    const leaves=twig(g,tip,angle,g.refined?radius*(.54+.46*g.detail()):.56,g.between(-.19,.24),.018,{flex:.74})
    if(sign>0)g.cloud(leaves,[.46,.31,.4],{form:'lance',turn:angle,tilt:-.21,shade:shade-.07,flex:.81})
    const reach=g.refined?g.between(.39,.82):g.between(.47,.67)
    spray(g,leaves,angle,reach,g.between(-.3,.09),.234,{form:'lance',count:6,shade,botany:'ash'})
  }
}

export function ash(g){
  const r=g.between(.178,.23)*[.69,1,1.18][g.stage]
  const stem=trunk(g,[2.43,3.09,3.84,4.68,5.73,6.88],r,{lean:.51,bow:.23,flex:.29})
  const turn=g.between(0,circle),n=g.count(6,7)+g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+i*spiral+g.spread(.26),start=stem[Math.floor(t*4.44)]
    const reach=(2.54-.91*t)*g.between(.83,1.16)*(.79+.19*g.stage)*(g.refined?.97+.16*Math.sin(2*a):1)
    const rise=g.between(1.42,2.17)+(g.refined?.49*(1-t)+.28*Math.cos(3*a):0),side=g.spread(.47)
    const elbow=at(start,a,reach*.31,rise*.32,side*.43)
    const fork=at(start,a,reach*.74,rise*.49,side)
    const joint=at(start,a,reach*.94,rise*.77,side*.8)
    const tip=at(start,a,reach,rise,side*.76)
    const base=r*(.49-.24*t),shade=t*.23-.15
    g.branch([start,elbow,fork,joint,tip],base,.019,{flex:.48})
    pinnae(g,tip,a,shade+.1)
    if(i%2===0)g.cloud(fork,[.82,.54,.67],{form:'lance',turn:a,tilt:.38,shade:shade-.06,flex:.63})
    for(const sign of [-1,1]){
      const b=a+sign*g.between(.86,1.4)
      const diverge=g.refined?.74+.69*g.detail():1.04
      const [arm,inner]=forked(g,fork,b,diverge,g.between(.5,1.01),base*.53,sign,{bend:-.14})
      pinnae(g,arm,b,shade)
      g.cloud(inner,[.61,.39,.5],{form:'lance',turn:b+sign,tilt:.19,shade:shade-.09,flex:.69})
      const lift=g.refined?g.between(.46,1.49):g.between(.74,1.14)
      const opposite=twig(g,joint,b,.66,lift,base*.39,{bend:-.11})
      pinnae(g,opposite,b,shade+.08)
      if(sign===1&&g.stage){
        const cluster=twig(g,arm,b,.42,-.19,.021)
        const end=at(cluster,b,.07,-.41,.03)
        g.spray([cluster,at(cluster,b,.08,-.24),end],.16,{
          form:'bloom',count:7,side:tangent(b),color:'#a7ab48',flex:.93,...(g.refined&&{botany:'keys'})
        })
      }
    }
  }
  pinnae(g,stem[5],turn,.12)
  for(let i=0;i<4;i++){
    const a=turn+i*spiral-.8
    const [high,low]=forked(g,stem[2+Math.floor(i*.72)],a,1.21,1.58,r*.26,1,{bend:-.14})
    g.cloud(high,[.88,.69,.76],{form:'lance',turn:a,tilt:.37,shade:i*.05-.07,flex:.68})
    g.cloud(low,[.69,.49,.61],{form:'lance',turn:a+.92,tilt:.27,shade:i*.04-.17,flex:.73})
  }
  for(let i=0;i<4;i++){
    const a=turn+i*spiral
    const height=g.refined?.31+.26*Math.cos(a):0
    const high=twig(g,stem[5],a,g.between(.59,1.03),g.between(.56,1.19)+height,.039,{bend:-.11})
    pinnae(g,high,a,.16)
  }
  if(g.refined){
    const stemTip=twig(g,stem[5],turn-.7,.45,.83,.052,{bend:-.11})
    g.cloud(stemTip,[.78,.64,.74],{turn,tilt:.39,shade:.09,form:'lance'})
    for(let i=0;i<3;i++){
      const a=turn+spiral*i+.52
      const [rise,split]=forked(g,stem[2+i%2],a,1.48+.38*g.detail(),1.77,r*.19,1,{bend:-.13})
      g.cloud(rise,[.91,.54,.72],{turn:a,tilt:.46,shade:.01,form:'lance'})
      g.cloud(split,[.53,.39,.61],{turn:a+1.06,tilt:.17,shade:-.12,form:'lance'})
      spray(g,split,a+1.16,.65,-.08,.24,{botany:'ash',shade:-.06})
    }
  }
}
