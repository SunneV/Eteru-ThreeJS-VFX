import {DoubleSide} from 'three'
import {buildGeometry} from '../../../core/geometry/attributes.js'
import {dice} from '../../../core/formKit/recipe.js'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {bodyFrame,limbs} from '../armature.js'

// Grains caught by the bristles break the outline in silhouette. Positions
// are in the same tibial frame as the compact core, not a second emitter.
function crumbs(detail,seed){
  const count=detail.pick(253,119,38),rng=dice(seed,238)
  const position=[],normal=[],index=[]
  for(let i=0;i<count;i++){
    const a=2.39996323*i+seed%5,v=1-2*(i+.5)/count,r=Math.sqrt(1-v*v)
    const x=r*Math.cos(a),z=r*Math.sin(a),l=rng.range(.011,.026)
    const base=position.length/3
    for(let j=0;j<6;j++){
      const dx=Number(j===0)-Number(j===2),dz=Number(j===1)-Number(j===3),dy=Number(j===4)-Number(j===5)
      position.push(.208*x+dx*l,.575+.485*v+dy*l*2,.168+.151*z+dz*l)
      normal.push(x+.6*dx,(v+.6*dy)*.51,z+.6*dz)
      if(j<4)index.push(base+j,base+(j+1)%4,base+4,base+(j+1)%4,base+j,base+5)
    }
  }
  return buildGeometry({position:[position,3],normal:[normal,3]},index)
}

function corbicula(detail,seed){
  const m=model(detail)
  // Outer face of the hind tibia, a flattened bed with a comb on each lip.
  m.oval(4,[0,.562,0],[.11,.476,.068],.018)
  for(const sign of [-1,1]){
    const count=detail.pick(15,9,5)
    for(let i=0;i<count;i++){
      const v=.12+.8*(i+.33)/count,x=(.069+.044*Math.sin(3.14*v))*sign
      m.line(5,[[x*.61,v,0],[x,v+.031,.058],[x*1.36,v+.104,.135],[x*.93,v+.171,.196]],q=>.011-.009*q,detail.pick(6,4,3),4)
    }
  }
  m.add(7,crumbs(detail,seed))
  m.oval(6,[0,.575,.168],[.215,.495,.163],-.031,0,detail.pick(26,18,11))
  return m.finish()
}

const skeleton=frame+bodyFrame+`
uniform vec3 uBones[30];
uniform vec4 uBaskets;
void pose(inout vec3 p,inout vec3 n){
  int i=int(seat.x)*5+(part>3.?1:int(part));
  vec3 start=uBones[i],arm=uBones[i+1]-start;
  vec3 y=normalize(arm),x=normalize(cross(vec3(0.,0.,1.),y)+vec3(.0001,0.,0.));
  vec3 z=cross(y,x)*seat.y;
  float width=.78+.12*seat.z;
  if(part>=6.){
    float packedLoad=seat.y>0.?uBaskets.x:uBaskets.y;
    float sweep=seat.y>0.?uBaskets.z:uBaskets.w;
    float size=pow(max(.006,packedLoad*(1.+seat.y*uBias)),.33333);
    vec3 anchor=vec3(0.,.575,.062);
    p=anchor+(p-anchor)*size;
    p.xz*=.91+.108*sin(10.*p.y+uPattern)*sin(p.x*14.+p.z*10.);
    p.x+=.107*(p.y-.65);
    p.x*=1.+.044*sweep;
    p.z-=.094*sweep*(p.z-.062);
  }else if(part<4.)p.xz*=width;
  p=start+x*p.x+arm*p.y+z*p.z;
  n=normalize(mat3(x,y/max(.08,length(arm)),z)*n);
  carry(p,n);
}
`
export function legs(s,shell,grains,tibiae?){
  const draw=(name,geometry,count,offset,paint)=>bodies(s.group,{name,geometry,paint,pose:'uniform float uBias;\n'+skeleton,
    detail:s.detail,uniforms:s.uniforms,side:DoubleSide,
    copies:copiesOf(count,i=>[[offset+i,i%2?1:-1,(offset+i)>>1,0],[0,0,0,0]])})
  draw('Six jointed legs and hooked feet',limbs(s.detail),6,0,shell)
  if(grains)draw('Hind tibiae · paired pollen baskets',corbicula(s.detail,s.recipe.seed),2,4,grains)
  if(tibiae)draw('Hind tibial teeth and scopal hairs',tibiae(s.detail),2,4,shell)
}
