import {at,circle,forked,spiral,spray,stalk,trunk,twig} from './growth.js'

function acorns(g,from,a,size){
  const knot=twig(g,from,a,size*.66,-size*.42,.024,{bend:-.04})
  spray(g,knot,a+.75,.24,-.05,.15,{count:5})
  const stem=stalk(g,knot,a,g.between(.13,.21))
  const number=g.count(1,2)
  for(let i=0;i<number;i++){
    const nut=at(stem,a,.026,-.075,i===0?-.042:.042)
    const radius=g.between(.034,.049)
    const cap=at(nut,a,0,radius*.7)
    g.branch([stem,cap,nut],.009,.004,{flex:.76,bark:'green'})
    g.accent(nut,radius,{form:'fruit',color:g.pick(['#ac782b','#bb993d']),aspect:1.55,axis:[0,-1,0]})
    g.accent(cap,radius*1.1,{form:'bud',color:'#6c5420',aspect:.64,axis:[0,-1,0]})
  }
}

function oakCluster(g,from,a,size,shade){
  const r=size*g.between(.87,1.1)
  const tilt=g.spread(.32)
  g.cloud(from,[r*1.14,r*g.between(.79,.92),r*1.01],{turn:a+.24,shade,tilt,flex:.47})
  for(const sign of [-1,1]){
    const facing=a+sign*g.between(.34,1.25)
    const point=twig(g,from,facing,r*.79,r*g.between(.04,.44),.035,{flex:.5})
    if(sign===1){
      g.cloud(point,[r*.68,r*.51,r*.64],{turn:facing,tilt:-tilt+.14,shade:shade+.05,flex:.69})
    }
    spray(g,point,facing,r*.46,g.spread(.16),.19,{shade:shade-.06})
  }
}

export function oak(g){
  const size=g.between(.285,.352)*[.68,1,1.28][g.stage],spread=[.79,1,1.13][g.stage]
  const top=g.between(5.3,5.76)-g.stage*.1
  const stem=trunk(g,[1.58,2.19,2.91,3.67,4.37,top],size,{lean:.49,bow:.38,flare:.85,flex:.12})
  const heading=g.between(0,circle),count=g.count(6,7)+2*g.stage
  for(let i=0;i<count;i++){
    const t=i/(count-1),a=heading+i*spiral+g.spread(.29)
    const start=stem[Math.floor(t*4.29)],r=size*(.55-.29*t)
    const reach=spread*(3.09-1.28*t+.26*Math.sin(t*Math.PI))*g.between(.87,1.14)
    const crooked=g.pick([-1,1])*g.between(.25,.55)
    const fork=at(start,a,reach*.23,g.between(.46,.79),-crooked*.26)
    const elbow=at(start,a,reach*.49,.73+t*.44+g.spread(.2),crooked*.79)
    const knee=at(start,a,reach*.77,.83+t*.43+g.spread(.18),crooked*.59)
    const end=at(start,a,reach,1.37+t*.38+g.spread(.22),crooked*.76)
    g.branch([start,fork,elbow,knee,end],r,r*.28,{flex:.31,flare:.18})
    const lobe=g.between(.92,1.12)*(.96+.05*g.stage)
    oakCluster(g,end,a,lobe,t*.24-.1)
    const side=a-Math.sign(crooked)*g.between(.82,1.27)
    const offshoot=twig(g,knee,side,reach*.39,g.between(.29,.83),r*.44)
    oakCluster(g,offshoot,side,lobe*.79,t*.18-.12)
    const inner=a+Math.sign(crooked)*1.13
    const [up,back]=forked(g,elbow,inner,reach*.34,g.between(1,1.51),r*.56,Math.sign(crooked),{bend:-.12})
    oakCluster(g,up,inner,lobe*.96,t*.21-.06)
    g.cloud(back,[lobe*.95,lobe*.73,lobe*.85],{turn:inner,shade:t*.16-.14,tilt:.27,flex:.54})
    if(i%3!==0)g.cloud(knee,[lobe,lobe*.68,lobe*.78],{turn:a,shade:t*.13-.21,tilt:.29,flex:.37})
    if(i<g.stage*3)acorns(g,end,a,lobe)
    if(i%2===0){
      const bud=twig(g,fork,a+1.23,.36,.19,.037,{bend:-.13})
      spray(g,bud,a+1.57,.34,.12,.19,{shade:-.15})
    }
    if(g.stage===2&&i===1){
      const spur=twig(g,fork,a-.82,1.1,.02,.074,{bend:-.2,bark:'dark'})
      twig(g,spur,a-.96,.34,.2,.028,{bark:'dark'})
    }
  }
  oakCluster(g,stem[5],heading,1.39,.13)
  for(let i=0;i<3;i++){
    const a=heading+i*circle/3+g.spread(.26)
    const high=twig(g,stem[5],a,g.between(.91,1.36),g.between(.39,.89),.061)
    oakCluster(g,high,a,.98,.18)
  }
  // The shoulder on the side opposite the lean catches unobstructed light.
  const uphill=Math.atan2(stem[5][2],-stem[5][0])
  for(const sign of [-1,1]){
    const a=uphill+sign*.68
    const [main,side]=forked(g,stem[3],a,spread*2.15,1.54,size*.32,sign,{bend:-.11})
    oakCluster(g,main,a,1.06,.08)
    oakCluster(g,side,a+sign,.82,.02)
  }
}

