import {tau,up,vec} from './geometry.js'

// Continue the first ring inwards below ground. The grooves converge on
// the offset taproot, preserving the ridges of the outer bark at the rim.
export function rootHeel(out,b,first,rim,rgb,phase,lod,height){
  const sides=rim.length-1,rows=[4,3,2,1][lod]
  const depth=Math.min((b.ancient?.81:.39)*b.base,.059*height)
  const axis=up.clone().negate(),base=vec(b.path[0])
  base.y=Math.min(0,...rim.map(node=>node.p.y))
  const end=base.clone().addScaledVector(axis,depth*.61)
  end.x+=depth*.19*Math.sin(phase)
  end.z+=depth*.21*Math.cos(phase)
  const w=b.weights[0],rig=b.rig[0]
  let last=first
  for(let i=1;i<=rows;i++){
    const t=i/(rows+1),angle=t*Math.PI*.5,span=Math.cos(angle)*(1-.29*t)
    const hub=base.clone().lerp(end,t)
    let start
    for(let j=0;j<=sides;j++){
      const {p,norm,u,v}=rim[j],a=tau*(j%sides)/sides
      const line=Math.sin(phase+5*a+t)*.62+Math.sin(3*a-.87*phase)*.38
      const relief=(.11+.17*line)*Math.sin(Math.PI*t)
      const position=p.clone().sub(base).applyAxisAngle(up,t*.34)
      position.multiplyScalar(span*(1+t*.18*line)).add(hub)
      position.y=p.y*(1-t)+end.y*t-depth*relief
      const n=norm.clone().applyAxisAngle(up,t*.39).lerp(axis,.13+.83*Math.sin(angle)).normalize()
      const id=out.point(position,n,u,v-t*.19,5,line*.14-.08,w,-1,rgb,rig)
      if(!j)start=id
      else out.quad(last+j,last+j-1,id,id-1)
    }
    last=start
  }
  const center=out.point(end,axis,.5,rim[0].v-.22,5,-.13,w,-1,rgb,rig)
  for(let j=0;j<sides;j++)out.triangle(center,last+j+1,last+j)
}
