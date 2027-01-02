import {Vector3} from 'three'
import {buildGeometry} from '../../../../core/geometry/attributes.js'

// A logarithmic coil, leaving a small opening at the apex. Adjacent turns
// meet at their shoulders while the aperture opens over the thorax.
export const arc=15.067,lip=-1.211,radius=.646
export const tube=r=>.405*r+.009

export function section(q,v,out){
  const angle=lip-arc*(1-q)
  const r=radius*Math.exp((angle-lip)*.137)
  const radial=r+tube(r)*Math.cos(v)
  return out.set(Math.cos(angle)*radial,Math.sin(angle)*radial,.391*(1-q)+tube(r)*Math.sin(v))
}

export function atLip(v,out){
  section(1,v,out)
  out.x+=.068
  out.y+=.029
  return out
}

export function lining(detail){
  const rows=detail.pick(144,96,55),sides=detail.pick(28,16,9)
  const position=[],index=[],p=new Vector3()
  for(let i=0;i<=rows;i++)for(let j=0;j<sides;j++){
    section(i/rows,j*2*Math.PI/sides,p)
    position.push(p.x,p.y,p.z)
    if(i===rows)continue
    const a=i*sides+j,b=i*sides+(j+1)%sides
    index.push(a,b,a+sides,b,b+sides,a+sides)
  }
  const geometry=buildGeometry({position:[position,3]},index)
  geometry.computeVertexNormals()
  return geometry
}
