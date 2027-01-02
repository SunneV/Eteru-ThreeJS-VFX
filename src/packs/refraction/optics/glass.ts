import {BufferGeometry,Float32BufferAttribute} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/index.js'
import {optics} from './light.js'

// Seat and trait carry the three corners in the original plane. One prism
// serves every shard. Its bevel takes a separate highlight as it turns.
function prism(lod){
  const vertices=[],triangle=[[0,0],[1,0],[0,1]]
  const face=(z,k)=>triangle.map(p=>[...p.map(v=>(v-1/3)*k+1/3),z])
  const strip=(a,b)=>{
    for(let i=0;i<3;i++){
      const j=(i+1)%3
      vertices.push(a[i],a[j],b[i],b[i],a[j],b[j])
    }
  }
  const rings=lod===2?[face(-1,1),face(1,1)]:[face(-1,.94),face(-.62,1),face(.62,1),face(1,.94)]
  vertices.push(...rings[0].slice().reverse(),...rings.at(-1))
  for(let i=1;i<rings.length;i++)strip(rings[i-1],rings[i])
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(vertices.flat(),3))
  g.computeVertexNormals()
  return g
}

const pane=`
vec2 restPoint(vec4 row,vec4 key,vec2 v){
  return row.xy+(row.zw-row.xy)*v.x+(key.xy-row.xy)*v.y;
}
`
export function glazing(s,name,triangles,pose,paint,transparent=false){
  const {group,uniforms,detail,roll}=s
  const copies=copiesOf(triangles.length,i=>{
    const [a,b,c]=triangles[i]
    const cross=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    const [j,k]=cross>0?[b,c]:[c,b]
    return [[...a,...j],[...k,roll.next(),roll.next()]]
  })
  bodies(group,{name,geometry:prism(detail.level),copies,uniforms,detail,transparent,
    pose:optics+pane+pose+`
void pose(inout vec3 p,inout vec3 n){
  vec2 a=seat.zw-seat.xy,b=trait.xy-seat.xy;
  vec2 center=seat.xy+(a+b)/3.;
  mat3 basis=mat3(vec3(a,0.),vec3(b,0.),vec3(0.,0.,.027));
  n=normalize(transpose(inverse(basis))*n);
  p=basis*(p-vec3(1./3.,1./3.,0.));
  movePane(p,n,center);
}`,paint:optics+pane+`
float bevel(Hit h){
  float e=min(min(h.rest.x,h.rest.y),1.-h.rest.x-h.rest.y);
  return max(1.-smoothstep(.004,.028+min(.035,fwidth(e)),e),1.-step(.99,abs(h.rest.z)));
}`+paint})
  return copies
}
