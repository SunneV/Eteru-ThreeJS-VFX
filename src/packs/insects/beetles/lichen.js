import {DoubleSide} from 'three'
import {buildGeometry} from '../../../core/geometry/attributes.js'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {dice} from '../../../core/formKit/recipe.js'

// Each lobe grows from the same foot. The smaller inner cups turn upwards
// and overlap the rims of the broad scalloped fans on the outside.
function rosette(detail){
  const fans=detail.pick(11,8,6),width=detail.pick(7,4,3),steps=detail.pick(4,3,2)
  const position=[],index=[]
  for(let i=0;i<fans;i++){
    const layer=i/fans,angle=2.4*i
    const radius=.213-.124*layer+.021*Math.sin(angle*5.7)
    for(let j=0;j<=steps;j++)for(let k=0;k<=width;k++){
      const t=j/steps,v=2*k/width-1
      const a=angle+(.273+.39*t+.391*layer)*v
      const lobe=1-.177*v*v+.069*Math.sin(v*8.371+angle)
      const reach=.007+radius*t*lobe
      const rim=.017*Math.cos(8.67*v+angle)+.014*v*v
      const y=.023+.031*t+(.034+.079*layer+rim)*t*t
      const n=position.length/3
      position.push(reach*Math.cos(a),y,reach*Math.sin(a))
      if(j&&k)index.push(n-width-2,n-width-1,n-1,n-1,n-width-1,n)
    }
  }
  const geometry=buildGeometry({position:[position,3]},index)
  geometry.computeVertexNormals()
  return geometry
}

const paint=frame+`
vec4 paint(Hit h){
  float dust=lattice(77.*h.rest+h.trait.x);
  float lip=smoothstep(.103,.146,h.rest.y+.017*dust);
  float age=smoothstep(.036,.103,h.rest.y);
  vec3 core=vec3(.014,.048,.056),fresh=mix(vec3(.114,.23,.198),vec3(.151,.238,.319),h.trait.x);
  vec3 c=mix(core,fresh,age)*(.671+.461*dust)+vec3(.134,.149,.081)*lip;
  c*=.427+.638*keyed(h.normal);
  c+=vec3(.037,.063,.071)*lip*fresnel(h.normal,h.view,2.4);
  return vec4(c,1.);
}
`
export function lichen({group,detail,own,recipe,uniforms},pose){
  const rng=dice(recipe.seed,892)
  const copies=copiesOf(2*own.count,i=>{
    const x=[-2.417,-1.617,.173,1.79,2.481][i%5]+rng.range(-.354,.411)
    const a=(i%4?1:-1)*rng.range(.937,1.984)
    return [[x,a,rng.range(.497,1.413),rng.range(0,6.28)],[rng.next(),0,0,0]]
  })
  bodies(group,{name:'Lichen · folded blue-grey rosettes',geometry:rosette(detail),
    detail,uniforms,copies,pose,paint,side:DoubleSide})
}
