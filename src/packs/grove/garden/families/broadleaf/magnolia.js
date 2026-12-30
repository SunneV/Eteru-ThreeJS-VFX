import {at,circle,forked,spiral,spray,tangent,trunk,twig} from './growth.js'

const cups=['#ffe0d8','#ffcbcf','#f7a5bc','#fff2e4','#f39eb2']
const rose=['#be355f','#d85976','#bf3974','#dd7488','#c3446a']

function flower(g,tip,axis,i){
  if(i===2&&g.random()<.7){
    g.accent(tip,g.between(.048,.067),{form:'bud',style:'magnolia',axis,aspect:2.46,color:'#b55975'})
  }else{
    const radius=g.between(.117,.166)*(i===0?1.04:.91)
    g.accent(tip,radius,{form:'flower',style:'magnolia',axis,aspect:g.between(1.02,1.49),color:g.pick(rose)})
  }
}

// A woody spur turns up at the last leaf. Its tip and the flower share
// both a position and the wind response of the parent branch.
function shoot(g,base,angle,reach,rise,i,shade){
  const swing=g.spread(.086),offset=g.spread(.043)
  const elbow=at(base,angle,reach*.46,rise*.23,swing*.52)
  const spur=at(base,angle,reach*.91,rise*.61,swing)
  const tip=at(base,angle,reach*1.07,rise+(i===0?.054:0),offset)
  g.branch([base,elbow,spur,tip],.021,.009,{flex:.59})
  const sign=swing<0?-1:1
  for(const side of i===0?[-sign,sign]:[sign]){
    const a=angle+side*1.18
    const start=side===sign?spur:elbow
    const length=.111+.33*reach
    const end=at(start,a,length,.07+swing,offset)
    g.spray([start,at(start,a,length*.53,.083+swing*.32),end],.105+offset*.32,{
      form:'strap',side:tangent(a),shade:shade-.05,flex:.78,color:side===sign?'#739644':'#759d51'
    })
  }
  return tip
}

function original(g,tip,axis,angle,i){
  g.accent(tip,.065,{form:'bud',axis,aspect:1.04,color:'#748638'})
  for(const dir of [-1,1]){
    const elbow=at(tip,angle+dir,dir*.077,-.029)
    const pointed=at(elbow,angle+dir,dir*.088,.097)
    g.spray([tip,elbow,pointed],.111,{form:'strap',flex:.64,color:'#8ca044'})
  }
  if(i===2&&g.random()<.7){
    g.accent(tip,g.between(.047,.068),{form:'bud',axis,aspect:1.87,color:'#dc7598'})
  }else{
    g.accent(tip,g.between(.096,.159),{form:'flower',axis,aspect:g.between(1.13,1.37),color:g.pick(cups)})
  }
}

// The first leaves unfurl at the feet of upward-facing flowers. The outer
// cup on a short shoot is often still a pointed bud.
function cupsAt(g,base,a,shade,slim=false){
  const count=slim?2:g.count(2,3),refined=g.refined
  for(let i=0;i<count;i++){
    const angle=a+i*spiral+g.spread(.39)
    const rise=g.between(.18,.39),reach=g.between(.14,.37)
    const tip=refined?shoot(g,base,angle,reach,rise,i,shade)
      :twig(g,base,angle,reach,rise,.043,{bark:'green',bend:-.066,flex:.64})
    const axis=at([0,0,0],angle,g.between(.14,.68),1,g.spread(.16))
    if(refined)flower(g,tip,axis,i)
    else original(g,tip,axis,angle,i)
    if(i===0&&!slim){
      const form=refined?'strap':'blade'
      spray(g,base,angle+.97,.38,.18,.16,{form,shade,count:6})
      spray(g,base,angle-.73,.29,.26,.14,{form,shade,count:6})
    }
  }
  const scale=g.between(.72,1.15)
  if(refined){
    const width=scale*(slim?.38:.47),tilt=.23+.29*Math.sin(a)
    g.cloud(base,[width,.19*scale,.3*scale],{form:'round',turn:a,tilt,shade:shade+.04,flex:.59,density:.72})
  }else g.cloud(base,[.48*scale,.24*scale,.36*scale],{form:'round',turn:a,tilt:.29,shade,flex:.59,density:.82})
}

