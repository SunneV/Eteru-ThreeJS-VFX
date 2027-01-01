import {dew} from './list.js'

// The moving pool of light and the drop share a material point on the
// blade. The contact vanishes as the bead rolls over the end.
export const release=2.664
export const beadPath=`
vec2 beadAt(float t){
  float roll=smoothstep(.327,${release},t);
  float v=.089*sin(6.66*t+.24)*sin(roll*3.141593);
  return vec2(.605+.382*roll,v);
}
`
export const contactLight=beadPath+`
vec3 lightThroughWater(vec3 c,vec2 uv){
  float t=uT-uHit;
  float early=uT-${dew.echoes[0][0]};
  bool first=t<-.6;
  float age=first?early:t;
  float fall=1.-smoothstep(.0,.37,max(.0,-age));
  float fade=first?smoothstep(.061,.34,age):smoothstep(${release}-.071,${release}+.09,t);
  if(fall<=0.||fade>=1.)return c;
  vec2 centre=first?vec2(.427,.141):beadAt(t);
  vec2 d=(uv-centre)*vec2(5.17,2.9-2.44*centre.x);
  float scale=(first?.111:.193)*pow(uPower,.3333);
  float spread=1.+.694*bell((age-.091)*11.)+.57*(1.-fall);
  d/=scale*spread;
  float focus=bell(length(d-vec2(.35*uDirection,-.064))*2.35);
  float rim=bell((length(d)-.91)*4.88);
  float shade=exp(-dot(d,d)*.78);
  vec3 transmitted=c*(1.-.591*shade)+vec3(.244,.469,.134)*(focus+.232*rim);
  return mix(c,transmitted,fall*(1.-fade));
}
`
