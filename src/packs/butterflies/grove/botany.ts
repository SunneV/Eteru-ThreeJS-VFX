import {copiesOf,mark,motes,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'

// The four traits of one individual stay the same from its roots to its crown.
// Draw the optional litter last so the seed of the plant is independent of LOD.
export function lot({roll},n,place){
  return copiesOf(n,(i,count)=>[place(i,count),[roll.next(),roll.next(),roll.next(),roll.next()]])
}

export function skin({group,detail,uniforms},name,x,y,copies,shape,paint,settings?){
  return surface(group,{name,copies,uniforms,detail,shape,paint,columns:detail.pick(...x),rows:detail.pick(...y),...settings})
}

export function earth({group,detail,uniforms},name,paint){
  return mark(group,{detail,uniforms,name,radius:4.6,paint:field+paint})
}

export function dust(s,name,n,place,mote,color,stretch=1.6){
  const copies=lot(s,s.loose(n),place)
  const speck=frame+`
  vec4 speck(vec2 f,float speed){
    float r=dot(f,f);
    vec3 dye=`+color+`;
    float glint=.72+.28*sin(6.7*uT+vTrait.x*19.);
    float k=(bell(r*5.)+.21*bell(r*1.6))*glint;
    return vec4(dye*(1.55+bell(r*12.)),k);
  }`
  return motes(s.group,{name,detail:s.detail,uniforms:s.uniforms,copies,mote,speck,stretch,fit:true})
}

export const season=`
float season(float t){
  return smoothstep(.025,.25,t)*outAt(uDuration-.56,uDuration-.05,t);
}
`

// Keep the flight path clear through the first bank. The original plant
// positions are restored before the display and the return of the scales.
const takeoff=`
float parting(){
  return smoothstep(uBirth-.18,uBirth+.32,uT)*outAt(uLaunch+.68,uHit-.16,uT);
}
float downwash(float r){
  float t=uT-uLaunch-.055*r;
  return smoothstep(0.,.133,t)*outAt(.151,.48,t)
    -.23*smoothstep(.35,.52,t)*outAt(.54,.79,t);
}
`
export const field=frame+season+takeoff+`
vec3 above(vec2 xz,float y){return vec3(xz.x,y,xz.y);}
vec3 section(vec3 axis,vec3 ref,float a){
  vec3 d=normalize(axis+vec3(1e-6));
  vec3 b=normalize(cross(d,ref)+vec3(1e-6,0.,0.));
  return cos(a)*b+sin(a)*cross(b,d);
}
float gust(float r){
  float t=uT-uHit-.077*r;
  return bell((t-.18)*5.3)-.35*bell((t-.53)*4.);
}
`

// A moving front through the fibres erodes the blade from its tip.
export const leaf=field+`
vec4 pigment(Hit h,vec3 dye,float start,float delay){
  float front=smoothstep(start,start+.26,uT)-smoothstep(uReturn+.14+.3*delay,uDuration-.05,uT);
  float tissue=.49*lattice(vec3(h.uv*vec2(16.,10.),h.trait.y*41.))+.38*h.uv.y+.1*h.trait.w;
  if(uT<.02||front<tissue+.01||h.pos.y<.006)discard;
  float hot=outAt(.0,.075,front-tissue)*outAt(uDuration-.19,uDuration-.045,uT);
  return vec4(dye+uGlow*(.72*hot),1.);
}
float vein(float x,float y,float repeatCount){
  float rib=ink(x,.024);
  float branches=ink(fract((y-.24*abs(x))*repeatCount)-.5,.04);
  return rib+.53*branches*outAt(.6,1.,abs(x));
}
`
