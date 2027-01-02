import {DoubleSide} from 'three'
import {bodies,surface,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {light} from '../../materials/satin.js'

// Three sepals, the two broad petals, and the cupped lip sit in different
// whorls. The pollen cap and buds are closed volumes on the same raceme.
const flower=[
  [0,0,.936,.322],[0,-2.36,.898,.289],[0,2.38,.925,.304],
  [1,-1.288,.957,.404],[1,1.304,.998,.397],[2,Math.PI,.421,.261]
]
const centre=[-2.609,2.581,-1.321]

function raceme(d,layout){
  const m=model(d)
  const vine=(k,points,r,n)=>m.line(k,points,r,n,d.pick(19,12,7))
  const stalk=[[-3.762,.012,.346],[-3.643,.52,.109],[-3.39,1.102,.059],
    [-3.266,1.597,0],[-3.177,1.99,-.776],[-3.013,2.21,-1.451],
    [-2.841,2.491,-1.734],[-2.81,2.529,-1.469],centre]
  vine(0,stalk,t=>.082-.048*t,d.pick(71,46,22))
  vine(.2,[[-3.306,1.541,.012],[-3.119,1.611,0],[-2.656,1.642,0],[-2.271,1.603,0]],
    t=>.064-.059*t,d.pick(29,15,7))
  m.oval(.3,[-3.261,1.551,0],[.103,.139,.11],-.36)
  const buds=2+layout
  for(let i=0;i<buds;i++){
    const a=1.12+i*2.39,b=.35+.33*i/buds,c=Math.cos(a),s=Math.sin(a)
    const x=-3.19-.241*b-.286*b*c,y=1.957+.273*i+.046*s,z=-.96-.42*b-.564*b*s
    vine(.1,[[-3.198,1.987,-.782],[x+.017-.121*c,y-.121,z-.096],[x,y,z]],v=>.036-.018*v,d.pick(19,11,6))
    m.oval(1,[x,y,z],[.095,.12,.084],.393,0,d.pick(23,16,8))
    m.oval(1.1,[x-.051,y+.109,z],[.108,.17,.122],.459,0,d.pick(24,16,9))
    vine(1.2,[[x+.068,y,z+.046],[x+.046,y+.143,z+.048],[x-.12,y+.249,z+.009]],t=>.014-.011*t,9)
  }
  m.oval(2,centre,[.148,.134,.145])
  vine(2.1,[centre,[-2.525,2.651,-1.164],[-2.418,2.651,-1.041]],t=>.082-.024*t,15)
  m.oval(2.2,[-2.416,2.658,-1.041],[.064,.066,.059],-.461)
  for(const z of [-1,1]){
    vine(2.3,[[-2.403,2.636,-1.072],[-2.394+.059*z,2.589,-1.042-.026*z],
      [-2.369+.047*z,2.578,-1.028-.026*z]],t=>.023-.009*t,7)
  }
  return m.finish()
}

const bend=frame+`
uniform float uBow;
uniform vec4 uJoints;
vec3 tether(vec3 p){
  float f=smoothstep(1.591,2.46,p.y-.519*p.z);
  float sway=sin(2.39*uJoints.z+.74)+uBow;
  p.y+=f*(.041*sway+.157*uJoints.x);
  p.z+=f*(.423+.062*sin(3.21*uJoints.z)+.29*uJoints.y);
  p.x+=f*(-.326+.038*sway+uBow);
  p.x*=uDirection;
  return p;
}
`
const stem=bend+`
void pose(inout vec3 p,inout vec3 n){
  p=tether(p);
  n.x*=uDirection;
}
`
const shape=bend+`
uniform vec3 uOrchid;
vec3 surface(vec2 uv){
  float k=seat.x,u=uv.x,v=uv.y*2.-1.,a=abs(v);
  float edge=smoothstep(.609,1.,a),lip=step(1.83,k);
  float width=pow(max(0.,sin(3.141593*pow(u,1.19))),mix(.6,.319,lip));
  float ruffle=.046*sin(28.*u+v*1.72+uPattern);
  width*=1.+.21*u+ruffle-.48*lip*bell(6.51*(u-.516));
  float lateral=v*seat.w*width;
  float flap=sin(3.573*uJoints.z+seat.y+u*1.1);
  float height=u*seat.z+.014*edge*sin(11.*v+seat.y);
  vec2 q=spun(seat.y+uBow+.08*uLayout-.107)*vec2(lateral,height);
  float bulge=.253*u-.271*u*u*u+.48*lateral*lateral+.31*ruffle*edge+.031*flap*u*u;
  float z=.092*k+bulge+.043*sin(6.19*u+.37*v)+.031*a*u;
  z+=lip*(.37*u-.091+edge*.092*sin(4.4*u));
  z+=.018*sin(v*15.+u*12.)*edge;
  vec3 p=vec3(q,z);
  p.yz=spun(-.16)*p.yz;
  p.xz=spun(-.541)*p.xz;
  return tether(uOrchid+p);
}
`
const stemColor=light+`
vec4 paint(Hit h){
  curtain(h);
  if(h.pos.y<.71*lattice(h.rest*6.919))discard;
  float k=h.part;
  float noise=lattice(18.*h.rest+uPattern);
  vec3 c=mix(vec3(.032,.086,.036),vec3(.236,.363,.067),noise);
  if(k>.934)c=mix(vec3(.236,.365,.071),vec3(.751,.116,.221),noise+.26*step(1.02,k));
  if(k>1.91)c=mix(vec3(.619,.029,.103),vec3(.983,.501,.074),smoothstep(2.,2.19,k));
  if(k>2.171&&k<2.22)c=vec3(.998,.884,.598);
  return vec4(silk(h,c,.192,.208)*.838*smoothstep(.03,1.1,h.pos.y),1.);
}
`
const petal=light+`
vec4 paint(Hit h){
  curtain(h);
  float k=h.seat.x,u=h.uv.x,v=h.uv.y*2.-1.,a=abs(v);
  float vein=v*(1.-.264*u)+sign(v)*.23*u*u+.037*sin(u*7.7+v+uPattern);
  float filaments=ink(fract(vein*8.)-.5,.043);
  float edge=smoothstep(.61,1.,a)+.41*smoothstep(.91,1.,u);
  vec3 tex=vec3(3.7*u,5.9*v,h.seat.y+uPattern);
  float wet=lattice(tex);
  float flecks=smoothstep(.634,.78,lattice(tex*3.937));
  float dust=lattice(tex*11.41);
  vec3 cream=vec3(.987,.749,.628),red=mix(uBody,vec3(.711,.012,.097),.687);
  vec3 c=mix(red,cream,smoothstep(.09,.92,u+.34*wet-.31*edge));
  c=mix(c,red,.39*filaments+.382*smoothstep(.82,1.,a));
  c=mix(c,uDeep,.71*flecks*(1.-smoothstep(.41,.761,u)));
  if(k>1.89){
    float gold=smoothstep(.71,.99,1.-a+.36*u);
    c=mix(uDeep,vec3(.983,.537,.062),gold);
    c=mix(c,cream,.86*edge);
    c=mix(c,vec3(.356,.007,.026),.87*flecks);
  }
  c*=.561+.21*wet+.184*dust;
  c*=.692+.361*smoothstep(.031,.297,u);
  return vec4(.864*silk(h,c,.114,.281),1.);
}
`

export function orchid(s){
  const {group,detail,own,uniforms}=s
  uniforms.uOrchid={value:centre}
  bodies(group,{name:'Orchid · buds on the stalk',geometry:raceme(detail,own.layout),
    detail,uniforms,pose:stem,paint:stemColor,side:DoubleSide})
  const copies=copiesOf(flower.length,i=>[flower[i],[0,0,0,0]])
  surface(group,{name:'Orchid · sepals, petals and lip',columns:detail.pick(51,29,14),
    rows:detail.pick(35,21,10),copies,detail,uniforms,shape,paint:petal})
}
