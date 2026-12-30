import {elbow,flute,lift as tierLift,reach,snag} from './habit.js'
import {bare,crown} from './crown.js'
import {mix,out,polar,styles,tau,wood} from './grove.js'
import {cradle,root} from './roots.js'

// In the elders the strands stay continuous from the foot of the trunk to
// the far elbow. The horizon of the crown is set by the ends of the arms.
function body(g,s,a,i,r){
  const k=s.fork,front=Math.sin(a)
  const lean=s.wave?3.7:s.helix?1.8:0
  if(s.gate){
    const sign=i<s.arms/2?1:-1,z=(i%3-1)*2.46
    if(g.refined){
      // The portal has a second axis. The rear leg of each arch joins a
      // smaller flying buttress, keeping the side aperture open as well.
      const flank=(i%3===0?-1:i%3===1?1:-sign)
      const reach=i%3===2?8.23:5.67,depth=i%3===2?3.92:6.14
      return [[reach*sign,.08,flank*depth],[sign*(reach+.75),4,flank*(depth-.51)],
        [5.59*sign,9,flank*3.71],[4.32*sign,14,.91*z+flank*.87],
        [2.4*sign,18,z*.86+.46*flank],[1.68*sign,k,z]]
    }
    return [[5*sign,.08,z],[6.2*sign,4,z*.98],[5.7*sign,9,z],[4.3*sign,14,z*.91],
      [2.4*sign,18,z*.82],[1.87*sign,k,z]]
  }
  const bowl=s.heart?1.54:1
  const p=polar(a,4.81*r,.06)
  const q=polar(a+.10*s.twist,(3.49+.54*Math.max(0,front))*r,4.59)
  const b=polar(a+.33*s.twist,2.88*r,k*.46)
  const c=polar(a+.72*s.twist,2.62*r,k*.7)
  const d=polar(a+.88*s.twist,2.76*r,k*.9)
  const joint=polar(a+s.twist,3.54*r,k)
  q[2]*=bowl
  if(s.heart&&(i===0||i===s.arms-1)){
    const sign=i===0?-1:1
    p[0]=sign*r*3.86
    q[0]=sign*r*4.77
    q[2]=r*4.21
    b[0]=sign*r*3.59
    b[2]=r*3.62
  }
  if(g.refined){
    const sway=s.spire?1.77:s.storm?1.46:s.aurora?1.18:s.heart?.61:1
    const bias=.78*Math.sin(a*2.7)+.39*Math.cos(a*4.86)
    q[0]-=sway*.46
    b[0]-=sway*.86
    c[0]+=sway*(.64+.47*bias)
    b[2]+=sway*(.49*bias+.61)
    d[2]-=sway*(.68+.21*bias)
    joint[0]+=sway*.71
    d[0]+=sway
  }
  c[0]+=lean*.55;d[0]+=lean*.85;joint[0]+=lean
  return [p,q,b,c,d,joint]
}

function arms(g,s,i,base,a){
  const u=i/(s.arms-1)
  const far=(s.wave&&i===0?1.48:s.storm&&i===2?.66:1)*s.span*(.88+.08*g.stage)
  const w=far*g.between(.90,1.08)*(g.refined?reach(s,i):1)
  const level=s.helix?.3+.60*u:s.spire?.51+.39*(i%3)/2:.56+g.spread(.12)
  const top=s.fork+(s.h-s.fork)*(level+(g.refined?tierLift(s,i):0))
  const side=g.between(1.46,3.13)*(i%2===0?1:-1)
  const aim=polar(a,w,top)
  const lift=s.wave&&i===0?-2.8:s.spire?2.4:g.between(-1.3,1.2)
  const p=out(mix(base,aim,.16),a,0,.63,side*.59)
  const q=out(mix(base,aim,.40),a,0,lift-1.6,side)
  const b=out(mix(base,aim,.66),a,0,lift*.51-4.1,side*.53)
  const c=out(mix(base,aim,.83),a,0,lift*.11-3.63,-.34*side)
  const d=out(mix(base,aim,.96),a,0,-1.76,-.39*side)
  if(g.refined){
    // Broken curves reveal the compression side of the bough. A long
    // tidal arm rises at the elbow and bows again before its terminal fan.
    q[1]+=s.wave&&i===0?2.16:g.spread(1.34)
    b[1]+=s.spire?-1.35:g.spread(.88)
    c[1]+=s.helix?1.36:g.spread(1.31)
    return [p,out(q,a,0,0,.32*side),b,out(c,a,0,0,-.61*side),d,aim]
  }
  return [p,q,b,c,d,aim]
}

