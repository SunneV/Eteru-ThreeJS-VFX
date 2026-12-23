import * as T from 'three'

import {fused as merge,put} from '../../core/solid.js'

// A hand closed round a shaft that runs along z.
export function gripHand(){
  const parts=[put(new T.SphereGeometry(1,16,12),{at:[-.030,.012,-.002],size:[.020,.036,.043]})]
  for(let i=0;i<4;i++)parts.push(put(new T.TorusGeometry(.0255-.001*Math.abs(i-1.4),.0098-.0006*i,7,16,4.1),{at:[-.002,.02,.030-.0195*i],turn:[0,0,-2.55]}))
  parts.push(put(new T.CapsuleGeometry(.0105,.036,4,8),{at:[-.004,.046,.036],turn:[.3,0,1.15]}))
  return merge(parts)
}
// An open hand that casts: it points along z, the palm looks down.
export function openHand(side){
  const parts=[put(new T.SphereGeometry(1,16,12),{at:[0,0,.030],size:[.036,.0155,.043]}),put(new T.CylinderGeometry(.031,.022,.06,14),{at:[0,0,-.022],turn:[Math.PI/2,0,0]})]
  for(let i=0;i<4;i++){
    const spread=(i-1.5)*.17,long=[.052,.060,.056,.043][i]
    let x=(i-1.5)*.0185,z=.062,y=.003
    for(const [k,bend] of [[.56,.10],[.46,.42]]){
      const l=long*k,dx=Math.sin(spread)*l,dz=Math.cos(spread)*Math.cos(bend)*l,dy=-Math.sin(bend)*l
      parts.push(put(new T.CapsuleGeometry(.0088-.0006*(k<.5),l*.8,4,8),{at:[x+dx/2,y+dy/2,z+dz/2],turn:[Math.PI/2+bend,0,-spread]}))
      x+=dx;y+=dy;z+=dz
    }
  }
  parts.push(put(new T.CapsuleGeometry(.0100,.040,4,8),{at:[side*.040,-.004,.034],turn:[Math.PI/2,0,-side*.75]}))
  return merge(parts)
}
export function boot(){
  const leg=new T.LatheGeometry([[.030,-.012],[.034,.02],[.038,.08],[.048,.17],[.052,.21],[.057,.215],[.057,.235],[.046,.235]].map(([r,y])=>new T.Vector2(r,y)),18)
  const foot=put(new T.SphereGeometry(1,18,12),{at:[0,-.012,.036],size:[.036,.030,.082]}),sole=put(new T.BoxGeometry(.066,.014,.165,2,1,4),{at:[0,-.040,.034]}),toe=put(new T.ConeGeometry(.026,.07,12),{at:[0,-.012,.130],turn:[Math.PI/2-.25,0,0]})
  return merge([leg,foot,sole,toe])
}
// Three plates over a shoulder, each one lower and wider.
export function pauldron(side){
  const parts=[]
  for(let i=0;i<3;i++){
    const r=.086+.011*i,shell=new T.SphereGeometry(r,20,8,0,Math.PI*2,0,1.02),p=shell.attributes.position
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),z=p.getZ(k),y=p.getY(k)
      p.setY(k,y+.018*Math.exp(-((z/.018)**2)))
    }
    shell.computeVertexNormals()
    parts.push(put(shell,{at:[side*(.150+.026*i),.995-.030*i,0],turn:[0,0,-side*(.34+.30*i)],size:[1,.72,1.04]}))
  }
  return merge(parts)
}
export function pauldronEdges(side){
  const parts=[]
  for(let i=0;i<3;i++){
    const r=(.086+.011*i)*Math.sin(1.02),y=(.086+.011*i)*Math.cos(1.02)
    parts.push(put(put(new T.TorusGeometry(r,.0048,6,30),{at:[0,y,0],turn:[Math.PI/2,0,0]}),{at:[side*(.150+.026*i),.995-.030*i,0],turn:[0,0,-side*(.34+.30*i)],size:[1,.72,1.04]}))
  }
  return merge(parts)
}

const up=new T.Vector3(0,1,0),dir=new T.Vector3()
export function between(mesh,a,b){
  dir.subVectors(b,a)
  const l=dir.length()||1e-4
  mesh.position.addVectors(a,b).multiplyScalar(.5)
  mesh.scale.y=l
  mesh.quaternion.setFromUnitVectors(up,dir.divideScalar(l))
}
// The elbow of an arm with two equal halves, bent down and outwards.
const mid=new T.Vector3(),pole=new T.Vector3()
export function elbowOf(shoulder,wrist,length,side,out){
  dir.subVectors(wrist,shoulder)
  const l=dir.length()||1e-4,bend=Math.sqrt(Math.max(.0006,(length*.5)**2-(l*.5)**2))
  dir.divideScalar(l)
  mid.addVectors(shoulder,wrist).multiplyScalar(.5)
  pole.set(side*.75,-1,-.45)
  pole.addScaledVector(dir,-pole.dot(dir)).normalize()
  return out.copy(mid).addScaledVector(pole,Math.min(bend,length*.36))
}
