import {at,circle,forked,spiral,spray,stalk,tangent,trunk,twig} from './growth.js'

function limeBlossom(g,node,a){
  const tip=twig(g,node,a,.69,-.39,.023,{bend:-.04,flex:.74})
  spray(g,tip,a,.27,-.11,.1,{form:'strap',color:'#c7d271',count:5})
  const base=stalk(g,tip,a,g.between(.11,.2))
  for(let i=0;i<3;i++){
    const flower=stalk(g,base,a,g.between(.05,.13),(i-1)*.067)
    g.accent(flower,g.between(.039,.062),{
      form:'flower',color:g.pick(['#fae493','#fff5b4','#f3d366']),axis:[g.spread(.4),-1,g.spread(.5)]
    })
  }
}

// The low limbs swing back down while the high ones lead into the point.
export function linden(g){
  const r=g.between(.212,.28)*[.68,1,1.25][g.stage],top=g.between(6.91,7.53)
  const stem=trunk(g,[1.79,2.39,3.09,4.18,5.46,top],r,{lean:.32,bow:.19,flare:.68})
  const turn=g.between(0,circle),n=g.count(11,13)+g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.19)
    const start=stem[Math.floor(t*4.74)]
    const reach=(2.37+.39*Math.sin(Math.PI*t)-1.56*t**2)*g.between(.93,1.1)*(.84+.15*g.stage)
    const rise=g.between(.79,1.34)+.65*t,side=g.spread(.41)
    const elbow=at(start,a,reach*.38,rise*.89,side*.4)
    const fork=at(start,a,reach*.71,rise+.32,side)
    const end=at(start,a,reach,rise+.38*t-.09,side*.69)
    const base=r*(.43-.21*t)
    g.branch([start,elbow,fork,end],base,base*.18,{flex:.4})
    const size=g.between(.91,1.13)*(1-.24*t)
    g.cloud(end,[size*1.07,size*.71,size*.92],{form:'round',turn:a,shade:t*.23-.13,tilt:t*.62-.51,flex:.69})
    const sign=g.pick([-1,1]),b=a+sign*g.between(.79,1.34)
    const [shoulder,spur]=forked(g,elbow,b,size,g.between(.96,1.5),base*.59,sign,{bend:-.11})
    g.cloud(shoulder,[size*.88,size*1.1,size*.94],{form:'round',turn:b,shade:t*.24-.06,tilt:-.38})
    g.cloud(spur,[size*.87,size*.65,size*.83],{form:'round',turn:b+sign*.82,shade:t*.18-.14,tilt:.29})
    const drop=twig(g,fork,a-sign*1.24,.91,-.31+.41*t,.043,{flex:.57})
    g.cloud(drop,[.91,.56,.67],{form:'round',turn:a,shade:t*.22-.17,tilt:-.53,flex:.78})
    for(const angle of [a-.61,a+.44]){
      const tip=twig(g,end,angle,size*.75,-size*.46,.031)
      if(angle>a)g.cloud(tip,[.57,.39,.45],{form:'round',turn:angle,tilt:-.52,shade:t*.18-.17})
      spray(g,tip,angle,.34,-.29,.19,{form:'vine',shade:t*.24-.16})
    }
    if(i<g.stage*5+3)limeBlossom(g,end,a)
  }
  g.cloud(stem[5],[.91,1.15,.88],{form:'round',shade:.15,flex:.71})
  for(let i=0;i<3;i++){
    const a=turn+i*spiral
    const [lead,split]=forked(g,stem[4],a,.84,top-stem[4][1]+.09,.043,-1)
    g.cloud(lead,[.65,.88,.69],{turn:a,tilt:-.26,shade:.1,form:'round'})
    g.cloud(split,[.77,.62,.7],{turn:a-.66,tilt:.35,shade:.02,form:'round'})
  }
  const shoots=g.count(1,2)+g.stage
  for(let i=0;i<shoots;i++){
    const a=turn+spiral*i
    const base=[0,-.075,0]
    const tip=twig(g,base,a,r*2.37,g.between(.36,.69),.024,{bend:-.18,bark:'green'})
    g.cloud(tip,[.22,.19,.21],{form:'round',shade:-.19,turn:a,tilt:.58})
    spray(g,tip,a,.14,g.between(.19,.34),.2,{form:'vine',shade:-.19})
  }
}

