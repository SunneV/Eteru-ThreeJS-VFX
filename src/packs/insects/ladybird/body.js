import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {bodyFrame,jointed,limbs} from '../armature.js'
import {eyes,light} from '../cuticle.js'

function form(detail){
  const m=model(detail)
  for(let i=0;i<7;i++){
    const u=i/6,r=Math.sqrt(1-1.03*(u-.195)**2)
    m.oval(0,[-.031-u*.82,-.002+.025*u,0],[.262-.102*u,.242*r,.675*r],0,0,detail.pick(27,16,9))
  }
  m.oval(1,[.19,.084,0],[.382,.247,.49],-.31)
  m.hull(2,[[.281,.178,.485,.233,.267],[.402,.183,.627,.259,.279],
    [.505,.184,.692,.289,.27],[.616,.163,.666,.277,.27],
    [.785,.085,.522,.235,.216],[.848,.048,.347,.183,.154]])
  m.oval(3,[.846,.025,0],[.222,.205,.384],-.365,0,detail.pick(33,22,12))
  for(const s of [-1,1]){
    m.oval(4,[.924,.056,s*.305],[.119,.143,.089],-.22,-s*.411,detail.pick(26,16,9))
    const path=[[.979,.062,.197],[1.067,.169,.261],[1.14,.201,.321],[1.26,.23,.481],[1.378,.23,.526]]
    m.line(5,path.map(([x,y,z])=>[x,y,z*s]),q=>.021+.006*Math.cos(55*q),detail.pick(29,13,7))
    for(let i=0;i<3;i++)m.oval(5,[1.298+i*.058,.229,s*(.495+.019*i)],[.05,.037+i*.004,.038],-.014,-s*.31,detail.pick(12,9,5))
    m.line(6,[[.991,-.052,.168*s],[1.094,-.093,s*.135],[1.134,-.149,.025*s]],q=>.064-.043*q)
    m.line(7,[[.976,-.113,.22*s],[1.07,-.15,.244*s],[1.153,-.18,.194*s]],q=>.025+.015*q)
    m.oval(8,[.27,.268,.369*s],[.166,.081,.082],0,-s*.2)
  }
  return m.finish()
}

const pose=frame+bodyFrame+`
uniform float uWidth;
void pose(inout vec3 p,inout vec3 n){
  p.z*=uWidth;n.z/=uWidth;
  if(part>2.5&&part<7.5){
    float side=sign(p.z);
    if(part==5.){
      p.x-=.976;
      float v=.23*sin(4.7*uT+uPattern+side)+.57*uJoints.x;
      p.xz=spun(side*v)*p.xz;n.xz=spun(side*v)*n.xz;
      p.y+=smoothstep(.0,.4,p.x)*.049*sin(uT*12.+uPattern+side);
      p.x+=.976;
    }
    if(part==6.)p.z+=side*.025*sin(14.*uT+uPattern);
    p.x-=.754;
    p.xy=spun(uJoints.y)*p.xy;n.xy=spun(uJoints.y)*n.xy;
    p.x+=.754;
  }
  carry(p,n);
}
`
const coat=eyes+`
uniform float uWidth;
vec4 paint(Hit h){
  float partId=floor(h.part+.5);
  if(partId==4.)return vec4(glass(h),1.);
  vec3 p=h.rest;
  float grain=lattice(p*102.+uPattern);
  vec3 inkBlue=vec3(.008,.009,.019)+vec3(.021,.034,.054)*grain;
  vec3 dye=inkBlue;
  if(partId==2.||partId==3.){
    float shield=length((vec2(p.x,abs(p.z))-vec2(.705,.524))*vec2(4.93,5.08));
    float cheek=length((vec2(p.x,abs(p.z))-vec2(.946,.147))*vec2(13.7,14.4));
    float ivory=1.-smoothstep(.95,1.05,(partId==2.?shield:cheek)+.066*grain);
    dye=mix(dye,vec3(.754,.686,.527),ivory*smoothstep(-.02,.108,p.y));
  }
  vec3 c=lacquer(h,dye,69.)+vec3(.49,.74,.98)*gloss(h.normal,h.view,190.);
  if(partId==0.){
    float side=smoothstep(.22,.62,abs(p.z));
    float seams=pow(.5+.5*cos(p.x*45.9+1.23+1.8*p.z*p.z),3.);
    float ridge=pow(.5+.5*cos(p.x*45.9+.616+1.8*p.z*p.z),6.);
    float channel=ink(abs(p.y+.091+.036*sin(p.x*5.)),.015);
    c=c*(.86-.43*seams)+side*vec3(.212,.104,.029)*ridge;
    c+=side*vec3(.136,.071,.021)*channel*(.61+.28*grain);
    c+=vec3(.018,.012,.033)*smoothstep(.0,.13,p.y);
  }
  return vec4(c,1.);
}
`
const jointPaint=light+`
vec4 paint(Hit h){
  vec3 hue=mix(vec3(.017,.011,.019),vec3(.117,.044,.014),smoothstep(.5,.91,h.rest.y));
  float band=ink(abs(h.rest.y-.86),.064);
  vec3 c=lacquer(h,hue,51.)+vec3(.173,.063,.021)*band;
  c+=vec3(.187,.147,.089)*fresnel(h.normal,h.view,2.1);
  return vec4(c,1.);
}
`
export function body({group,detail,uniforms}){
  bodies(group,{name:'Ladybird · articulated abdomen, ivory cheeks and clubbed antennae',
    geometry:form(detail),pose,paint:coat,detail,uniforms,side:DoubleSide})
  bodies(group,{name:'Ladybird · alternating tripods',geometry:limbs(detail),detail,uniforms,
    side:DoubleSide,copies:copiesOf(6,i=>[[i,i%2?1:-1,.793,0],[0,0,0,0]]),
    pose:frame+jointed,paint:jointPaint})
}
