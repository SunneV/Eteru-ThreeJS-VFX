import {bed} from '../../../shared/meadow/level.js'
import {shade} from '../contact.js'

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
  if(uBreed<.5)return color*vec3(.958,.832,.749)*shade;
  vec3 delta=uLamp-p;
  float climb=max(0.,delta.y-.483);
  float glow=uEffort.w*max(0.,delta.y)/((dot(delta,delta)+.083)*(1.+3.81*climb*climb));
  vec3 c=color*vec3(.192,.357,.728)+vec3(.002,.003,.021);
  float vein=ink(z,.037)+.52*ink(sin(6.11*x-4.77*abs(z)-1.378*z*z),.119);
  return (c+uGlow*(.184+1.674*color.g+.186*vein)*glow)*shade;
}
`
