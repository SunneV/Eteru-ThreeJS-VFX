import {CatmullRomCurve3,Vector3} from 'three'

export const turn=2*Math.PI,golden=Math.PI*(3-Math.sqrt(5))
export const mix=(a,b,t)=>a+(b-a)*t
export const join=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t))
export const offset=([x,y,z],a,r,h=0)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]
export const across=a=>[-Math.sin(a),0,Math.cos(a)]
export function curve(points){
  const line=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
  return t=>line.getPoint(t).toArray()
}

export function leader(g,line,base,tip,bark='bark',roots=4){
  const {spread,between,branch}=g,at=curve(line)
  branch(line,base,tip,{bark,flare:.65,flex:.05})
  for(let i=0;i<roots;i++){
    const a=turn*i/roots+spread(.33),len=base*between(1.44,3.06)
    const knee=offset(line[0],a,base*between(.81,1.24),base*between(.46,.79))
    const foot=offset(line[0],a+spread(.42),len,0)
    branch([at(between(.035,.076)),knee,[foot[0],-base*.14,foot[2]]],
      base*.46,base*.052,{bark:'root',flex:0})
  }
  return at
}
export function cone(g,p,dir,size,shade='#88442d'){
  g.accent(p,size,{form:'cone',axis:[g.spread(.16),dir,g.spread(.16)],aspect:2.05,color:shade})
}
