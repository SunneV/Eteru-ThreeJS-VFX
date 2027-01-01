import {bed} from '../../../shared/meadow/level.js'

// Foot shadows use the actual six solver tips. A raised tarsus loses its
// contact shadow continuously instead of dragging six marks through a stride.
export const shade=`
uniform vec3 uPads[6];
uniform vec4 uChest;
float shadowAt(vec3 p){
  vec3 delta=uChest.xyz-p;
  float belly=exp(-1.39*delta.x*delta.x-3.71*delta.z*delta.z);
  float near=1.-smoothstep(.41,1.53,delta.y);
  float shade=.488*belly*near;
  for(int i=0;i<6;i++){
    vec3 d=uPads[i]-p;
    float foot=43.*d.x*d.x+94.*d.z*d.z+172.*d.y*d.y;
    shade+=.611*max(0.,1.-foot*.497);
  }
  return 1.-min(.867,shade*smoothstep(.35,.76,uChest.w));
}
`

// The leaf shader exposes contact colour in surface coordinates. Use its
// deformed point to illuminate veins exactly below the lantern at dusk.
export const onBlade=shade+`
uniform float uBreed;
uniform vec3 uLamp;
uniform vec4 uEffort,uPerch;
vec3 lightThroughWater(vec3 color,vec2 uv){
  float x=5.17*uv.x-2.59;
  float z=uv.y*(1.477+.066*uLayout)*pow(max(0.,sin(3.141592*uv.x)),.748)*(1.31-.65*uv.x);
  float y=${bed}-.074*x+.019*x*x+.134*z*z+.047*z+uPerch.x*(1.+.274*x);
  vec3 p=vec3(x*uDirection,y,z);
  float shade=shadowAt(p);
  if(uBreed<.5)return color*shade;
  vec3 delta=uLamp-p;
  float climb=max(0.,delta.y-.483);
  float glow=uEffort.w*max(0.,delta.y)/((dot(delta,delta)+.083)*(1.+3.81*climb*climb));
  vec3 c=color*vec3(.192,.357,.728)+vec3(.002,.003,.021);
  return (c+uGlow*(.22+1.81*color.g)*glow)*shade;
}
`
