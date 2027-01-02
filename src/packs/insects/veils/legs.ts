import {buildGeometry} from '../../../core/geometry/attributes.js'
import {model} from '../model.js'
import {bodyFrame} from '../armature.js'

// Transport the cross-section with the segment. An outward-pointing
// femur must not spin its rows of spines through the leg.
export const jointed=bodyFrame+`
uniform vec3 uBones[30];
void pose(inout vec3 p,inout vec3 n){
  int i=int(seat.x)*5+int(part);
  vec3 root=uBones[i],arm=uBones[i+1]-root;
  vec3 y=normalize(arm);
  vec3 x=vec3(1.,y.x,0.)-vec3(y.x,0.,y.z)*y.x/max(.001,1.-y.y);
  vec3 z=cross(y,x)*seat.y;
  p=root+x*p.x*seat.z+arm*p.y+z*p.z*seat.z;
  n=normalize(mat3(x,y*seat.z/length(arm),z)*n);
  carry(p,n);
}
`

// Two tapering combs close across the inner surface of each leg.
// Give the longer hooks a second section to bend toward the next joint.
function spines(detail,bone,arch,demoiselle){
  const n=detail.pick(9,7,5),position=[],normal=[],index=[]
  for(const side of [-1,1])for(let i=0;i<n;i++){
    const u=(i+.5+.19*side)/n,h=.079+.767*u
    const base=position.length/3,reach=(demoiselle?.224:.172)*(.62+.38*u-.073*Math.cos(i*2.347))
    const lean=side*(.723+.107*Math.sin(i*1.6)),depth=bone?-.65:-.78
    const x=arch*Math.sin(Math.PI*h),width=.011+.004*u
    for(const k of [0,.713]){
      const r=width*(1-.59*k)
      const length=.028+reach*k
      const y=h+(.041+.071*u)*k*k
      for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){
        position.push(x+lean*length+a*depth*r,y+b*r,depth*length-a*lean*r)
        normal.push(a*depth+.18*lean,b,-a*lean+.18*depth)
      }
    }
    position.push(x+lean*(reach+.024),h+.102+.048*u,depth*(reach+.019))
    normal.push(lean,.18,depth)
    for(let k=0;k<4;k++){
      const a=base+k,b=base+(k+1)%4
      index.push(a,b,a+4,b,b+4,a+4,a+4,b+4,base+8)
    }
  }
  return buildGeometry({position:[position,3],normal:[normal,3]},index)
}

export function basket(detail,form){
  const m=model(detail)
  for(const i of [0,1]){
    const r=i?.049:.058,arch=i?-.021:.019
    m.line(i,[[0,0,0],[arch,.51,0],[0,1,0]],
      t=>r*(.653+.32*Math.sin(t*2.9)+.339*t**8),detail.pick(12,7,4))
    m.oval(i,[0,0,0],[r*1.12,.071,r*1.12],0,0,detail.pick(10,8,6))
    m.add(i+.5,spines(detail,i,arch,form==='demoiselle'))
  }
  m.oval(2,[0,0,0],[.054,.133,.05])
  m.line(2,[[0,0,0],[.012,.47,0],[0,1,0]],
    u=>.031+.009*Math.sin(6.283*u)**2,detail.pick(13,7,4))
  for(const t of [.45,.91])m.oval(2,[.01,t,0],[.044,.106,.043],0,0,detail.pick(10,7,5))
  m.line(3,[[0,0,0],[-.016,.26,0],[-.013,.65,0]],u=>.041-.014*u,6)
  for(const s of [-1,1]){
    m.line(3,[[-.018,.42,0],[.016,.662,.044*s],[.034,.913,.043*s],[.002,1,.019*s]],
      u=>.023-.019*u*u,detail.pick(8,5,4))
  }
  return m.finish()
}
