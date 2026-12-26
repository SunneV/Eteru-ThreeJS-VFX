import {AddEquation,CustomBlending,MinEquation,OneFactor,ZeroFactor} from 'three'
import {copiesOf,surface} from '../../core/formKit/index.js'
import {gl} from '../showKit.js'

// Smoke behind the letters. It is a ceiling for the light that is already there
// and not a cover: a dark sky stays as it is, a bright one goes dark around
// every stroke, and where two pieces meet nothing is counted twice.
const WIDE=.20
const reach=gl`
vec2 around(vec4 seat,vec2 u){return mix(min(seat.xy,seat.zw)-${WIDE}*sheet.z,max(seat.xy,seat.zw)+${WIDE}*sheet.z,u);}
`
const shape=reach+gl`
vec3 surface(vec2 u){
  float s=now()-when.x;
  if(s<litAt(min(trait.y,trait.z))||s>freeAt(.5*(seat.xy+seat.zw))+.4)return vec3(0.,-9.,0.);
  return hang(around(seat,u),-.05*sheet.z);
}
`
const paint=reach+gl`
uniform float shade;
vec4 paint(Hit h){
  float t=now(),s=t-when.x;vec2 q=around(h.seat,h.uv),a=h.seat.xy,go=h.seat.zw-a;
  float along=clamp(dot(q-a,go)/max(dot(go,go),1e-6),0.,1.),far=length(q-a-go*along)/(${WIDE}*sheet.z);
  float born=s-litAt(mix(h.trait.y,h.trait.z,along)),gone=(s-freeAt(q))/.3;
  far+=.35*(lattice(vec3(q/sheet.z*5.+vec2(0.,-t*.9),t*.7+pattern))-.5);
  float cover=shade*smoothstep(1.,.25,far)*smoothstep(0.,.10,born)*smoothstep(1.,0.,gone)*lensAt();
  if(cover<.01)discard;
  // How bright it may be here at most.
  return vec4(vec3(.010,.012,.022)+.35*(1.-cover)/cover,1.);
}
`
export function shadeOf(w,strokes,{page,light,order=9}){
  const {group,H,uniforms,detail}=w
  const mesh=surface(group,{name:'Smoke behind the letters',columns:1,rows:1,uniforms,detail,transparent:true,order,shape:H+page+shape,paint:H+light+paint,copies:copiesOf(strokes.length,i=>{
    const [ends,first,last]=strokes[i]
    return [ends,[0,first,last,0]]
  })})
  Object.assign(mesh.material,{blending:CustomBlending,blendEquation:MinEquation,blendSrc:OneFactor,blendDst:OneFactor,blendEquationAlpha:AddEquation,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor})
}
