import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame} from '../../armature.js'
import {eyes} from '../../cuticle.js'
import {model} from '../../model.js'
import {armor} from './metal.js'

function thorax(d){
  const m=model(d)
  m.hull(0,[[-.836,-.092,.047,.034,.031],[-.801,-.076,.164,.073,.079],
    [-.749,-.053,.258,.108,.146],[-.691,-.026,.343,.166,.196],
    [-.359,-.029,.457,.246,.243],[.07,-.04,.426,.219,.203],
    [.294,-.017,.407,.222,.187],[.537,.009,.306,.189,.107]])
  // Anterior shield wraps around the neck. Its rear edge overhangs
  // both cases, leaving a narrow wedge of shadow at the articulation.
  m.hull(1,[[.031,.057,.408,.263,.093],[.097,.082,.478,.303,.151],
    [.278,.078,.469,.293,.165],[.431,.048,.399,.238,.139],[.533,.019,.296,.136,.096]])
  m.hull(2,[[.426,-.042,.206,.146,.069],[.536,-.028,.324,.184,.127],
    [.681,-.068,.357,.162,.083],[.813,-.092,.271,.103,.071],[.894,-.105,.161,.071,.042]])
  for(const s of [-1,1]){
    m.oval(3,[.592,.032,.312*s],[.083,.076,.044],-.088,-s*.241,d.pick(19,13,9))
    m.oval(2,[.606,.016,.341*s],[.079,.018,.036],-.261,-.194*s)
    for(let i=0;i<3;i++){
      const z=.067+.115*i
      m.line(4,[[.795-.044*i,-.107,z*s],[.911-.047*i,-.104,(z+.036)*s],
        [.989-.067*i,-.071,(z+.023)*s]],q=>.076-.07*q,12)
      m.oval(5,[.263-.315*i,-.136,(.24+.043*Math.sin(i))*s],[.139,.093,.132],.3)
      m.oval(7,[.808+.036*i,.055+.026*i,.466*s],[.081,.027,.063],-.23+i*.306,-.31*s)
    }
    m.line(6,[[.641,-.026,s*.238],[.674,-.067,s*.431],[.781,.048,s*.472]],
      q=>.027+.008*Math.cos(q*23.))
    m.line(1,[[.04,.035,s*.411],[.141,.112,s*.472],[.314,.111,s*.462],[.514,.067,s*.31]],
      q=>.022+.004*q)
    for(let i=0;i<4;i++){
      const x=-.697+.146*i
      m.line(5,[[x,-.089,.321*s],[x-.027,-.179,.261*s],[x-.021,-.233,0]],
        q=>.041+.029*q)
    }
  }
  return m.finish()
}

const pose=frame+bodyFrame+`
void pose(inout vec3 p,inout vec3 n){
  float side=sign(p.z);
  if(part==6.||part==7.){
    float angle=side*(.04+.274*uJoints.y+.068*sin(11.*uT+side*2.7));
    vec2 root=vec2(.641,.238*side);
    p.xz=root+spun(angle)*(p.xz-root);
    n.xz=spun(angle)*n.xz;
  }
  if((part>=2.&&part<=4.)||part>=6.){
    p.x-=.483;
    p.xy=spun(uJoints.x)*p.xy;n.xy=spun(uJoints.x)*n.xy;
    p.x+=.483;
  }
  carry(p,n);
}
`
const shape=frame+bodyFrame+`
uniform float uCrest;
vec3 surface(vec2 q){
  float s=q.x,v=q.y;
  float angle=1.782*v;
  float width=(.427+.066*sin(4.14*s))*(1.-.658*pow(s,6.));
  float arch=(.323+.099*sin(4.44*s))*(1.-.517*pow(s,7.));
  float stria=sin(9.*3.14159265*v+.423*sin(s*3.86));
  float ridge=uCrest*(.013*stria*stria-.021*exp(-48.*v));
  float x=.076-.891*s-.023*sin(2.95*v)+.119*s*s*v*v;
  vec3 p=vec3(x,.016-.088*s*s+(arch+ridge)*cos(angle),.004+(width+ridge)*sin(angle));
  p.z*=seat.x;
  return world(p);
}
`
const shell=eyes+armor+`
vec4 paint(Hit h){
  float k=floor(h.part+.5);
  if(k==3.)return vec4(glass(h),1.);
  vec3 p=h.rest;
  float lip=ink(p.x-.083,.012)+ink(abs(p.z)-.447,.014);
  vec3 c=metal(h,.09*lip,.85,false);
  if(k==1.){
    float collar=p.x-.104-.216*p.z*p.z;
    float rim=p.x-.489+.747*p.z*p.z;
    float seam=ink(collar,.009)+ink(rim,.008);
    c*=1.-.519*seam-.162*ink(p.z,.009);
    c+=vec3(.269,.119,.021)*ink(collar-.012,.007);
  }
  if(k==2.||k==4.)c*=.727+.253*ink(abs(p.z)-.217,.028);
  if(k==4.)c+=vec3(.417,.189,.061)*smoothstep(.751,.96,p.x);
  if(k==0.||k>=5.)c*=.417+.284*smoothstep(-.21,.067,p.y);
  if(k==0.){
    float fold=fract((p.x-.278*p.y-.349*p.z*p.z)*7.19);
    c*=1.-.531*ink(fold-.5,.094);
    c+=vec3(.039,.012,.003)*ink(fold-.318,.151);
  }
  if(k>=6.)c+=vec3(.31,.142,.054)*.46;
  c*=.561+.439*smoothstep(-.157,.081,p.y);
  return vec4(c,1.);
}
`
const casing=eyes+armor+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float stria=sin(9.*3.14159265*v+.423*sin(s*3.86));
  float lip=ink(v-.964,.018)+ink(1.-s,.024)+.479*ink(v-.013,.012);
  float flute=ink(stria,.162)+.573*ink(v,.037);
  float pit=ink(fract(27.*s+.068*sin(32.*v))-.5,.103)*ink(stria,.384);
  vec3 c=metal(h,lip*.12,.961,true);
  c*=1.-min(.878,.546*flute+.397*pit);
  c*=.617+.383*smoothstep(.011,.086,s)*outAt(.94,1.,v);
  return vec4(c,1.);
}
`

export function body({group,detail,uniforms}){
  bodies(group,{name:'Scarab · six teeth, divided eyes, lamellate clubs',geometry:thorax(detail),
    pose,paint:shell,detail,uniforms,side:DoubleSide})
  surface(group,{name:'Scarab · paired striated elytra',detail,uniforms,shape,paint:casing,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]]),columns:detail.pick(51,33,19),rows:detail.pick(72,36,18)})
}
