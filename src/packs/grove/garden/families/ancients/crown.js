import {tier} from './habit.js'
import {mix,out,turn,wood} from './grove.js'

function hank(g,at,a,r){
  const reach=r*g.between(1.59,2.76)
  const elbow=out(at,a,r*.12,-reach*.28)
  const mid=out(elbow,a,-r*.1,-reach*.36,r*.06)
  const end=out(mid,a,r*.06,-reach*.36,r*.17)
  g.spray([at,elbow,mid,end],g.between(1.98,2.94),{form:'vine',count:g.count(11,14),
    color:g.pick(['#7baa4c','#60a740','#a0c94a','#52945c']),shade:g.between(.01,.18),flex:g.between(.65,.94)})
}

function tuft(g,s,p,a,r,shade,main=false){
  if(g.refined)return tier(g,s,p,a,r,shade,main)
  const deep=s.spire?.99:s.aurora?.56:.78
  const lift=main?.14:0
  g.cloud(p,[r*1.14,r*deep*(.88+g.random()*.28),r*.92],{
    turn:-a,tilt:g.spread(.25)+lift,density:main?1.32:1,shade,flex:.37+g.random()*.18
  })
}

// The three arms of a fork carry different loads. The upper one lifts,
// the far one bows and the small one breaks the hard edge of the wash.
export function crown(g,s,spine,a,r,i){
  const end=spine.at(-1),near=spine.at(-2),knee=spine.at(-3)
  const shade=g.spread(.073)-.041
  tuft(g,s,end,a,r,shade,true)
  const sign=i%2===0?1:-1
  const n=3+Number(g.stage===2&&(!g.refined||i%2===0))
  for(let j=0;j<n;j++){
    const start=j===0?knee:j===1?near:end
    const ang=a+sign*(j===0?1.31:j===1?-1.26:j===2?.82:-.21)
    const span=r*(g.refined?g.between(.71,1.27):g.between(.67,1.09))
    const rise=r*(j===0?.66:j===1?.65:j===2?.33:.11)+(g.refined?r*g.spread(.225):0)
    const shoulder=out(start,ang,span*.36,rise*.46+.23,sign*.59)
    const neck=out(start,ang,span*.78,rise*.61,-sign*.71)
    const tip=out(start,ang,span,rise)
    const gauge=(j===0?.90:j===1?.73:.46)*(.86+.14*g.stage)
    wood(g,[start,shoulder,neck,tip],[gauge,gauge*.78,gauge*.56,.13],{flex:.24+j*.092})
    tuft(g,s,tip,ang,r*(j===0?.82:j===1?.92:.61),shade+g.spread(.135))
    if(j<2){
      const inwards=out(shoulder,ang+turn,r*.57,r*g.between(.75,1.21))
      const hinge=out(mix(shoulder,inwards,.46),a,.71,0,sign*.5)
      wood(g,[shoulder,hinge,inwards],[gauge*.56,gauge*.41,.12],{flex:.42})
      tuft(g,s,inwards,a,r*g.between(.63,.91),shade+.034)
    }
    if(s.draped)hank(g,j===1?neck:tip,ang,r)
  }
  if(s.spire||s.draped)tuft(g,s,near,a,r*.77,shade-.16)
}

export function bare(g,start,a,span,r){
  const elbow=out(start,a,.48*span,.18*span,1.1)
  const fork=out(elbow,a,.32*span,-.03*span,-1.7)
  const tip=out(fork,a,.21*span,.21*span)
  wood(g,[start,elbow,fork,tip],[r,.76*r,.5*r,.14*r],{bark:'dark',flex:.21})
  for(const [sign,from] of [[-1,elbow],[1,fork]]){
    const p=out(from,a+sign*1.35,span*.21,span*.24)
    const q=out(p,a+sign*.91,span*.25,span*.09)
    wood(g,[from,p,q],[.52*r,.21*r,.07*r],{bark:'dark',flex:.41})
  }
}
