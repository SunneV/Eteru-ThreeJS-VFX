import {copiesOf,surface} from '../../../../core/formKit/index.js'
import {optics} from '../light.js'

// Three broken collars ride on the same axles as the writing. The tabs
// at the joints sit under the radial pulses when the escapement locks.
const dies=`
float temper(float layer,float key){
  float t=uT-.26*layer-.19*key;
  return smoothstep(.19,.86,t)*(1.-smoothstep(4.44,5.63,t));
}
vec3 surface(vec2 v){
  float layer=seat.x,house=TAU/uPlan.x;
  float alive=temper(layer,seat.w);
  float tooth=pow(max(0.,1.-abs(v.x-.5)*8.),.52);
  float rim=sin(PI*smoothstep(-.018,1.018,v.x));
  float width=min(1.,.04+rim*6.);
  float a=dial(layer)+house*(seat.y+(v.x-.5)*.972*alive);
  float joint=v.y*TAU;
  vec2 bevel=polar(joint);
  bevel=sign(bevel)*pow(abs(bevel),vec2(.55));
  float reach=.072+.039*tooth+.017*step(layer,.5);
  float strike=burst(uT-uHit-.022*layer,17.);
  float twist=(1.-alive)*.9+strike*.24*sin(4.*uT+seat.y);
  vec2 crossSection=spun(twist)*bevel*vec2(reach,.034+.061*tooth)*alive*width;
  float r=seat.z+.41*(1.-alive)+crossSection.x+.085*tooth;
  vec2 point=polar(a)*r*uPlan.w;
  float y=throwUp(layer)+.021+crossSection.y;
  return vec3(point.x,max(.014,y),point.y);
}
`

const patina=optics+`
vec4 paint(Hit h){
  float t=uT-uHit,v=h.uv.y*TAU,x=h.uv.x-.5,layer=h.seat.x;
  vec3 stroke=vec3(x*16.,cos(v)*.77,sin(v)*.77)+h.seat.y*13.+uSeed;
  float salt=strata(stroke*3.);
  float grain=lattice(stroke*vec3(3.,21.,21.));
  float metal=.15+.48*grain+.23*salt;
  float track=ink(abs(cos(v))-.71,.068);
  float enamel=1.-smoothstep(.2,.35,abs(cos(v)));
  float stamp=ink(abs(x)+.11*abs(cos(v))-.085,.009);
  float pin=ink(sin(x*PI*16.),.144)*step(abs(cos(v)),.36);
  float rim=fresnel(h.normal,h.view,3.);
  float spec=gloss(h.normal,h.view,62.);
  float sun=sat(dot(h.normal,normalize(vec3(.24,.91,-.44))));
  vec3 brass=mix(uDeep*.16,vec3(1.,.485,.12),sun*.63+.28*rim+.19*grain);
  vec3 blue=vec3(.008,.04,.055)*(.64+salt);
  vec3 c=mix(brass*metal,blue,enamel*.84);
  float ignition=peak((t+.57-.15*layer)*7.)+bell(t,2.1)*uPower;
  c+=mix(uBody,uGlow,.35)*(.31*track+.49*pin+.84*stamp)*(.63+ignition);
  c+=uGlow*(spec*1.95+.12*rim)+uBody*ignition*(.11+.72*salt);
  if(salt<smoothstep(1.37,2.16,t-.24*h.seat.w))discard;
  return vec4(c,1.);
}`

export function armature(s,p,turn){
  const {group,detail,uniforms}=s
  surface(group,{name:'Teeth of the meridian',uniforms,detail,columns:detail.pick(38,23,14),rows:detail.pick(12,9,6),
    copies:copiesOf(p.count*3,i=>{
      const layer=Math.floor(i/p.count),j=i%p.count
      return [[layer,j,[1.53,2.57,1.357][layer],j/p.count],[0,0,0,0]]
    }),shape:optics+turn+dies,paint:patina})
}
