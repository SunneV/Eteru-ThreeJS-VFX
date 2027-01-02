import {NormalBlending} from 'three'
import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {water} from '../scores.js'

// Shafts stand beyond the larva. Small vortices near the snag lift silt
// with the passing surge, which settles long before the new grains bind.
const lightwell=frame+`
vec3 surface(vec2 q){
  float t=q.x;
  float wave=.106*sin(1.34*uT+seat.w+.48*t);
  float x=seat.x+(q.y-.5)*(1.37-.49*t)*seat.y+t*1.63+wave;
  float z=seat.z-t*.871+q.y*trait.x;
  return vec3(x*uDirection,${water}-.097+t*3.632,z);
}
`
const dapple=frame+`
vec4 paint(Hit h){
  float t=h.uv.x,v=h.uv.y;
  float grain=lattice(vec3(t*1.76,v*8.46,uPattern+h.seat.w+.447*uT));
  float cut=bell((v-.5)*4.529);
  float beam=sin(3.141593*t);
  float cloud=.139+.873*grain*grain;
  vec3 c=mix(vec3(.012,.139,.174),vec3(.269,.589,.741),grain);
  return vec4(c,cut*beam*cloud*.193);
}
`

export function depth({group,detail,own,uniforms,loose,roll},actor){
  surface(group,{name:'Stream · fractured light through the surface',detail,uniforms,
    rows:detail.pick(11,7,4),columns:detail.pick(16,12,8),shape:lightwell,paint:dapple,
    transparent:true,flat:true,order:2,
    copies:copiesOf(9,i=>[[i*.823-3.98,roll.range(1.36,2.88),roll.range(-1.75,-.943),roll.next()*6.3],
      [roll.range(-.341,.378),0,0,0]])})
  const base=actor.rock
  motes(group,{name:'Stream · silt released as the hind foot finds its purchase',detail,uniforms,
    copies:copiesOf(loose(own.count*11,41),()=>[
      [base.x+roll.range(-.371,.341),base.y+.193,base.z+roll.range(-.523,.084),roll.range(.021,.077)],
      [roll.range(3.341,3.911),roll.range(.076,.631),roll.next(),roll.next()]]),
    fit:true,stretch:.261,blending:NormalBlending,
    mote:frame+`
    vec4 mote(float clock){
      float age=clock*uDuration-trait.x;
      float u=clamp(age/(1.28+.711*trait.z),.0,1.);
      float rise=sin(u*3.141593);
      float x=seat.x-(1.26+.54*trait.w)*grow(age,1.34)*uPower;
      float curve=u*6.79+trait.w*6.28;
      float y=seat.y+trait.y*rise*(1.34-.714*u+.203*sin(curve));
      float z=seat.z+.286*u*trait.z+.213*rise*cos(curve);
      return vec4(x*uDirection,y,z,seat.w*rise);
    }`,
    speck:`
    vec4 speck(vec2 q,float speed){
      return vec4(.458,.376,.204,.41*(1.-smoothstep(.0,1.,dot(q,q))));
    }`})
}
