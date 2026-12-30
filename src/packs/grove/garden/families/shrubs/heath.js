import {circle,spiral,sprig,step,stock,tangent,twig} from './habit.js'

const lavenderInks=[
  ['#503195','#7856d7','#a889f1','#ceadff'],
  ['#592a83','#8541ba','#ba75dd','#ebb6ff']
]

// The first wheel of florets opens below the denser, two-toned spike.
function lavenderSpike(g,foot,a,reach,rise,inks){
  const blade=step(foot,a,reach*.44,rise*.334,g.spread(.031))
  const neck=step(foot,a,reach*.792,rise*.715,g.spread(.017))
  const joint=step(neck,a,reach*.117,rise*.143)
  const tip=step(joint,a,reach*.091,rise*.137)
  const flex=g.between(.812,.976),r=g.between(.021,.029)
  const tilt=-Math.atan2(reach*.208,rise*.28)
  g.branch([foot,blade,neck,joint,tip],.0032,.00094,{bark:'green',flex:flex*.864})
  g.cloud(joint,[r,.139*rise,r*.927],{form:'bloom',turn:-a,tilt,color:g.pick(inks.slice(1,3)),flex,density:1.28})
  g.spray([neck,joint,tip],r*2.15,{form:'bloom',color:inks[2],side:tangent(a),count:11,flex})
  if(g.refined){
    const lip=step(joint,a+1.93,r*.83,.018*rise)
    g.accent(lip,r*.64,{form:'flower',axis:step([0,0,0],a+1.93,.84,.54),color:inks[2],flex})
  }
  g.accent(neck,r*.728,{form:'flower',axis:step([0,0,0],a,.6,.8),color:inks[0],flex})
  const facing=step([0,0,0],a,.8,.6)
  g.accent(tip,r*.342,{form:'flower',axis:facing,color:g.pick(inks.slice(1)),flex})
  sprig(g,blade,a+g.spread(.94),.047,g.between(.037,.081),.046,
    {form:'lance',count:5,shade:g.between(.04,.137),flex:.783})
}

export function lavender(g){
  const {stage,between,spread}=g
  const n=g.count(8,10)+2*stage,phase=between(0,circle)
  const height=between(.522,.641),width=between(.23,.317)+stage*.041
  const inks=g.pick(lavenderInks),base=stock(g,.026+.007*stage,.042)
  for(let i=0;i<n;i++){
    const a=phase+i*spiral+spread(.191),t=(i+.17)/n,reach=width*Math.sqrt(t)
    const knee=step(base,a,reach*.549,between(.034,.083),spread(.039))
    const hand=step(knee,a,reach*.451,between(.078,.132),spread(.037))
    g.branch([base,knee,hand],.012+stage*.002,.004,{flex:.426})
    g.cloud(knee,[.141,Math.min(.091,knee[1]*.851),.109],{form:'lance',turn:-a,shade:-.153,flex:.491})
    g.cloud(hand,[.146,.116,.104],{form:'lance',turn:-a,tilt:.578,shade:spread(.104),flex:.651})
    const count=g.count(3,5)
    for(let j=0;j<count;j++){
      const b=a+(j-.5*(count-1))*.773+spread(.213)
      const foot=twig(g,j===0?knee:hand,b,between(.044,.109),between(.016,.052),.0057,.53,'green')
      sprig(g,foot,b,.094,between(.064,.137),.112,{form:'lance',count:9,shade:.152,flex:.769})
      const rise=height*(1.027-.432*t+.061*Math.cos(a-phase))*between(.79,1.156)
      const arch=g.refined?1+.13*Math.cos(2.73*i+.74*j)-.06*(j%2):1
      lavenderSpike(g,foot,b+spread(.617),between(.067,.153)+.15*t,rise*arch,inks)
    }
  }
}

const heatherInks=[
  ['#b73770','#de538c','#fa92b8','#ffc4cd'],
  ['#913579','#b84cac','#e089d7','#ffcae5']
]

// Short one-sided racemes grow beyond the dense opposing scales.
function heatherSprig(g,root,a,reach,rise,inks){
  const joint=step(root,a,reach*.46,rise*.379,g.spread(.023))
  const hand=step(root,a,reach*.823,rise*.742)
  const tip=step(root,a,reach,rise)
  const side=tangent(a),flex=g.between(.679,.892),r=g.between(.018,.029)
  g.branch([root,joint,hand,tip],.0042,.0012,{bark:'green',flex:flex*.846})
  g.spray([root,joint,hand],r*2.91,{form:'scale',side,count:11,shade:g.spread(.152),flex})
  const b=a+g.spread(.588),axis=step([0,0,0],b,.8,-.6)
  const first=step(joint,b,r*.44,rise*.078),last=step(tip,b,r*.238,-rise*.055)
  const color=g.pick(inks.slice(1,3))
  g.spray([joint,first,hand,last],r*2.331,{form:'bloom',side,count:12,color,flex})
  const tilt=-Math.atan2(reach*.54,rise*.608),turn=-a
  g.cloud(hand,[r,rise*.223,r*.92],{form:'bloom',color,flex,turn,tilt,density:1.278})
  if(g.refined){
    const lip=step(first,a-.97,r*.69,-.38*r)
    g.accent(lip,r*.82,{form:'flower',axis:step([0,0,0],a-.97,.72,-.71),color:inks[2],flex})
    g.spray([joint,first],r*2.35,{form:'lance',side,count:5,shade:.046,flex})
  }
  g.accent(first,r*.543,{form:'flower',axis,color:inks[0],aspect:1.137,flex})
  g.accent(last,r*(g.refined?.66:.377),{form:'flower',axis,color:inks[3],flex})
}

export function heather(g){
  const {stage,between,spread}=g
  const n=g.count(7,9)+2*stage,phase=between(0,circle)
  const width=between(.317,.466)+.038*stage,height=between(.228,.36)
  const inks=g.pick(heatherInks),base=stock(g,.025+stage*.006,.049)
  for(let i=0;i<n;i++){
    const t=(i+.3)/n,a=phase+i*spiral+spread(.197)
    const reach=width*(.241+.839*t)*between(.874,1.124)
    const knee=step(base,a+spread(.41),reach*.572,between(.018,.064))
    const elbow=step(knee,a,reach*.428,between(.038,.081),spread(.031))
    const tip=step(elbow,a,.065,.078)
    g.branch([base,knee,elbow,tip],.012+.002*stage,.0032,{flex:.43})
    g.cloud(knee,[.209,Math.min(.073,knee[1]*.952),.124],{form:'scale',turn:-a,shade:-.171,flex:.416})
    g.cloud(elbow,[.163,Math.min(.11,elbow[1]*.784),.129],{form:'scale',turn:-a,tilt:.317,shade:spread(.122),flex:.525})
    const high=height*(1.084-.431*t)+.028*Math.sin(2*a)
    for(const [j,root] of [knee,elbow,tip,elbow,knee].entries()){
      const dir=a+(j-2)*1.096+spread(.449)
      const foot=twig(g,root,dir,between(.06,.129),between(.029,.069),.006,.473)
      const r=between(.077,.191)*(1.12-.31*Math.cos(dir-a))
      heatherSprig(g,foot,dir,r,high*between(.767,1.21),inks)
      if(j%2===0)sprig(g,foot,dir-.54,.108,.103,.071,{form:'scale',count:9,shade:.121})
    }
  }
}
