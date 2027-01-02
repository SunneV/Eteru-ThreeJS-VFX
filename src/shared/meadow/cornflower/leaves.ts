import {NormalBlending} from 'three'
import {surface,copiesOf,mark} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {support} from './support.js'
import {bed} from '../level.js'
import {pigment} from './pigment.js'

const shapeOf=droop=>frame+support+`
vec3 stemAt(float t){
  float bow=sin(3.141593*t);
  float bend=.136-.73*(uBloom.x-${bed})+.096*sin(2.*uT+uPattern);
  vec2 xz=unitAt(uPattern)*bow*bend+breeze*.036*bow;
  xz+=.91*uSlope.xy*bow*t;
  return vec3(xz.x,(uBloom.x-.245*uBloom.y)*t,xz.y);
}
vec3 surface(vec2 q){
  float v=q.y,w=2.*q.x-1.;
  vec3 stem=stemAt(v);
  if(seat.x<0.){
    float r=(.092-.041*v+.251*pow(v,6.))*uBloom.y*smoothstep(-.01,.058,v);
    vec2 d=unitAt(q.x*turn)*r;
    return stem+vec3(d.x,0.,d.y);
  }
  float a=seat.x+uPattern+.13*v*v;
  if(seat.y<0.){
    // Bud scales overlap the receptacle and shelter the petal roots.
    float b=pow(max(0.,sin(3.141593*v)),.72);
    float r=.051+v*(.94+.14*seat.z)+.079*b;
    float y=-.625+.186*v+.18*v*v-.074*b+.079*w*w*b;${droop?'y-=.161*v*v;':''}
    vec2 scale=spun(a-.19*v)*vec2(r,.235*w*b);
    return onDisc(scale,y);
  }
  float slender=1.-.27*seat.z;
  float blade=pow(max(0.,sin(3.141593*v)),.724);
  float tooth=pow(.5+.5*cos(46.*v+seat.x),3.);
  float u=v-.036*abs(w)*blade*sin(24.*v);
  float wave=.106*sin(4.24*uT-3.4*v+a)+uBloom.z*.52;
  float width=.307*blade*slender*(1.-.169*tooth);
  float roll=.36*sin(1.43*a-3.*v)+.17*wave;
  float r=u*(1.71+seat.w)*slender;
  vec2 xz=spun(a)*vec2(r,w*width*cos(roll));
  float y=u*(.56+.21*seat.w)+.32*sin(4.61*u)+v*v*wave+width*(.37*abs(w)+w*(wave+sin(roll))-.074*cos(w*5.));
  ${droop?`// Lower the blades as a loaded, reflexed corolla settles over them.
  vec3 p=stemAt(seat.y)+vec3(xz.x,y,xz.y)*uBloom.y;
  float ceiling=uBloom.x-(.451+.431*smoothstep(.61,1.921,r))*uBloom.y;
  float d=p.y-ceiling;
  p.y-=.5*(d+sqrt(d*d+.008))*smoothstep(.0,.391,v);
  return p;`:'return stemAt(seat.y)+vec3(xz.x,y,xz.y)*uBloom.y;'}
}
`
const paint=pigment+`
vec4 paint(Hit h){
  vec2 q=h.uv;
  float w=q.x*2.-1.,s=q.y,grain=lattice(vec3(q*vec2(23.,17.),h.seat.x));
  if(h.pos.y<.008||wilt(s,grain)<0.||uBloom.y<.013)discard;
  float rib=ink(w,.035);
  float branch=ink(fract(8.*s-.45*abs(w)+.05*grain)-.5,.03);
  float stem=step(h.seat.x,-.01);
  float cells=lattice(vec3(11.*w,21.*s,h.seat.x+uPattern));
  float edge=ink(abs(w)-.973,.038)*(1.-stem);
  float spine=ink(abs(w)-.081,.052)*(1.-stem);
  float line=mix(rib+branch*.21,.19*sin(46.*q.x),stem);
  vec3 c=mix(vec3(.004,.038,.045),vec3(.048,.244,.114),.61*s+.25*grain+.28*line);
  c*=.661+.267*grain+.221*cells-.38*spine-.164*branch;
  c+=vec3(.108,.29,.129)*max(0.,line)*.436;
  c+=vec3(.084,.127,.057)*edge;
  c*=mix(.79,1.08,smoothstep(.03,.93,s));
  c*=.47+.9*keyed(h.normal);
  c+=vec3(.134,.35,.21)*(.162*fresnel(h.normal,h.view,2.1)+.047*grain);
  return vec4(c,1.);
}
`

export function greenery({group,base=group,detail,uniforms,roll,own},droop=false){
  const shape=shapeOf(droop)
  surface(group,{name:'Curved stem with lanceolate leaves',detail,uniforms,shape,paint,
    columns:detail.pick(14,10,7),rows:detail.pick(25,15,7),
    copies:copiesOf(22,i=>[i<6?[i?i*2.4:-1,(.079+.009*own.layout)*i,.16*i,roll.range(-.39,.18)]:
      [(i-6)*Math.PI/8,-1,roll.next(),0],[0,0,0,0]])})
  mark(base,{name:'Pool of shade under the flower',detail,uniforms,radius:2.73,blending:NormalBlending,
    paint:pigment+`
vec4 mark(vec2 p,float r,float a){
  float shadow=.55*exp(-r*r*.74)+.38*exp(-r*r*9.);
  shadow*=uBloom.y*(1.-smoothstep(uDuration-1.13,uDuration-.15,uT));
  return vec4(.006,.011,.029,shadow);
}`})
}