function heartwood(g,s,r){
  if(s.gate)return
  const k=s.fork,bias=s.wave?4:s.helix?2:0
  const apex=[g.spread(1.5)+bias,s.h,-1.5]
  const spine=[[0,0,-1.5],[.12,4.5,-1.53],[0,k*.61,-.94],[bias,k,-.74],
    [bias-1.3,k+(s.h-k)*.24,-1.83],[bias+2,k+(s.h-k)*.54,-2.16],
    [bias+1.5,s.h-3.1,-.82],apex]
  const gauge=[3.95,3.51,3.63,2.89,2.17,1.48,1.02,.39].map(x=>r*x)
  wood(g,spine,gauge,{sculpt:true,flex:.12})
  crown(g,s,spine,-.83,s.r*1.14,0)
  if(s.heart){
    cradle(g,r)
    g.accent([0,4.71,3.59*r],1.48*r,{color:s.sap,form:'heart',aspect:1.55})
  }
}

export function grow(g){
  const s={...styles[g.key],sap:g.sap}
  const age=[.73,1,1.15][g.stage]
  const angle=g.spread(.12)
  heartwood(g,s,age)
  for(let i=0;i<s.arms;i++){
    const t=i/s.arms,phi=s.gate?(-.84+Math.PI*t*2):Math.PI*.5+tau*(i+.48)/s.arms+angle
    const a=s.wave&&i===0?-.11:s.gate?phi:phi+s.twist+g.spread(.15)
    const size=g.between(.92,1.09)*age
    const start=body(g,s,phi,i,age)
    const points=arms(g,s,i,start.at(-1),a)
    const pole=[...start,...points]
    const profile=[3.18,2.7,2.37,2.26,2.15,2.03,1.99,1.68,1.44,.98,.71,.29].map(x=>x*size)
    wood(g,pole,profile,{sculpt:true,flex:.17})
    const side=Math.sign(start[0][0])
    const direction=g.refined?Math.sign(start[0][2])*(i%3===2?.18:.95):(i%3-1)*1.32
    const rootAngle=s.gate?(side<0?Math.PI:0)+side*direction:phi
    root(g,s,i,start,rootAngle,1.48*size)
    if(g.refined){
      if(!s.heart||i!==0&&i!==s.arms-1)flute(g,s,i,pole,rootAngle,size)
      if(s.storm&&(i===0||i===5))snag(g,points[0],a+.47,i===0?13.52:8.36,1.67)
      else if(s.helix&&i===1)snag(g,points[1],a-.96,7.88,1.14)
      else if(i%3===0||s.wave&&i===2)elbow(g,s,pole,a,i,s.r)
    }
    if(s.storm&&(i===0||i===5)){
      bare(g,points.at(-2),a,11.64,1.42)
      bare(g,points[1],a+.91,10.6,1.22)
      continue
    }
    const r=s.r*g.between(.89,1.21)
    crown(g,s,pole,a,r,i)
    if(i%2===0||s.gate){
      const p=points[0],q=points[1]
      const tip=out(q,a+.82,4.8,g.between(.61,.86)*(s.h-q[1]))
      if(s.gate)tip[0]*=.67
      const elbow=out(mix(q,tip,.41),a,.71,1.36,-1.21)
      const fork=out(mix(q,tip,.76),a,.23,-.88,1.12)
      wood(g,[p,elbow,fork,tip],[size*1.37,size*1.07,.69,.21],{flex:.24})
      crown(g,s,[p,elbow,fork,tip],a+.49,r*.87,1+i)
    }else if(!s.draped)bare(g,points[1],a-.96,7.5,.87)
  }
}
