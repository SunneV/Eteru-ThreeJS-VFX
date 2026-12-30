import {at,circle,forked,spiral,spray,stalk,trunk,twig} from './growth.js'

function acorns(g,from,a,size){
  const knot=twig(g,from,a,size*(g.refined?.85:.66),-size*(g.refined?.53:.42),.024,{bend:-.04})
  spray(g,knot,a+.75,.24,-.05,.15,{count:5,botany:'oak'})
  const stem=stalk(g,knot,a,g.between(.13,.21))
  const number=g.count(1,2)
  for(let i=0;i<number;i++){
    const side=g.refined?.065:.042
    const nut=at(stem,a,.026,g.refined?-.122:-.075,i===0?-side:side)
    const radius=g.refined?g.between(.045,.061):g.between(.034,.049)
    const cap=at(nut,a,0,radius*.7)
    g.branch([stem,cap,nut],.009,.004,{flex:.76,bark:'green'})
    g.accent(nut,radius,{form:'fruit',color:g.pick(['#ac782b','#bb993d']),aspect:1.55,axis:[0,-1,0]})
    g.accent(cap,radius*1.1,{form:'bud',color:'#6c5420',aspect:.64,axis:[0,-1,0]})
  }
}

function oakCluster(g,from,a,size,shade){
  const r=size*g.between(.87,1.1)
  const tilt=g.spread(.32)
  const depth=g.refined?g.between(.56,.82):g.between(.79,.92)
  g.cloud(from,[r*1.14,r*depth,r*1.01],{turn:a+.24,shade,tilt,flex:.47})
  for(const sign of [-1,1]){
    const facing=a+sign*g.between(.34,1.25)
    const point=twig(g,from,facing,r*.79,r*g.between(.04,.44),.035,{flex:.5})
    if(sign===1){
      g.cloud(point,[r*.68,r*.51,r*.64],{turn:facing,tilt:-tilt+.14,shade:shade+.05,flex:.69})
    }
    spray(g,point,facing,r*.46,g.spread(.16),g.refined?.24:.19,{shade:shade-.06,botany:'oak'})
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
    const arm=g.refined?1+.12*(1-t)+.066*Math.cos(a*2):1
    const reach=spread*(3.09-1.28*t+.26*Math.sin(t*Math.PI))*g.between(.87,1.14)*arm
    const crooked=g.pick([-1,1])*g.between(.25,.55)
    const fork=at(start,a,reach*.23,g.between(.46,.79),-crooked*.26)
    const arc=g.refined?.28*(1-t)+.16*Math.sin(a*3.1):0
    const elbow=at(start,a,reach*.49,.73+t*.44+g.spread(.2)+arc,crooked*(g.refined?1.18:.79))
    const knee=at(start,a,reach*.77,.83+t*.43+g.spread(.18)+arc*.56,crooked*(g.refined?.22:.59))
    const end=at(start,a,reach,1.37+t*.38+g.spread(.22)+arc,crooked*.76)
    g.branch([start,fork,elbow,knee,end],r,r*.28,{flex:.31,flare:.18})
    const lobe=g.between(.92,1.12)*(.96+.05*g.stage)
    oakCluster(g,end,a,lobe,t*.24-.1)
    const side=a-Math.sign(crooked)*g.between(.82,1.27)
    const offshoot=twig(g,knee,side,reach*.39,g.between(.29,.83),r*.44)
    oakCluster(g,offshoot,side,lobe*(g.refined?.66+.19*t:.79),t*.18-.12)
    const inner=a+Math.sign(crooked)*1.13
    const [up,back]=forked(g,elbow,inner,reach*.34,g.between(1,1.51),r*.56,Math.sign(crooked),{bend:-.12})
    oakCluster(g,up,inner,lobe*.96,t*.21-.06)
    const skirt=g.refined?.63+.34*t:1
    g.cloud(back,[lobe*.95,lobe*.73*skirt,lobe*.85],{turn:inner,shade:t*.16-.14,tilt:.27,flex:.54})
    if(i%3!==0&&(!g.refined||t>.28))g.cloud(knee,[lobe,lobe*.68*skirt,lobe*.78],{turn:a,shade:t*.13-.21,tilt:.29,flex:.37})
    if(i<g.stage*3)acorns(g,end,a,lobe)
    if(g.refined&&t<.62){
      const bearing=inner+g.detail()*.47
      const spur=at(knee,bearing,.53,.26,.08)
      const shoot=at(spur,bearing,.46,.17+.39*g.detail(),-.13)
      g.branch([knee,spur,shoot],r*.35,.016,{flex:.61})
      g.cloud(shoot,[.48,.29,.45],{turn:bearing,tilt:.28,shade:-.12,flex:.64})
    }
    if(i%2===0){
      const bud=twig(g,fork,a+1.23,.36,.19,.037,{bend:-.13})
      spray(g,bud,a+1.57,.34,.12,.19,{shade:-.15,botany:'oak'})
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
  const depth=width*(g.refined?g.between(.52,.81):g.between(.51,.68))
  const high=g.refined&&shade>.027
  const flush=high&&Math.cos(a*2.35)>.28?{color:'#477c2e',shade:-.23}:{}
  const fan=high?[width*1.29,.87*depth,width*.71]:[width*1.19,depth,width*.95]
  g.cloud(point,fan,{turn:a,tilt,shade,flex:.63,density:1.12,...flush})
  for(const sign of [-1,1]){
    const angle=a+sign*g.between(.44,1.19)
    const tip=twig(g,point,angle,width*.87,-depth*g.between(.16,.49),.024,{bark:'silver'})
    if(sign<0)g.cloud(tip,[width*.69,depth*.61,width*.63],{turn:angle,shade:shade-.06,tilt:tilt-.17,flex:.74})
    spray(g,tip,angle,width*.43,tilt-.13,g.refined?.207:.17,{count:6,shade,botany:'beech'})
    if(g.refined&&g.stage&&sign>0&&width>.91&&g.detail()<.41){
      const fruit=stalk(g,tip,angle,.19)
      g.accent(fruit,.057,{form:'bud',axis:[0,-1,0],aspect:1.24,color:'#996139'})
      const end=at(fruit,angle,.035,-.08)
      g.spray([fruit,end],.09,{form:'bloom',count:5,side:[0,0,1],color:'#a48a39'})
    }
  }
}

export function beech(g){
  const girth=g.between(.21,.26)*[.7,1,1.2][g.stage],h=g.between(7.01,7.53)
  const stem=trunk(g,[1.83,2.77,3.71,4.81,5.91,h],girth,{lean:.32,bow:.21,bark:'silver',flare:.61})
  const turn=g.between(0,circle),n=g.count(11,13)+g.stage*2
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.2)
    const start=stem[Math.floor(t*4.85)]
    const sweep=g.refined?.93+.22*Math.sin(Math.PI*t)-.07*t:1
    const reach=(1.87+.48*Math.sin(Math.PI*t)-.71*t*t)*g.between(.88,1.13)*(.82+.16*g.stage)*sweep
    const r=girth*(.43-.22*t),side=g.spread(.43)
    const rise=g.between(.72,1.24)+.26*t+(g.refined?((t*4.85)%1-.49)*.77+.47*(1-t)**2:0)
    const joint=at(start,a,reach*.34,rise*.55,side*.33)
    const fork=at(start,a,reach*.68,rise*.91,side*.91)
    const end=at(start,a,reach,rise+g.spread(.21),side)
    g.branch([start,joint,fork,end],r,r*.19,{bark:'silver',flex:.43})
    const radius=g.between(.97,1.18)*(1-.21*t)*(g.refined?.98+.11*Math.sin(2*a):1)
    beechFan(g,end,a,radius,t*.4-.21,t*.32-.18)
    const facing=a+g.pick([-1,1])*g.between(.84,1.4)
    const [branch,wing]=forked(g,joint,facing,radius*1.14,g.between(.83,1.29),r*.54,1,{bark:'silver'})
    beechFan(g,branch,facing,radius*.87,.23,t*.24-.06)
    g.cloud(wing,[radius*.73,.61,radius*.68],{turn:facing+.97,tilt:.15,shade:t*.17-.16})
    if(i%3===0||t>.61)g.cloud(fork,[radius*.86,.81,radius],{turn:a,tilt:.4,shade:t*.21-.19})
    if(i%3===1&&(!g.refined||t>.28))g.cloud(joint,[radius,.91,radius*.81],{turn:a,tilt:-.38,shade:t*.17-.23})
  }
  g.cloud(stem[5],g.refined?[.83,.91,.74]:[1.09,.96,1.06],{shade:g.refined?-.07:.14})
  for(let i=0;i<3;i++){
    const a=turn+(g.refined?i*spiral:i*circle/3)
    const rise=g.refined?.52-.35*i:0
    const reach=g.between(.64,.95)*(g.refined?.84+.27*i:1)
    const crown=twig(g,stem[5],a,reach,g.between(.28,.65)+rise,.038,{bark:'silver'})
    beechFan(g,crown,a,g.refined?.89-.097*i:.72,.23,.17)
    const [lead,split]=forked(g,stem[4],a+.82,1.07,g.refined?.87+.19*i:1.28,.054,1,{bark:'silver'})
    g.cloud(lead,[.84,.92,.79],{turn:a,tilt:-.42,shade:.1})
    g.cloud(split,[.75,.58,.79],{turn:a+.89,tilt:.23,shade:.02})
  }
  if(g.refined){
    // Tall, oblique fans stitch together the low skirts and the steep crown.
    for(let i=0;i<7;i++){
      const a=turn+spiral*i+.73
      const tier=i%3,reach=2.12-.24*tier
      const [tip,low]=forked(g,stem[1+tier],a,reach,1.39+.68*g.detail(),.061,i%2?1:-1,{bark:'silver'})
      g.cloud(tip,[1.09,1.11,.81],{turn:a,tilt:-.39,shade:-.1+.065*tier,flex:.62})
      g.cloud(low,[.77,.68,.71],{turn:a+1.04,tilt:.36,shade:-.14,flex:.74})
      spray(g,low,a+1.08,.72,-.34,.19,{botany:'beech',shade:-.08})
    }
    // The highest sprays overlap off-centre, leaving a dark cleft back to the leader.
    for(let i=0;i<4;i++){
      const a=turn+.71+i*spiral+.28*Math.sin(i*1.52)
      const end=twig(g,stem[5],a,.97+.51*g.detail(),.28+.47*g.detail()-.13*i,.031,{bark:'silver'})
      const leaf=twig(g,end,a-.84,.46,-.08,.015,{bark:'silver'})
      g.cloud(end,[.76,.43,.59],{turn:a-.24,tilt:-.16,shade:.015})
      g.cloud(leaf,[.49,.24,.31],{turn:a-.86,tilt:-.31,color:i%2?'#69962a':'#53892b',shade:-.21})
      spray(g,leaf,a-.81,.46,-.09,.23,{botany:'beech',shade:.09})
    }
  }
}
