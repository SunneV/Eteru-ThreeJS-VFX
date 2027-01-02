import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame,bonePlacement,jointed} from '../../armature.js'
import {model} from '../../model.js'
import {jointColor,feet} from '../feet.js'
import {length} from './spade.js'

function palm(d){
  const m=model(d)
  m.oval(0,[.013,.44,.011],[.212,.559,.179],-.057,.186,d.pick(26,16,10))
  m.oval(0,[.008,.907,0],[.149,.248,.123],.117)
  m.line(0,[[.09,.132,-.13],[.15,.531,-.126],[.116,.876,-.081]],q=>.026-.012*q)
  m.hull(1,[[-.055,.046,.069,.081,.087],[.071,.091,.121,.113,.171],
    [.226,.084,.144,.163,.148],[.357,.123,.119,.149,.174],[.419,.148,.061,.116,.157]])
  // Four distinct dactyls: the two ventral spurs are longer and more
  // hooked. Fine carinae radiate onto the buttress behind each tooth.
  for(let i=0;i<4;i++){
    const y=.016+.073*i,x=length-.022*i-.011*i*i
    m.line(2,[[.288,y,.057],[.391,y,.021],[x-.104,y+.017,-.014],[x,y-.016+.02*i,-.053]],
      q=>.061-.056*q+.007*Math.sin(q*3.18),d.pick(19,12,7),d.pick(12,9,6))
    m.line(3,[[.093,.071+.017*i,.113],[.221,.056+.048*i,.14],[.374,y,.078]],
      q=>.019-.011*q)
  }
  // A separate three-part tarsus is folded against the hand.
  m.oval(5,[.239,.138,.132],[.123,.067,.044],-.287)
  m.oval(5,[.353,.117,.134],[.093,.052,.041],-.153)
  m.line(5,[[.397,.127,.137],[.466,.094,.116],[.501,.037,.103]],q=>.039-.033*q,8)
  for(const z of [-1,1]){
    m.line(4,[[.077,.141,.069*z],[.213,.236,.109*z],[.361,.304,.101*z],
      [.476,.316,.072*z]],q=>.033-.029*q,12)
    for(let i=0;i<13;i++){
      const x=.103+i*.023
      m.line(4,[[x,.192+.221*x,.068*z],[x+.026,.293+.138*x,.118*z]],
        q=>.008-.007*q,3,4)
    }
  }
  return m.finish()
}

const pose=frame+bodyFrame+bonePlacement+`
void pose(inout vec3 p,inout vec3 n){
  if(part<.5){placeLimb(p,n);return;}
  int k=int(seat.x)*5;
  vec3 start=uBones[k+1];
  vec3 x=normalize(uBones[k+4]-start);
  vec3 z=normalize(cross(x,vec3(0.,1.,0.)));
  vec3 y=cross(z,x);
  mat3 basis=mat3(x,y,z*seat.y);
  p=start+basis*p;
  n=basis*n;
  carry(p,n);
}
`
const blades=jointColor+`
vec4 paint(Hit h){
  float k=floor(h.part+.5);
  vec3 p=h.rest;
  float grain=lattice(127.*p+uPattern);
  float polished=smoothstep(.372,.581,p.x);
  float ridges=sin(89.*p.y+2.17*p.x+grain);
  vec3 dye=mix(uBody*.517,uGlow,.056+.117*grain+.014*ridges);
  if(k==0.){
    float fold=ink(p.y-.127,.034)+ink(p.y-.806,.024);
    dye*=.401+.416*grain-.214*fold;
    dye+=vec3(.11,.043,.018)*ink(p.x-.061,.028);
  }
  if(k==1.)dye*=.669+.413*grain;
  if(k==2.)dye=mix(uGlow*.818,umber(),.158+.832*polished)+uGlow*.265*ink(p.x-.451,.014);
  if(k>=3.)dye=mix(uBody,uGlow,.254+.283*grain);
  if(k==5.)dye*=.271+.268*grain;
  vec3 c=lacquer(h,dye,78.)+.31*sky(h.normal,h.view);
  c+=uGlow*.287*fresnel(h.normal,h.view,2.2)*smoothstep(.247,.529,p.x);
  return vec4(c,1.);
}
`
const tarsus=jointColor+`
vec4 paint(Hit h){
  float lip=ink(h.rest.y-.301,.062)+ink(h.rest.y-.367,.031);
  float grain=lattice(h.rest*97.+uPattern);
  vec3 c=mix(uBody*.644,uGlow,.087+.064*sin(7.*h.rest.y)+.109*grain);
  c*=1.-.284*lip;
  c+=vec3(.092,.044,.007)*ink(h.rest.x-.021,.019);
  c*=1.-.547*step(1.87,h.part);
  return vec4(dyedLeg(h,c),1.);
}
`
export function legs({group,detail,uniforms}){
  bodies(group,{name:'Mole cricket · paired four-toothed digging hands',
    geometry:palm(detail),copies:copiesOf(2,i=>[[i,i?1:-1,1,0],[0,0,0,0]]),
    pose,paint:blades,side:DoubleSide,detail,uniforms})
  bodies(group,{name:'Mole cricket · four bracing feet',geometry:feet(detail,1.091,'three'),
    copies:copiesOf(4,i=>[[2+i,i%2?1:-1,i<2?.823:1.101,0],[0,0,0,0]]),
    pose:frame+jointed,paint:tarsus,side:DoubleSide,detail,uniforms})
}
