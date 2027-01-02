import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {feet,jointColor} from '../feet.js'
import {bodyFrame,bonePlacement} from '../../armature.js'
import {eyes} from '../../cuticle.js'
import {anatomy} from './anatomy.js'
import {attachment} from './blade.js'

const pose=frame+bodyFrame+attachment+`
void pose(inout vec3 p,inout vec3 n){
  float side=sign(p.z);
  if(part==2.){
    p.x+=.709;
    p.xy=spun(uJoints.z)*p.xy;n.xy=spun(uJoints.z)*n.xy;
    p.x-=.709;
  }
  if(part==14.){
    vec2 root=vec2(.849,.157);
    p.xz=root+spun(uJoints.y)*(p.xz-root);
    n.xz=spun(uJoints.y)*n.xz;
  }
  if(part==11.){
    vec3 elbow=vec3(1.139,.346,.539*side);
    float trim=smoothstep(-.186,.248,-uJoints.x);
    float reach=smoothstep(.03,1.08,length(p-elbow));
    float swing=.217*sin(12.41*uT+uPattern+side*2.7-1.6*reach)+.142*uJoints.w+.467*trim;
    swing-=reach*.481*uSail.w;
    float angle=side*(.381*sin(9.71*uT+side)+.479*uJoints.w);
    p-=elbow;
    p.xy=spun(swing)*p.xy;n.xy=spun(swing)*n.xy;
    p.xz=spun(angle)*p.xz;n.xz=spun(angle)*n.xz;
    p+=elbow;
  }
  if(part==10.||part==11.){
    vec3 socket=vec3(.826,.146,.152*side);
    float turnIn=side*(uJoints.w+.166*sin(6.39*uT+side*2.+uPattern));
    p.xz=socket.xz+spun(turnIn)*(p.xz-socket.xz);
    n.xz=spun(turnIn)*n.xz;
  }
  if(part>=5.){
    p.x-=.316;
    // Minims have a more slender head than a cutting worker.
    if(seat.x>.5){
      vec3 scale=vec3(.881,.829,.746);
      p*=scale;n=normalize(n/scale);
    }
    p.xy=spun(uJoints.x)*p.xy;n.xy=spun(uJoints.x)*n.xy;
    p.x+=.316;
  }
  if(part==3.&&seat.x>.5)p.y=.128+(p.y-.128)*.691;
  carry(p,n);
  if(seat.x>.5)carried(p,n);
}
`
const paint=eyes+`
vec4 paint(Hit h){
  float k=floor(h.part+.5);
  if(k==7.)return vec4(glass(h),1.);
  vec3 p=h.rest;
  float grain=lattice(151.*p+uPattern);
  float flute=sin(92.*p.z+2.56*grain+23.*p.x*p.x);
  float seam=sin(47.*p.x+8.5*p.y);
  vec3 base=mix(umber(),uBody,.366+.205*grain+.139*seam);
  if(k==2.){
    float plate=fract(6.44*p.x+1.81*p.y*p.y+1.27*p.z*p.z);
    float lip=ink(plate-.365,.053);
    base=mix(umber(),uBody,.088+.047*grain+.164*lip+.179*smoothstep(-1.39,-.72,p.x));
    base*=.524+.481*smoothstep(.15,.359,plate);
  }
  if(k==5.||k==8.){
    float furrow=sin(91.*abs(p.z)+9.1*p.x+7.61*p.x*p.x);
    float ridge=ink(furrow,.216)*smoothstep(.641,.889,p.x);
    base=uBody*(.541+.286*grain+.103*flute-.161*ridge);
    base*=1.-.254*ink(p.x-.741-.328*p.z*p.z,.011);
    base+=vec3(.103,.024,.004)*smoothstep(.07,.17,abs(p.z));
    base*=.426+.589*smoothstep(-.046,.18,p.y);
    base*=1.-.581*ink(p.z,.022);
    base*=1.-.57*ink(length(vec2(p.x-.757,p.y-.043))-.087,.014);
  }
  if(k==6.)base=mix(uBody,uGlow,.291);
  if(k==3.||k==8.)base*=.613;
  if(k==11.)base*=.411+.496*ink(sin(p.x*54.+19.*p.y),.65);
  if(k==12.||k==14.)base=mix(uBody,umber(),smoothstep(.809,1.052,p.x));
  if(h.seat.x>.5)base*=vec3(.592,.461,.379);
  vec3 c=lacquer(h,base,118.);
  float sheen=(.491+.387*grain)*sky(h.normal,h.view);
  c+=mix(vec3(.378,.497,.718),vec3(.716,.456,.307),step(3.,k))*sheen;
  c*=.484+.567*smoothstep(-.183,.09,p.y);
  c+=vec3(.291,.163,.073)*fresnel(h.normal,h.view,2.1)*smoothstep(-.02,.16,p.y);
  return vec4(c,1.);
}
`
const legPose=frame+bodyFrame+bonePlacement+attachment+`
void pose(inout vec3 p,inout vec3 n){
  placeLimb(p,n);
  if(seat.w>.5)carried(p,n);
}
`
const amber=jointColor+`
vec4 paint(Hit h){
  float joint=ink(h.rest.y-.918,.093)+ink(h.rest.y-.094,.079);
  vec3 c=mix(uBody*.836,uGlow,.111+.143*h.rest.y);
  c*=1.-.667*joint;
  c*=1.-.627*step(1.86,h.part)-.251*h.seat.w;
  return vec4(dyedLeg(h,c),1.);
}
`

export function ant({group,detail,uniforms},rider){
  const name=rider?'Minim':'Leafcutter'
  bodies(group,{name:name+' · fluted head, curved spines, serrated teeth',geometry:anatomy(detail),
    copies:copiesOf(1,()=>[[+rider,0,0,0],[0,0,0,0]]),uniforms,detail,pose,paint,side:DoubleSide})
  bodies(group,{name:name+' · six hinged legs',geometry:feet(detail,.882),detail,uniforms,side:DoubleSide,
    copies:copiesOf(6,i=>[[i,i%2?1:-1,.566-.035*(i>>1),+rider],[0,0,0,0]]),pose:legPose,paint:amber})
}
