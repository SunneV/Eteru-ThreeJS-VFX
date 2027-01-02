import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {bodyFrame,jointed} from '../../armature.js'
import {eyes} from '../../cuticle.js'
import {feet,jointColor} from '../feet.js'

function form(d){
  const m=model(d)
  m.hull(0,[[-.503,-.017,.189,.107,.099],[-.278,.003,.258,.139,.138],[.24,.006,.239,.133,.128],
    [.36,.011,.197,.09,.102],[.499,.016,.138,.101,.078]])
  // Flattened pronotum and broad head with a short, exposed neck.
  m.hull(1,[[.238,.066,.213,.082,.062],[.303,.092,.259,.095,.123],
    [.531,.084,.224,.103,.119],[.598,.056,.146,.111,.084]])
  m.hull(2,[[.513,.029,.121,.072,.077],[.645,.037,.234,.136,.112],
    [.786,.051,.247,.131,.126],[.925,.019,.178,.08,.102],[1.021,-.021,.096,.063,.071]])
  for(let i=0;i<9;i++){
    const u=i/8,x=-1.569+.139*i,w=.211+.092*Math.sin(u*2.983),y=-.022+.014*u
    m.hull(3,[[x-.088,y,.942*w,.084,.068],[x-.063,y,w,.118,.104],
      [x+.012,y,w,.133,.115],[x+.094,y,.86*w,.1,.085]])
  }
  for(const s of [-1,1]){
    const path=(n,points,r,k?)=>m.line(n,points.map(([x,y,z])=>[x,y,s*z]),r,k)
    m.oval(4,[.763,.071,s*.217],[.094,.088,.068],-.17,-.41*s,d.pick(29,17,9))
    path(5,[[.807,.051,.167],[.966,.126,.216],[1.227,.153,.351],
      [1.587,.241,.529],[1.973,.148,.684]],q=>.028-.018*q+.004*Math.cos(q*92.),d.pick(95,49,22))
    m.oval(5,[.881,.092,s*.186],[.119,.043,.039],.3,-.148*s)
    path(6,[[.879,-.029,.106],[1.019,-.089,.066],[1.051,-.094,.014]],q=>.058-.046*q)
    path(6,[[.946,-.048,.153],[1.037,-.075,.174],[1.121,-.113,.124]],q=>.022+.007*Math.cos(q*14.))
    m.oval(7,[-1.631,-.018,.133*s],[.111,.083,.086])
    path(8,[[-1.633,-.012,.133],[-1.743,-.011,.168],[-1.971,.012,.231],
      [-2.156,.027,.207],[-2.265,.032,.141],[-2.333,.023,.052]],q=>.082-.069*q+.007*Math.sin(q*15.7),d.pick(39,23,11))
    for(let i=0;i<5;i++){
      const x=-1.782-.08*i,w=.181+.038*Math.sin(i*.68)
      path(8,[[x,.019,w],[x-.037,.012,w-(i===2?.109:.073)]],q=>.031-.029*q,5)
    }
    m.oval(9,[.214,.105,s*.184],[.094,.071,.091])
    for(let i=0;i<3;i++)m.oval(11,[.35-.304*i,-.041,s*.156],[.096,.076,.081])
    path(1,[[.25,.092,.203],[.311,.121,.244],[.519,.093,.216],[.581,.061,.16]],q=>.011+.006*Math.sin(3.14*q))
    path(2,[[.611,.108,.122],[.699,.161,.101],[.812,.134,.139]],q=>.016-.008*q)
    path(6,[[.922,-.054,.043],[1.029,-.112,.048],[1.08,-.088,.011]],q=>.026-.018*q)
    m.oval(9,[-.17,.102,s*.153],[.09,.053,.08])
    for(let i=0;i<8;i++){
      const x=-1.552+.139*i,z=.201+.092*Math.sin(i*.37)
      path(3,[[x,.013,z],[x-.092,.032,z+.044]],q=>.012-.011*q,3)
      m.oval(10,[x-.02,.018,s*(z+.012)],[.032,.021,.014],-.143,0,d.pick(8,7,5))
      for(let j=0;j<3;j++){
        const l=.06+.033*Math.sin(7.71*i+2.439*j)
        path(3,[[x+.018*j,.03,z*.941],[x-l,.044+.017*j,z+.031]],q=>.006-.005*q,3)
      }
    }
  }
  return m.finish()
}

