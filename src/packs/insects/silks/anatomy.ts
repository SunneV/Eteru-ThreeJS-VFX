import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame,jointed,limbs} from '../armature.js'
import {light} from '../cuticle.js'

// Smooth tapered rings with a narrow returning lip. The final flange
// rests inside the next plate even at the strongest abdominal bend.
export function tergites(model,profile){
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1],b=profile[i]
    const section=(u,bulge)=>a.map((v,k)=>(k<2?1:bulge)*(v+u*(b[k]-v)))
    model.hull(10+i,[section(-.06,.941),section(.067,1.022),
      section(.446,1.047),section(.87,1.032),section(1.012,.936)])
  }
}

export const dimensions='uniform float uSpan,uLength,uChord;\n'
export const transform=frame+bodyFrame+dimensions+`
void rotateHead(inout vec3 p,inout vec3 n,vec2 base,float tilt,float gaze,float bank){
  p.xy-=base;
  p.xy=spun(tilt)*p.xy;n.xy=spun(tilt)*n.xy;
  p.yz=spun(bank)*p.yz;n.yz=spun(bank)*n.yz;
  p.xz=spun(gaze)*p.xz;n.xz=spun(gaze)*n.xz;
  p.xy+=base;
}
void abdomen(inout vec3 p,inout vec3 n,vec2 base,float dip,float yaw){
  p.xy-=base;
  p.x*=uLength;
  p.xy=spun(dip)*p.xy;n.xy=spun(dip)*n.xy;
  p.xz=spun(yaw)*p.xz;n.xz=spun(yaw)*n.xz;
  p.xy+=base;
}
`

export function shell(s,name,geometry,pose,paint){
  return bodies(s.group,{name,geometry,detail:s.detail,uniforms:s.uniforms,
    side:DoubleSide,pose:transform+pose,paint})
}

const chitin=light+`
vec4 paint(Hit h){
  float bone=floor(h.part+.25),hair=step(.24,h.part-bone);
  float heel=1.-smoothstep(.0,.11,abs(h.rest.y-.955));
  float band=ink(fract(h.rest.y*4.+.174)-.128,.056)*step(1.5,bone);
  float patina=lattice(h.rest*41.+uPattern);
  float fleck=smoothstep(.103,.116,abs(h.rest.x)*.471+h.rest.y*.176);
  vec3 c=mix(umber(),uBody,.075+.194*fleck+.117*hair);
  c=mix(c,umber(),.736*heel+.61*band);
  return vec4(lacquer(h,c*(.839+.276*patina),57.)+.113*hair*uGlow,1.);
}
`
export function legs(s,width,paint=chitin){
  const copies=copiesOf(6,i=>[[i,i%2?1:-1,width*(.911+.079*(i>>1)),0],[0,0,0,0]])
  return bodies(s.group,{name:'Six articulated legs · femora, tibiae and hooked feet',
    geometry:limbs(s.detail),copies,detail:s.detail,uniforms:s.uniforms,
    side:DoubleSide,paint,pose:frame+jointed})
}