function candle(g,from,a,radius){
  const base=twig(g,from,a,radius*g.between(.56,.82),radius*g.between(.4,.65),.018,{flex:.69})
  const h=g.between(.43,.64)
  const top=at(base,a,g.spread(.09),h,g.spread(.065))
  const color=g.pick(['#fff9d8','#ffe6cf','#fff1d2','#fffcea'])
  const cluster=at(base,a,.035,h*.39)
  g.branch([base,cluster,top],.011,.004,{bark:'green',flex:.71})
  g.spray([base,cluster,top],h*.52,{form:'bloom',color,count:11,flex:.75,side:tangent(a)})
  g.cloud(cluster,[h*.19,h*.34,h*.18],{form:'bloom',color,tilt:g.spread(.11),flex:.75,density:.86})
  g.accent(cluster,h*.053,{form:'flower',axis:[0,1,.2],color:'#ef9d88'})
}

function horseLeaf(g,from,a,radius){
  const palm=twig(g,from,a,radius*.81,-radius*.49,.02,{flex:.72})
  const size=g.between(.3,.48)
  for(let i=-3;i<=3;i++){
    const angle=a+i*.37+g.spread(.06),length=size*(1-.13*Math.abs(i))
    spray(g,palm,angle,length,-length*.59,.101,{form:'blade',count:5,shade:g.spread(.08)})
  }
}

export function chestnut(g){
  const r=g.between(.239,.298)*[.71,1,1.23][g.stage]
  const stem=trunk(g,[1.61,2.24,3.15,4.22,5.16,6.34],r,{lean:.31,bow:.21,flare:.91,flex:.18})
  const turn=g.between(0,circle),n=g.count(8,10)+g.stage*2
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+i*spiral+g.spread(.26),start=stem[Math.floor(t*4.89)]
    const reach=(2.48+.38*Math.sin(Math.PI*t)-1.21*t*t)*g.between(.89,1.12)*(.79+.2*g.stage)
    const rise=g.between(.79,1.23)+.27*t,side=g.spread(.43)
    const elbow=at(start,a,reach*.39,rise*.71,side*.71)
    const dip=at(start,a,reach*.76,rise*.48,side)
    const end=at(start,a,reach,rise,side*.73)
    const base=r*(.53-.25*t)
    g.branch([start,elbow,dip,end],base,base*.2,{flex:.38})
    const size=g.between(.88,1.11)*(1-.16*t),shade=t*.23-.14
    g.cloud(end,[size*1.08,size*.68,size*.92],{turn:a,tilt:.29,shade,flex:.57,density:1.12})
    const counter=a+g.pick([-1,1])*1.15
    const [high,split]=forked(g,elbow,counter,1.01,g.between(.91,1.54),base*.59,1,{bend:-.14})
    g.cloud(high,[.89,1.03,.82],{turn:counter,shade:shade+.07,tilt:-.41})
    g.cloud(split,[.85,.64,.73],{turn:counter+.9,shade:shade-.06,tilt:.25})
    const low=twig(g,dip,a-.87,.87,g.between(-.26,.17),base*.39)
    g.cloud(low,[.81,.56,.72],{turn:a-.82,tilt:-.36,shade:shade-.06,flex:.73})
    g.cloud(dip,[.93,.62,.83],{turn:a,tilt:-.12,shade:shade-.08})
    if(i%3===0)horseLeaf(g,end,a,size)
    horseLeaf(g,low,a-.87,.69)
    if(i<g.stage*6+5){
      candle(g,end,a+.51,size)
      candle(g,end,a-.67,size)
      candle(g,high,counter,.99)
    }
  }
  g.cloud(stem[5],[1.23,1.17,1.21],{shade:.14,density:1.2})
  for(let i=0;i<5;i++)candle(g,stem[5],turn+i*spiral,1.26)
}