// Beech leaves spread in two ranks along almost horizontal fans.
function beechFan(g,point,a,width,tilt,shade){
  const depth=width*g.between(.51,.68)
  g.cloud(point,[width*1.19,depth,width*.95],{turn:a,tilt,shade,flex:.63,density:1.12})
  for(const sign of [-1,1]){
    const angle=a+sign*g.between(.44,1.19)
    const tip=twig(g,point,angle,width*.87,-depth*g.between(.16,.49),.024,{bark:'silver'})
    if(sign<0)g.cloud(tip,[width*.69,depth*.61,width*.63],{turn:angle,shade:shade-.06,tilt:tilt-.17,flex:.74})
    spray(g,tip,angle,width*.43,tilt-.13,.17,{count:6,shade})
  }
}

export function beech(g){
  const girth=g.between(.21,.26)*[.7,1,1.2][g.stage],h=g.between(7.01,7.53)
  const stem=trunk(g,[1.83,2.77,3.71,4.81,5.91,h],girth,{lean:.32,bow:.21,bark:'silver',flare:.61})
  const turn=g.between(0,circle),n=g.count(11,13)+g.stage*2
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.2)
    const start=stem[Math.floor(t*4.85)]
    const reach=(1.87+.48*Math.sin(Math.PI*t)-.71*t*t)*g.between(.88,1.13)*(.82+.16*g.stage)
    const r=girth*(.43-.22*t),side=g.spread(.43)
    const rise=g.between(.72,1.24)+.26*t
    const joint=at(start,a,reach*.34,rise*.55,side*.33)
    const fork=at(start,a,reach*.68,rise*.91,side*.91)
    const end=at(start,a,reach,rise+g.spread(.21),side)
    g.branch([start,joint,fork,end],r,r*.19,{bark:'silver',flex:.43})
    const radius=g.between(.97,1.18)*(1-.21*t)
    beechFan(g,end,a,radius,t*.4-.21,t*.32-.18)
    const facing=a+g.pick([-1,1])*g.between(.84,1.4)
    const [branch,wing]=forked(g,joint,facing,radius*1.14,g.between(.83,1.29),r*.54,1,{bark:'silver'})
    beechFan(g,branch,facing,radius*.87,.23,t*.24-.06)
    g.cloud(wing,[radius*.73,.61,radius*.68],{turn:facing+.97,tilt:.15,shade:t*.17-.16})
    if(i%3===0||t>.61)g.cloud(fork,[radius*.86,.81,radius],{turn:a,tilt:.4,shade:t*.21-.19})
    if(i%3===1)g.cloud(joint,[radius,.91,radius*.81],{turn:a,tilt:-.38,shade:t*.17-.23})
  }
  g.cloud(stem[5],[1.09,.96,1.06],{shade:.14})
  for(let i=0;i<3;i++){
    const a=turn+i*circle/3
    const crown=twig(g,stem[5],a,g.between(.64,.95),g.between(.28,.65),.038,{bark:'silver'})
    beechFan(g,crown,a,.72,.23,.17)
    const [lead,split]=forked(g,stem[4],a+.82,1.07,1.28,.054,1,{bark:'silver'})
    g.cloud(lead,[.84,.92,.79],{turn:a,tilt:-.42,shade:.1})
    g.cloud(split,[.75,.58,.79],{turn:a+.89,tilt:.23,shade:.02})
  }
}
