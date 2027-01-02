import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {shade} from '../contact.js'
import {bed,land} from './score.js'

export const grass=frame+`
uniform vec4 uReed;
float downdraft(){
  float age=uT-${land};
  return smoothstep(-.91,-.38,age)*outAt(.91,1.64,age);
}
float spanAt(float x){
  // Give the approaching hind tarsi room inside the rippled margins.
  return (.938+.018*uLayout)*smoothstep(-3.39,-2.31,x)*outAt(.706,2.77,x);
}
// The last downdraft bows and rolls the blade back into its sheath.
vec3 foldIntoSheath(vec3 p){
  float t=uReed.w;
  vec3 root=vec3(-3.33*uDirection,.01,0.);
  vec3 d=p-root;
  d.xy=spun(-uDirection*(1.-t)*(.679+.175*abs(d.x)))*d.xy;
  return root+d*t;
}
vec3 blade(float x,float v){
  float z=v*spanAt(x);
  float y=${bed}+.083*x-.039*x*x+.163*z*z+.041*z+uReed.x*(1.+.264*x);
  y+=.57*uReed.y*smoothstep(1.11,2.73,x);
  return vec3(x*uDirection,y,z);
}
`
const surfaceShape=grass+`
vec3 surface(vec2 uv){
  float x=6.12*uv.x-3.36,v=1.-abs(uv.y*4.-2.);
  vec3 p=blade(x,v);
  float margin=smoothstep(.706,.994,abs(v));
  float bend=smoothstep(1.146,2.75,x);
  float fold=sin(v*3.14159)*(.12*bend+.052*margin);
  float wave=.021*sin(58.*uv.x+uPattern+3.*uT)+.03*sin(31.*uv.x-2.*uT);
  p.y-=.027*smoothstep(.49,.51,uv.y)*(1.-smoothstep(.88,1.,abs(v)));
  p.y+=margin*wave+.022*exp(-abs(v)*29.)+fold;
  p.y+=bend*(.084*sin(4.1*x+uPattern+.814*uT)+.049*breeze.x);
  p.y-=.753*outAt(-3.36,-2.612,x)+.369*bend;
  p.z+=.524*bend*(.414+.136*uLayout)+.031*bend*sin(2.84*uT);
  return foldIntoSheath(p);
}
`

// A handful of side shoots start in the same sheath. Their tips lag the
// impact and rotate independently in the wind.
const shoots=grass+`
vec3 surface(vec2 q){
  float u=q.x,v=1.-abs(q.y*4.-2.);
  float gust=downdraft()*smoothstep(.04,.44,u);
  float a=seat.x+.371*u*trait.z+.103*gust*sign(seat.x);
  vec3 base=vec3(-3.337,.031,0.);
  float raw=sin(3.14159*u);
  float width=seat.w*(.093+pow(max(0.,raw),.747))*outAt(.893,1.,u);
  float bend=u*u*(.13*sin(3.418*uT+7.*u+trait.x)+.361*uReed.y+.186*uReed.x);
  vec2 root=unitAt(a),axis=vec2(-root.y,root.x);
  base.xz+=root*seat.y*u+axis*(v*width+.261*raw);
  base.x*=uDirection;
  base.y+=seat.z*(u+.39*raw)+.413*raw+bend-.172*u*u;
  base.y+=width*(.23*v*v+.618*v*u*trait.z-.061*smoothstep(.49,.51,q.y));
  base.y*=1.-.396*gust;
  return foldIntoSheath(base);
}
`
const pigment=frame+shade+`
vec4 paint(Hit h){
  float u=h.uv.x,v=1.-abs(h.uv.y*4.-2.);
  float across=abs(v);
  float l=lattice(vec3(u*5.64,v*4.28,uPattern));
  float fibre=lattice(vec3(u*12.,v*48.,uPattern));
  float freckle=lattice(vec3(u*125.,v*42.,uPattern));
  float span=v*(1.-.117*u)+.022*l;
  float vein=ink(abs(fract(7.43*span)-.5),.044);
  float rib=ink(v,.027);
  float thin=ink(abs(fract(24.*span)-.5),.056);
  float edge=ink(1.-across,.031);
  float t=.267*l+.38*fibre+.197*freckle+.156*u;
  vec3 deep=vec3(.007,.062,.047),verdant=vec3(.184,.349,.067);
  vec3 c=mix(deep,verdant,t*t*1.4);
  c=mix(c,vec3(.488,.461,.096),.238*vein+.39*rib+.107*thin);
  float dry=smoothstep(.781,.991,u+.162*fibre)*.97+.39*edge;
  c=mix(c,vec3(.61,.337,.051),min(1.,dry));
  c*=.838+.212*freckle+.13*l;
  c+=vec3(.2,.291,.097)*.157*smoothstep(.648,.881,freckle);
  vec3 n=h.normal,eye=h.view;
  c*=vec3(.263,.321,.362)+vec3(.748,.821,.64)*keyed(n);
  c+=vec3(.229,.33,.213)*(.29*fresnel(n,eye,2.97)+.267*gloss(n,eye,27.));
  if(h.seat.w>.001)c*=vec3(.724,.854,.912)*(.861+.152*h.trait.y);
  else c*=shadowAt(h.pos);
  return vec4(c,1.);
}
`
export function grassBlade({group,detail,uniforms,roll}){
  surface(group,{name:'Dune grass · arched landing blade',detail,uniforms,
    columns:detail.pick(128,74,42),rows:detail.pick(56,34,16),shape:surfaceShape,paint:pigment})
  const shootsAt=[[-.69,2.636,.331,.35],[.153,3.58,.272,.269],[-.335,3.2,.644,.311],
    [.72,1.563,.706,.172],[1.14,1.279,.377,.142],[-1.936,1.794,.937,.129],[2.163,1.16,.093,.173]]
  surface(group,{name:'Dune grass · twisted basal shoots',detail,uniforms,shape:shoots,paint:pigment,
    columns:detail.pick(42,27,15),rows:detail.pick(16,12,8),copies:copiesOf(detail.pick(7,6,4),
      i=>[shootsAt[i],[roll.range(0,23),roll.next(),roll.sign(),0]])})
}
