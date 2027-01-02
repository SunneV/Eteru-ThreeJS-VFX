import {DoubleSide,Vector2,Vector3} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {blade} from '../../../shared/meadow/blade/leaf.js'
import {cradle} from './rig.js'
import {light} from '../cuticle.js'
import {model} from '../model.js'

// All eggs grow out of the loaded leaf. The new one stays at the tip of
// the abdomen until transfer, after which air and the rebounding blade
// pull the thread and the older stalks in slightly different directions.
const pose=blade+`
uniform vec2 uEgg;
void pose(inout vec3 p,inout vec3 n){
  float x=seat.x,z=seat.y;
  float u=(x+2.59)/5.17,v=z/halfWidth(u);
  vec3 at=placeOnLeaf(u,v);
  float fresh=1.-step(.5,seat.z);
  float draw=mix(1.,uEgg.x,fresh);
  float spawn=mix(1.,smoothstep(uHit+.78,uHit+1.05,uT),fresh);
  // The stalk grows in length. Keep its radius as the abdomen lifts.
  float amount=part>.5?spawn:step(.00001,draw);
  float height=seat.w*draw;
  float wind=.057*sin(5.31*uT+trait.x)+.33*uLeaf.y-.161*uLeaf.x;
  float breezeGain=1.-fresh*(1.-smoothstep(6.53,7.23,uT));
  float arc=wind*breezeGain;
  float give=bell((uT-6.731)*7.08)*fresh;
  float fraction=part>.5?1.:p.y;
  if(part>.5)p.y=p.y*spawn+height+.036;
  else p.y=p.y*(height+.036);
  p.xz*=amount;
  float bow=sin(3.141593*fraction)*draw;
  p.x+=fraction*arc+bow*(.038-.081*give+.397*arc);
  p.z+=fraction*fraction*arc*.863+bow*.019;
  p.y-=fraction*.021*give;
  if(fresh>.5)p+=vec3(0.,uEgg.y-at.y-.036-height,0.)*fraction;
  p+=at;
}
`
const pigment=light+`
vec4 paint(Hit h){
  vec3 n=h.normal,v=h.view;
  float wax=lattice(h.rest*141.+uPattern);
  vec3 c=mix(vec3(.291,.516,.193),vec3(.849,1.,.844),.163+.67*keyed(n)+.14*wax);
  if(h.part<.5)c=mix(vec3(.184,.344,.128),vec3(.696,.829,.474),.17+.77*keyed(n));
  else c*=.81+.22*smoothstep(-.072,.061,h.rest.y);
  c+=vec3(.64,.882,.921)*(.273*fresnel(n,v,2.)+.418*gloss(n,v,74.));
  return vec4(c,1.);
}
`
export function eggs({group,detail,own,uniforms,roll}){
  const m=model(detail),point=new Vector3()
  m.line(0,[[0,0,0],[-.008,.55,0],[0,1,0]],u=>.007+.004*Math.pow(1-u,9))
  m.oval(1,[0,0,0],[.047,.082,.046],.071,0,detail.pick(19,11,7))
  const {x,z}=cradle(own,{stem:0,curl:0,draw:0},point)
  const pin=new Vector2()
  uniforms.uEgg={value:pin}
  bodies(group,{name:'Lacewing · silk stalks and pearl eggs',uniforms,detail,geometry:m.finish(),
    pose,paint:pigment,side:DoubleSide,copies:copiesOf(own.count,i=>{
      const at=x+.812+.247*(i-1)+.041*own.layout+roll.range(-.046,.046)
      return [i?[at,-roll.range(.816,1.058),i,roll.range(.218,.341)]:[x,z,0,.422],
        [roll.range(0,6.28),0,0,0]]
    })})
  return f=>{
    cradle(own,f,point)
    pin.set(f.draw,point.y)
    point.x*=own.direction
    return point
  }
}