const pose=frame+bodyFrame+`
uniform float uPincer;
void pose(inout vec3 p,inout vec3 n){
  float side=sign(p.z);
  if(part==8.){
    vec3 root=vec3(-1.631,-.018,side*.133);
    p-=root;p.x*=uPincer;
    p.xz=spun(-side*uJoints.y)*p.xz;n.xz=spun(-side*uJoints.y)*n.xz;
    p+=root;
  }
  if(part==3.||part==7.||part==8.||part==10.){
    float along=clamp(-p.x-1.024,0.,.628),k=uJoints.x/.628;
    float angle=along*k;
    vec2 spine=abs(k)<.0006?vec2(-along,0.):vec2(-sin(angle),(1.-cos(angle)))/k;
    p.xy=vec2(-1.024,0.)+spine+spun(-angle)*vec2(p.x+1.024+along,p.y);
    n.xy=spun(-angle)*n.xy;
  }
  if(part==5.){
    vec3 root=vec3(.804,.057,.168*side);
    p-=root;
    float q=smoothstep(.03,1.15,length(p));
    float a=side*(.29*sin(5.028*uT+uPattern+side-2.23*q)+.112+.412*q*uJoints.w);
    float h=.197*cos(6.149*uT+uPattern+side*1.67-2.17*q)-q*.167*uJoints.w;
    p.xz=spun(a)*p.xz;n.xz=spun(a)*n.xz;
    p.xy=spun(h)*p.xy;n.xy=spun(h)*n.xy;p+=root;
  }
  if(part==6.)p.z+=side*.014*cos(21.*uT+uPattern);
  if(part==2.||part>=4.&&part<=6.){
    p.x-=.562;
    p.xz=spun(uJoints.z)*p.xz;n.xz=spun(uJoints.z)*n.xz;
    p.x+=.562;
  }
  carry(p,n);
}
`
const coat=eyes+`
vec4 paint(Hit h){
  vec3 p=h.rest;
  float k=floor(h.part+.5);
  if(k==4.)return vec4(glass(h),1.);
  float grain=lattice(118.*p+uPattern);
  float pore=smoothstep(.689,.922,lattice(79.*p+uPattern));
  vec3 pigment=mix(umber(),uBody,.127+.11*grain);
  if(k==1.||k==2.){
    float edge=smoothstep(.14,.223,abs(p.z));
    pigment=mix(uBody*.421,vec3(.803,.361,.052),edge*.62);
    pigment*=.739+.43*grain-.494*ink(p.z,.013);
    pigment*=1.-.643*ink(p.x-.297,.014)-.423*ink(p.x-.567,.018);
    pigment*=1.-.373*pore;
  }else if(k==3.){
    float x=fract((p.x+1.657)/.139+.104*p.z*p.z);
    float lip=ink(x-.112,.09);
    pigment=mix(umber(),uBody,.046+.114*grain+.641*lip);
    pigment+=vec3(.154,.069,.021)*ink(abs(p.z)-.155,.017)*(1.-x);
    pigment*=.553+.483*smoothstep(.029,.182,x)-.22*pore;
  }else if(k==5.){
    float u=length(p-vec3(.811,.048,.161*sign(p.z)));
    pigment=mix(uBody*.65,uGlow*.5,ink(fract(u*12.)-.5,.118));
  }else if(k>=6.){
    pigment=mix(uBody,uGlow,.218)*(1.-.829*smoothstep(1.71,2.34,-p.x));
    pigment*=.667+.319*grain-.227*pore;
    if(k==10.)pigment=umber()*.52;
    if(k==11.)pigment*=.597;
  }
  vec3 c=lacquer(h,pigment,129.);
  c+=vec3(.57,.726,.913)*sky(h.normal,h.view)*(.373+.23*grain);
  c*=.559+.482*smoothstep(-.097,.066,p.y);
  return vec4(c,1.);
}
`
const tibia=jointColor+`
vec4 paint(Hit h){
  float mark=ink(h.rest.y-.12,.088)+ink(h.rest.y-.904,.08);
  vec3 dye=mix(uGlow*.621,uBody,.28+.473*mark+.176*step(3.,h.part));
  return vec4(dyedLeg(h,dye),1.);
}
`

export function body(s){
  bodies(s.group,{name:'Earwig · nine movable plates and hooked cerci',geometry:form(s.detail),
    side:DoubleSide,pose,paint:coat,detail:s.detail,uniforms:s.uniforms})
  bodies(s.group,{name:'Earwig · hooked feet and tibial combs',geometry:feet(s.detail,.942,'lobed'),
    side:DoubleSide,copies:copiesOf(6,i=>[[i,i%2?1:-1,.602+.019*(i>>1),0],[0,0,0,0]]),
    pose:frame+jointed,paint:tibia,detail:s.detail,uniforms:s.uniforms})
}
