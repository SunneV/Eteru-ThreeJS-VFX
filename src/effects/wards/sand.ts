import * as T from 'three'
import {classicHash} from '../classic/period.js'
import {tau} from './surface.js'
import {motion} from './motion.js'
import {sandstone} from './sandStone.js'
import {sandstorm} from './sandStorm.js'

const {sin,cos,abs,min,max,PI}=Math

// Angular depth along the rampart is independent of the light/shadow
// pattern. The outer two pairs sweep backwards to protect the flanks.
function pylons(random){
  const blocks=[]
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const a=s*[.13,.37,.77,1.19][i],k=i+(s>0?4:0)
    const x=s*[1.69,2.58,3.27,3.66][i],z=[.94,.69,.21,-.57][i]
    const height=[5.02,4.2,3.12,2.23][i]+.61*(random(564+k)-.5)
    const width=[.9,.87,.82,.76][i]+.116*random(579+k)
    const place=(dx,y,dz)=>[x+dx*cos(a)+dz*sin(a),y,z+dz*cos(a)-dx*sin(a)]
    blocks.push({place,height,width,k,s,i})
  }
  return blocks
}

// A capped, bevelled course is one piece with its own pivot at fracture.
// Splitting the column into courses permits delayed failure down its shaft.
function block(g,pylon,start,height,w,d,cap,layer){
  const {place,k}=pylon
  const tilt=.066*(g.random(724+layer+17*k)-.5)
  g.panel('metal',g.simple?6:12,6,(u,v)=>{
    const a=(u-.5)*tau
    const front=max(-1,min(1,1.52*cos(a))),side=max(-1,min(1,1.56*sin(a)))
    const inset=min(1,3*v,3-3*v)
    const bevel=(.83+.17*inset)*min(1,6*v,6-6*v)
    const f=min(1,max(0,(6*v-1)/4))
    const y=start+height*f+tilt*side
    return place(side*w*bevel*(1-.042*f),y,d*bevel*front)
  },18,cap)
}

function cascade(p,u,v){
  const {height,width,place}=p
  const extent=.07+.46*v
  const x=(u-.5)*width*(.31+.46*v*v)+p.s*.294*width
  return place(x,height-.11-(height-.36)*v,.51+extent+.18*sin(PI*v))
}

export function sandShape(g){
  const columns=pylons(g.random)
  for(const p of columns){
    const {height,width,k,i}=p
    const n=7-i,top=height-.48
    for(let j=0;j<n;j++){
      const lo=.14+(top-.14)*j/n
      const w=width*(.58-.11*j/n+.05*g.random(k*8+j))
      block(g,p,lo,(top-.14)/n-.017,w,.49-.096*j/n,j===1||j===n-1?.79:.97,j)
    }
    block(g,p,top,.19,.49*width,.42,.71,9)
    block(g,p,top+.19,.29,.62*width,.56,1.22,10)
  }
  // The brass lens and hourglass lips have real depth in profile.
  g.panel('metal',56,10,(u,v)=>{
    const r=.585*sin(PI*v),a=tau*u
    return [r*cos(a),2.61+r*sin(a),1.69+.284*cos(PI*v)]
  },20)
  for(const sign of [-1,1])g.panel('metal',48,6,(u,v)=>{
    const a=tau*u,d=1.046*min(1,v*6,6-v*6)
    return [d*cos(a),2.61+sign*(1.93+.19*v),.96+d*.63*sin(a)]
  },20,.76)
  g.panel('silk',72,42,(u,v)=>{
    const x=(u-.5)*8.68,crest=sin(PI*u)**.62
    const z=(v-.5)*(4.57+.39*cos(x*3.1))*crest+.47-.067*x*x
    const wave=1.48+.38*sin(1.47*x+2.6*z)+.27*sin(x*2.7+.83*z)
    const mound=.31+.76*Math.exp(-.59*(z-.82)**2-.21*(abs(x)-2.17)**2)
    const edge=sin(PI*u)**.75*sin(PI*v)**.73
    return [x,-.096+edge*mound*wave,z]
  },19)

  // Everything below is translucent and uses the same piece layout in
  // the Canvas projection. The overlap marks the waist behind the sun.
  for(const sign of [-1,1]){
    g.panel('silk',42,28,(u,v)=>{
      const r=.086+.923*v**1.43,a=tau*u
      return [r*cos(a),2.61+sign*1.96*v,.96+.608*r*sin(a)]
    },21,.81)
  }
  for(const radius of [.621,.729,1.065]){
    g.ring(radius,radius<.7?.075:.03,2.61,PI/2,1.79,22,'rune',.94)
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24,long=i%2===0
    const l=(long?.53:.293)*(.85+.28*g.random(188+i))
    g.panel('metal',3,8,(u,v)=>{
      const d=.696+l*v
      const b=a+(u-.5)*.177*(1-v**1.6)+.072*sin(PI*v)
      return [d*cos(b),2.61+d*sin(b),1.74+.061*sin(PI*v)]
    },22,long?.87:.65)
  }
  for(const p of columns)g.panel('water',9,34,(u,v)=>cascade(p,u,v),23,.9)
}

export function sandWard(group,r,geo,site){
  const pulse=motion(group,r,site,{ambient:false})
  const {uniforms}=pulse
  uniforms.breeze={value:new T.Vector2()}
  const seed=r.seed??r.id,random=i=>classicHash(seed,i+531)
  const columns=pylons(random)
  const {index,attributes}=geo
  const divide=index.array.findIndex(i=>attributes.traits.getY(i)>=21)
  const veil=new T.BufferGeometry()
  for(const [name,attr] of Object.entries<T.BufferAttribute>(attributes))veil.setAttribute(name,attr)
  veil.setIndex(index)
  veil.setDrawRange(divide,index.count-divide)
  geo.setDrawRange(0,divide)
  function add(name,geometry,material,order){
    const part=new T.Mesh(geometry,material)
    part.name=name
    part.frustumCulled=false
    part.renderOrder=order
    group.add(part)
  }
  for(const half of uniforms.rupture.value===2?[-1,1]:[0]){
    const shared={...uniforms,cutSide:{value:half}}
    add('Dunes and sandstone',geo,sandstone(shared,false),3)
    add('Solar hourglass',veil,sandstone(shared,true),4)
  }
  const {geometry,material}=sandstorm(r,uniforms,random,columns,cascade)
  add('Granular flow',geometry,material,5)
  return (time,wx=0,wz=0)=>{
    const still=r.shieldMode==='still'
    const t=time/r.duration
    pulse.update(still?.42:r.loop?t%1:min(1,max(0,t)))
    uniforms.breeze.value.set(still?0:wx,still?0:wz)
  }
}
