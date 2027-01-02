import {DoubleSide} from 'three'
import {bodies} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {mounts} from '../hymenoptera/planform.js'
import {bodyFrame} from '../armature.js'

// The abdomen has six overlapping tergites. Preserve its arched dorsal
// contour across the lap joints, including the much narrower last ring.
export const rings=[
  [-1.61,-.116,.016,.02,.02],[-1.535,-.063,.132,.136,.112],
  [-1.382,-.012,.233,.226,.208],[-1.196,.024,.313,.302,.281],
  [-.981,.041,.354,.353,.331],[-.756,.035,.329,.33,.31],
  [-.553,.006,.265,.27,.249],[-.389,-.036,.139,.166,.146],[-.274,-.045,.089,.092,.091]
]

export function abdomen({hull},own,profile=rings){
  const points=profile.map(([x,y,a,b,c])=>[x,y,a*own.waist,b*own.waist,c*own.waist])
  const interpolate=(a,b,q,r)=>a.map((v,k)=>(k<2?1:r)*(v+(b[k]-v)*q))
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    hull(10+i,[interpolate(a,b,-.035,.965),interpolate(a,b,.055,1.012),
      interpolate(a,b,.39,1.035),interpolate(a,b,.84,1.018),interpolate(a,b,1,.946)])
  }
}

export function face({oval,hull,line},detail){
  hull(2,[[.294,.014,.134,.18,.183],[.41,.016,.266,.274,.25],[.578,-.015,.337,.329,.304],
    [.704,-.041,.322,.292,.302],[.809,-.085,.211,.218,.193],[.867,-.134,.091,.119,.114]])
  for(const s of [-1,1]){
    oval(3,[.672,.006,s*.255],[.193,.282,.122],-.31,-s*.44,detail.pick(32,19,11))
    oval(4,[.599,.287,s*.075],[.052,.046,.048])
    oval(5,[.736,-.289,s*.098],[.149,.074,.073],-.42,-s*.29)
    // A long scape, a short pedicel at the elbow and a ten-segment
    // flagellum. Only resolve individual joints in the two closest LODs.
    const tip=[[1.047,.315,.171],[1.124,.334,.222],[1.293,.251,.31],[1.357,.148,.349]]
    oval(6,[.787,.091,.106*s],[.044,.048,.045],0,0,detail.pick(9,7,5))
    line(6,[[.777,.089,.103*s],[.893,.174,.128*s],[1.047,.315,.171*s]],q=>.024+.005*q,detail.pick(9,6,4))
    const joint=detail.pick(.161,.117,0)
    line(6,tip.map(([x,y,z])=>[x,y,z*s]),q=>(.035-.011*q*q)*(1-joint*Math.cos(20*Math.PI*q)),
      detail.pick(40,20,7),detail.pick(7,6,4))
    oval(6,[1.357,.148,.349*s],[.024,.029,.024],0,0,detail.pick(9,7,5))
    oval(6,[1.047,.315,.171*s],[.041,.039,.037],0,0,detail.pick(10,8,6))
    line(7,[[.747,-.274,.053*s],[.813,-.36,.036*s],[.757,-.471,.012*s]],q=>.039-.024*q)
  }
  oval(4,[.693,.25,0],[.045,.041,.042])
  line(7,[[.731,-.262,0],[.81,-.345,0],[.814,-.459,0],[.791,-.612,0]],q=>.032-.019*q)
}

export function thorax(m,detail){
  m.oval(0,[0,0,0],[.455,.4,.387],.1,0,detail.pick(32,21,13))
  m.oval(0,[-.186,.104,0],[.274,.305,.338])
  for(const s of [-1,1]){
    m.oval(1,[.041,.22,.262*s],[.133,.096,.083],-.24)
    m.oval(1,[-.092,.142,.317*s],[.123,.081,.068],.19)
    m.oval(1,[.168,-.139,.25*s],[.15,.161,.075],.35)
  }
}

export const jointPose=bodyFrame+`
uniform float uSteer,uLook;
void bow(inout vec3 p,inout vec3 n,vec2 hinge,float angle){
  mat2 r=spun(angle); p.xy=hinge+r*(p.xy-hinge); n.xy=r*n.xy;
}
void articulate(inout vec3 p,inout vec3 n,float tag){
  if(tag>10.){
    bow(p,n,vec2(-.32,-.048),uJoints.x);
    mat2 tail=spun(-uSteer);
    p.xz=vec2(-.32,0.)+tail*(p.xz+vec2(.32,0.));
    n.xz=tail*n.xz;
  }
  else if(tag>1.5){
    if(tag==6.){
      float a=smoothstep(.78,1.36,p.x);
      float side=sign(p.z),flex=smoothstep(1.039,1.357,p.x);
      float bend=a*(.244*uJoints.z+.064*sin(11.*uT+side*1.8-3.*a));
      float lag=flex*(.146*uJoints.z+.079*sin(11.*uT+side*1.8-3.63));
      bow(p,n,vec2(.777,.089),bend);
      bow(p,n,vec2(1.047,.315),lag);
      p.z+=a*side*(.045*sin(7.*uT+2.*a)+.071*uJoints.w);
    }
    if(tag==7.)bow(p,n,vec2(.73,-.26),-1.54*(1.-uJoints.w));
    bow(p,n,vec2(.354,.013),uJoints.y);
    mat2 glance=spun(uLook);
    p.xz=vec2(.354,0.)+glance*(p.xz-vec2(.354,0.));
    n.xz=glance*n.xz;
  }
  carry(p,n);
}
`

export function body(s,paint){
  const m=model(s.detail)
  thorax(m,s.detail)
  mounts(m,s.own,s.detail)
  face(m,s.detail)
  abdomen(m,s.own)
  return bodies(s.group,{name:'Worker · tergites, eyes, ocelli and antennae',detail:s.detail,
    uniforms:s.uniforms,geometry:m.finish(),side:DoubleSide,paint,
    pose:frame+jointPose+'void pose(inout vec3 p,inout vec3 n){articulate(p,n,part);}'})
}
