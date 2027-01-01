import {eyes,light} from '../cuticle.js'

const pigment={
  emperor:`
  vec3 c=mix(vec3(.016,.253,.066),uGlow,.34+.21*grain);
  if(h.part>9.5){
    float black=1.-smoothstep(.27,.46,abs(p.z)/.131-.414*bell((band-.48)*6.));
    float flank=1.-smoothstep(.05,.13,abs(p.y+.068));
    float spot=bell((band-.12)*11.)*flank;
    float saddle=max(black*smoothstep(-.044,.039,p.y),max(spot,ring));
    c=mix(mix(uBody,vec3(.11,.83,1.),.24+.32*grain),uDeep,saddle);
    if(h.part>19.5)c=uDeep;
  }else if(h.part<2.5){
    c=mix(c,vec3(.003,.051,.035),.72*seam);
    if(h.part>1.5)c*=.52;
  }else if(h.part>5.5)c*=.7;
  `,
  demoiselle:`
  float metallic=.5+.4*cos(2.15+4.*abs(dot(n,v))+.65*grain+1.9*p.y);
  vec3 c=mix(uBody*.374,uGlow*.382,metallic);
  c=mix(c,uDeep,h.part>9.5?.96*ring:.67*seam);
  c+=mix(vec3(.001,.036,.174),vec3(.19,.81,.432),metallic)*gloss(n,v,19.);
  if(h.part<2.5)c*=.46+.47*smoothstep(-.18,.05,p.y)+.11*grain;
  if(h.part>16.5)c=mix(c,vec3(.92,.178,.018),1.-smoothstep(-.067,-.033,p.y));
  if(h.part>19.5)c=uDeep;
  `,
  lacewing:`
  float stripe=1.-smoothstep(.048,.081,abs(p.z)+.018*grain);
  vec3 c=mix(uBody,vec3(.73,.934,.162),stripe*smoothstep(.02,.148,p.y));
  c=mix(c,vec3(.218,.492,.087),h.part>9.5?.46*ring:.39*seam);
  if(h.part>5.5&&h.part<7.5)c=mix(vec3(.271,.162,.024),uGlow,.49+.18*sin(142.*p.x));
  `
}
const irises={
  emperor:'mix(vec3(.026,.637,.393),vec3(.004,.061,.209),smoothstep(.033,.264,p.y))',
  demoiselle:'vec3(.009,.058,.094)',
  lacewing:'mix(vec3(.853,.279,.013),uGlow,smoothstep(-.02,.224,p.y))'
}

export function coat(form){
  return eyes+`
uniform float uAbdomen;
vec4 paint(Hit h){
  vec3 p=h.rest,n=h.normal,v=h.view;
  float grain=lattice(61.*p+uPattern);
  if(abs(h.part-4.)<.5){
    vec3 iris=${irises[form]};
    float focus=pow(max(0.,dot(n,v)),62.);
    float facet=facets(vec2(49.*p.x-17.*abs(p.z),p.y*26.));
    iris*=.82+.18*facet;
    vec3 shine=glass(h)*(.81-.52*focus)+iris*(.23+.61*keyed(n))*(1.-.96*focus);
    return vec4(shine,1.);
  }
  if(abs(h.part-5.)<.5)return vec4(glass(h),1.);
  float band=fract((-p.x-.31)*${form==='lacewing'?'9.':'10.'}/uAbdomen);
  float ring=ink(band-.047,.049);
  float seam=ink(fract(4.62*p.x-2.67*p.y+.028*grain)-.5,.04);
  ${pigment[form]}
  if(abs(h.part-6.)<.5)c*=mix(.12,.79,smoothstep(-.185,-.067,p.y));
  if(abs(h.part-7.)<.5)c*=.48;
  c*=.81+.26*grain+.046*sin(171.*p.x);
  c=lacquer(h,c,42.);
  c+=vec3(.71,.91,1.)*(.44*sky(n,v)+.53*gloss(n,v,82.));
  return vec4(c,1.);
}
`
}
export function feet(form){
  return light+`
vec4 paint(Hit h){
  float t=h.rest.y;
  vec3 bone=${form==='lacewing'?'mix(uBody,uGlow,.343)':'mix(uDeep,uBody,.052)'};
  float joint=1.-smoothstep(.01,.174,min(t,1.-t));
  vec3 c=bone*(1.-.66*joint);
  if(h.part>2.9)c*=.32;
  c=lacquer(h,c,67.);
  ${form==='emperor'?`
  float gather=bell((uT-uHit)*2.71);
  c+=vec3(.163,.341,.379)*gather*(.156+.67*fresnel(h.normal,h.view,1.77));
  `:''}
  return vec4(c+vec3(.067,.13,.176)*sky(h.normal,h.view),1.);
}
`
}
