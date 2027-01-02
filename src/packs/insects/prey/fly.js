import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {eyes} from '../cuticle.js'
import {model} from '../model.js'

// Secondary prey. House flies carry their mass close to the wing roots,
// whereas midges have a long abdomen and fine, extended legs.
function fly(detail,slender){
  const m=model(detail),scale=slender?.61:1,tail=slender?1.32:1
  m.oval(0,[.007,.004,0],[.083,.081*scale,.068*scale],.16,0,detail.pick(19,13,7))
  for(let j=0;j<5;j++){
    const width=scale*(.052+.006*Math.cos(j*.81))
    m.oval(1+j*.1,[-.054-j*.025*tail,-.008-.011*j,0],
      [.048*tail,width*.93,width],.272,0,detail.pick(14,9,6))
  }
  m.oval(2,[.088,.006,0],[.046,.06*scale,.064*scale],-.38)
  for(const s of [-1,1]){
    m.oval(3,[.097,.022,.042*scale*s],[.051*scale,.053*scale,.039*scale],.32,.19*s)
    m.oval(4,[-.062,-.017,.086*scale*s],[.012,.013,.011],.21,0,8)
    m.line(4,[[-.032,-.004,.047*s*scale],[-.062,-.017,.086*s*scale]],()=>.004,2,4)
    for(let i=0;i<3;i++){
      const x=.044-i*.039,factor=slender?1.46:1
      const pt=(a,b,c)=>[x+a*factor,b*factor-.046*scale,s*(.021*scale+c*factor)]
      m.line(5+i,[pt(0,0,0),pt(.026-i*.047,.003,.057),pt(.034-i*.057,-.072,.083),
        pt(.082-i*.105,-.099,.102),pt(.084-i*.115,-.112,.095)],
      t=>.0019+.0036*(1-t),detail.pick(12,7,5),4)
    }
    m.line(8,[[.107,.046,.006*s],[.139,.058,.009*s],[.165,.079,.031*s]],t=>.006-.004*t,5,4)
  }
  m.line(8,[[.111,-.024,0],[.126,-.056,0],[.14,-.074,0]],t=>.013-.006*t,5,5)
  return m.finish()
}

const controls=`
uniform vec4 uMidge,uBuzz;
`
const place=frame+controls+`
void onPrey(inout vec3 p){
  p.yz=spun(uBuzz.z)*p.yz;
  p.xy=spun(uBuzz.y)*p.xy;
  p.xz=spun(uBuzz.x)*p.xz;
  p.x*=uDirection;
}
`
const pose=place+`
void pose(inout vec3 p,inout vec3 n){
  if(part>4.5&&part<7.5){
    float stride=smoothstep(.03,.16,-p.y);
    p.x+=.037*stride*sin(37.1*uT+part*2.7+sign(p.z)*1.76)*uBuzz.w;
    p.y+=.023*stride*cos(24.2*uT+part)*uBuzz.w;
  }
  onPrey(p);
  onPrey(n);
  p+=uMidge.xyz;
  if(uMidge.w<.001)p=vec3(0.);
}
`
const paint=eyes+controls+`
vec4 paint(Hit h){
  if(uMidge.w<cellular(floor(h.rest*124.)))discard;
  float k=h.part;
  float shell=.5+.5*dot(h.normal,h.view);
  vec3 c=mix(vec3(.021,.065,.131),vec3(.039,.402,.431),shell);
  if(k>.91)c*=.47+.432*smoothstep(.42,.91,sin(198.*h.rest.x+5.*h.rest.y));
  if(k>1.91)c=vec3(.024,.022,.031);
  if(k>2.91&&k<3.12)return vec4(glass(h)*.674+vec3(.697,.043,.009)*(.26+.75*shell),1.);
  if(k>3.9&&k<4.2)c=vec3(.975,.579,.027);
  return vec4(lacquer(h,c,61.),1.);
}
`

// A single pair of wings. The club-shaped halteres stay on the thorax.
const wing=place+`
vec3 surface(vec2 uv){
  float side=seat.x,u=uv.x,v=uv.y*2.-1.;
  float a=107.46*uT+uPattern;
  float speed=uBuzz.w,beat=sin(a-.641*u);
  float sweep=-.27-.53*(1.-speed)+.277*cos(a)*speed;
  float width=.072*sqrt(max(.0,sin(u*3.141593)))*(.738+.438*u);
  vec3 q=vec3(width*(v-.316*u),.023*sin(3.14*u)+width*.22*v*v,.273*u);
  q.yz=spun(-.264-.978*beat*speed)*q.yz;
  q.xz=spun(-sweep)*q.xz;
  q.z*=side;
  q+=vec3(.034,.039,.037*side)*vec3(1.,seat.y,seat.y);
  onPrey(q);
  if(uMidge.w<.001)return vec3(0.);
  return uMidge.xyz+q;
}
`
const film=frame+controls+`
vec4 paint(Hit h){
  float u=h.uv.x,v=h.uv.y;
  float edge=ink(v-.5,.49);
  float r=ink(v-.23-.41*u,.018)+ink(v-.6-.241*u,.022);
  r+=ink(u-.52-.193*v,.019)*smoothstep(.41,.54,v);
  float vein=clamp(r+1.-edge,0.,1.);
  float a=fresnel(h.normal,h.view,2.);
  vec3 c=mix(vec3(.364,.638,.896),vec3(1.,.814,.639),.5+.452*sin(12.*a+v*2.93));
  c+=vec3(.75)*gloss(h.normal,h.view,34.);
  return vec4(c,mix(.37+.39*a,.93,vein)*uMidge.w);
}
`
export function prey(s,slender=false){
  const {group,detail,uniforms}=s
  bodies(group,{name:'Prey · six feet and two halteres',geometry:fly(detail,slender),
    detail,uniforms,pose,paint,side:DoubleSide})
  const copies=copiesOf(2,i=>[[i?1:-1,slender?.61:1,0,0],[0,0,0,0]])
  surface(group,{name:'Prey · leading edge',copies,detail,uniforms,shape:wing,paint:film,
    columns:detail.pick(22,12,7),rows:detail.pick(12,7,4),transparent:true})
}
