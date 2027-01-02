import {CatmullRomCurve3,Vector3} from 'three'

export const turn=2*Math.PI,golden=Math.PI*(3-Math.sqrt(5))
export const mix=(a,b,t)=>a+(b-a)*t
export const join=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t))
export const offset=([x,y,z]:readonly number[],a,r,h=0)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]
export const across=a=>[-Math.sin(a),0,Math.cos(a)]
export function curve(points){
  const line=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
  return t=>line.getPoint(t).toArray()
}

export function cone(g,p,dir,size,shade='#88442d'){
  g.accent(p,size,{form:'cone',axis:[g.spread(.16),dir,g.spread(.16)],aspect:2.05,color:shade})
}
