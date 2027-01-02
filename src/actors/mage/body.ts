import * as T from 'three'
import {headRadius} from '../dummyFace.js'
import {put} from '../../core/solid.js'

// The practice figure under the cloth: a pill, a ball on it and two loose
// hands. No arms and no legs, it hovers.
export const shoulder={y:.835,radius:.172},foot={y:.218,radius:.218}
export function pillRadius(y){
  if(y<foot.y)return Math.sqrt(Math.max(0,foot.radius**2-(foot.y-y)**2))
  if(y>shoulder.y)return Math.sqrt(Math.max(0,shoulder.radius**2-(y-shoulder.y)**2))
  return T.MathUtils.lerp(foot.radius,shoulder.radius,T.MathUtils.smoothstep(y,foot.y,shoulder.y))
}

// The ball of the head. It darkens towards the chin and round both eyes, so
// their light has something to stand out from.
export function headBall(look){
  const geo=new T.SphereGeometry(headRadius,48,34),p=geo.attributes.position,paint=new Float32Array(p.count*3),tone=new T.Color(),shade=new T.Color(look.shade)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/headRadius,y=p.getY(i)/headRadius,z=p.getZ(i)/headRadius
    const low=T.MathUtils.smoothstep(-y,-.1,1),eye=z>0?Math.exp(-(((Math.abs(x)-.34)/.26)**2+((y+.10)/.17)**2)):0
    tone.set(look.skin).lerp(shade,Math.min(.8,.55*low+.60*eye)).toArray(paint,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(paint,3))
  return geo
}

// A round hand with a thumb, one side of it lies on the shaft.
export function hand(look,side){
  const geo=new T.SphereGeometry(.100,28,20),p=geo.attributes.position,paint=new Float32Array(p.count*3),tone=new T.Color(),shade=new T.Color(look.shade)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),thumb=Math.exp(-(((x+side*.062)/.030)**2+((y-.055)/.036)**2+((z-.045)/.040)**2))
    p.setXYZ(i,x-side*.016*thumb,y+.024*thumb,z+.030*thumb)
    tone.set(look.skin).lerp(shade,.5*T.MathUtils.smoothstep(-y,-.02,.1)).toArray(paint,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(paint,3))
  geo.computeVertexNormals()
  return geo
}

// Cloth that keeps its form. fn(v, angle) gives [x, y, z, fold, metres to the
// hem, metres along it].
export function form(columns,rows,from,to,fn){
  const geo=new T.PlaneGeometry(1,1,columns,rows),p=geo.attributes.position,cloth=new Float32Array(p.count*3)
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const k=j*(columns+1)+i,[x,y,z,...more]=fn(j/rows,T.MathUtils.lerp(from,to,i/columns))
    p.setXYZ(k,x,y,z)
    cloth.set(more,k*3)
  }
  geo.setAttribute('cloth',new T.BufferAttribute(cloth,3))
  geo.computeVertexNormals()
  // Both ends of a full turn are one line.
  if(Math.abs(to-from-Math.PI*2)<1e-6){
    const n=geo.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
    for(let j=0;j<=rows;j++){
      const k=j*(columns+1),e=k+columns
      a.fromBufferAttribute(n,k).add(b.fromBufferAttribute(n,e)).normalize()
      n.setXYZ(k,a.x,a.y,a.z)
      n.setXYZ(e,a.x,a.y,a.z)
    }
  }
  return geo
}

// The mantle lies on the round shoulders and ends in a point in front.
export const mantle=(rag=0)=>form(60,10,0,Math.PI*2,(v,a)=>{
  const s=Math.sin(a),c=Math.cos(a),wave=Math.sin(a*8)*.5+.5*Math.sin(a*5+2),torn=rag*Math.max(0,Math.sin(a*13)*.6+Math.sin(a*29)*.4)*v**6
  const drop=.185+.105*Math.max(0,c)**8+.06*Math.max(0,-c)**4,r=T.MathUtils.lerp(.066,.250,Math.sin(v*1.45))*(1+.035*v*v*wave)
  return [s*r,1.018-.030*v-drop*v*v+torn,c*r,T.MathUtils.clamp(.75+.35*wave,0,1),(1-v)*(.10+drop)+.002,a*.24]
})
// A collar that stands behind the head like a cup.
export const collar=()=>form(36,7,Math.PI-2.15,Math.PI+2.15,(v,a)=>{
  const u=(a-Math.PI)/2.15,r=.120+.150*v**.8,high=.235*(1-.60*u*u)
  return [Math.sin(a)*r,.975+high*v,Math.cos(a)*r,.8,Math.min((1-v)*high,(1-Math.abs(u))*.40)+.002,a*.25]
})
// The end of a sleeve that hangs in the air behind its hand. It opens along z.
export const cuff=(rag=0)=>form(28,9,0,Math.PI*2,(v,a)=>{
  const s=Math.sin(a),c=Math.cos(a),low=Math.max(0,-c),wave=Math.sin(a*6+v*3)*.6+.4*Math.sin(a*3+1),r=T.MathUtils.lerp(.040,.150,v**1.25)*(1+.06*v*wave)
  const round=Math.sqrt(Math.min(1,v*5)),torn=rag*Math.max(0,Math.sin(a*11))*v**6
  return [s*r*round,c*r*round-.085*low*low*v*v,-.215+.225*v-.055*low*v-torn,T.MathUtils.clamp(.62+.42*wave,0,1),(1-v)*.24+.002,a*.14]
})

// What holds the coat together, as one body of metal and one of stones.
export const beltAt=.555
export function clasps(){
  const ring=(at,s)=>put(new T.TorusGeometry(.036*s,.0075*s,10,28),{at}),stone=(at,s)=>put(new T.OctahedronGeometry(.027*s,1),{at,size:[1,1.15,.6]})
  const belt=y=>put(new T.TorusGeometry(.2275,.0062,8,56),{at:[0,beltAt+y,0],turn:[Math.PI/2,0,0]})
  const big=[0,beltAt,.236],top=[0,.905,.214]
  return {metal:[belt(-.030),belt(.030),ring(big,1.25),ring(top,1.05)],stones:[stone(big,1.25),stone(top,1.05)],
    belt:put(new T.CylinderGeometry(.2255,.2285,.056,56,1,true),{at:[0,beltAt,0]})}
}