// Two young laterals fork towards the largest gaps between flowering tips.
function laterals(g,stem,heading,sites){
  for(let i=0;i<2;i++){
    const node=stem[2+i],reach=1.38-.26*i,rise=1.31-.23*i
    let spare=.68,facing
    for(let j=0;j<12;j++){
      const angle=heading+j*circle/12
      const [x,y,z]=at(node,angle,reach,rise)
      const gap=Math.min(...sites.map(([a,b,c])=>Math.hypot(x-a,y-b,z-c)))
      if(gap>spare){spare=gap;facing=angle}
    }
    if(facing===undefined)continue
    const [tip,spur]=forked(g,node,facing,reach,rise,.044,1,{bend:-.11})
    sites.push(tip)
    cupsAt(g,tip,facing,-.02,true)
    g.cloud(spur,[.43,.27,.39],{form:'round',turn:facing+.81,tilt:.35,shade:-.14})
  }
}

export function magnolia(g){
  const r=g.between(.131,.168)*[.73,1,1.23][g.stage]
  const stem=trunk(g,[.65,1.18,1.86,2.4,3.06,3.79],r,{lean:.42,bow:.23,flare:.83})
  const heading=g.between(0,circle),n=g.count(5,6)+2*g.stage
  const sites=[]
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=heading+i*spiral+g.spread(.32)
    const start=stem[Math.floor(t*4.45)]
    const reach=(1.84-.91*t)*g.between(.88,1.12)*(.81+.18*g.stage)*(g.refined?1+.13*(1-t):1)
    const rise=g.between(1.44,2.06)-.61*t,side=g.pick([-1,1])*g.between(.21,.41)
    const low=at(start,a,reach*.34,rise*.46,-side*.41)
    const fork=at(start,a,reach*.59,rise*.53,side*.54)
    const joint=at(start,a,reach*.92,rise*.79,side)
    const tip=at(start,a,reach,rise,side*.83)
    const base=r*(.53-.27*t),shade=t*.19-.1
    g.branch([start,low,fork,joint,tip],base,.019,{flex:.4})
    if(i%2===0)g.cloud(fork,g.refined?[.41,.22,.33]:[.52,.31,.41],{
      form:'round',turn:a,tilt:.36,shade:shade-(g.refined?.02:.09),density:.82
    })
    cupsAt(g,tip,a,shade)
    const b=a-Math.sign(side)*1.24
    const [twin,spur]=forked(g,fork,b,.77,g.between(.71,1.23),base*.62,-Math.sign(side),{bend:-.16})
    cupsAt(g,twin,b,shade+.05)
    g.cloud(spur,g.refined?[.41,.27,.39]:[.46,.31,.43],{turn:b+.73,tilt:.37,shade:shade-.08})
    const bud=twig(g,spur,b-.94,.18,.35,.013,{bend:-.12})
    const axis=at([0,0,0],b,.24,1)
    if(g.refined)g.accent(bud,.057,{form:'bud',style:'magnolia',axis,aspect:2.23,color:'#c6647c'})
    else g.accent(bud,.06,{form:'bud',axis,aspect:1.81,color:'#f998aa'})
    const c=a+Math.sign(side)*.97
    const outer=twig(g,joint,c,.56,g.between(-.08,.42),base*.46,{bend:-.17})
    if(g.refined)sites.push(tip,twin,outer)
    cupsAt(g,outer,c,shade-.07,true)
    spray(g,low,a+1.24,.28,.29,.17,{form:'leaf',count:5,shade:-.15})
  }
  for(let i=0;i<4;i++){
    const a=heading+i*spiral
    const [point,side]=forked(g,stem[5],a,g.between(.57,.98),g.between(.23,.64),.034,1,{bend:-.16})
    if(g.refined)sites.push(point)
    g.cloud(side,[.49,.31,.37],{turn:a,tilt:.21,shade:.08})
    cupsAt(g,point,a,.16,true)
  }
  if(g.refined)laterals(g,stem,heading,sites)
}
