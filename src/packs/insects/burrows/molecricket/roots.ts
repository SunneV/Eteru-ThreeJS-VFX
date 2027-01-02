import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {model} from '../../model.js'
import {light} from '../../cuticle.js'
import {earth} from './earth.js'

function roots(d){
  const m=model(d)
  m.line(0,[[0,1.724,0],[.008,1.426,.036],[-.091,1.173,.01],[.071,.796,-.076],
    [.006,.477,-.139],[-.108,.136,-.134]],q=>.031+.072*Math.sin(2.983*q)+.009*Math.sin(q*16.62),d.pick(31,17,8))
  for(let i=0;i<11;i++){
    const s=i%2?1:-1,y=1.316-.086*i,z=-.128*(1.34-y)
    const x=.081*Math.sin(i*.65-2.973)
    m.line(1,[[x,y,z],[x+.094*s,y-.113,z-.063],[x+.231*s,y-.171,z-.121],
      [x+.339*s,y-.284,z-.058]],q=>.022-.019*q,8,4)
  }
  for(const s of [-1,1]){
    m.line(2,[[.031,1.526,0],[.09*s,1.897,.051*s],[.25*s,2.081,.162*s]],
      q=>.034-.031*q,9)
    m.oval(3,[.221*s,2.046,.151*s],[.263,.043,.118],.699*s,.073*s)
  }
  return m.finish()
}

const pose=earth+`
void pose(inout vec3 p,inout vec3 n){
  float x=seat.x,z=seat.y;
  float central=seat.z;
  float free=outAt(.413,1.399,p.y);
  float lower=outAt(.164,1.413,p.y);
  float bend=uCut.y*central;
  float tangent=1.213*bend*lower;
  float shake=uArch.x*bell((x-.751)*1.769);
  p.y+=lower*(.287*bend+.229*abs(tangent))+.093*central*free;
  p.x+=.511*bend*lower;
  p.z-=.691*free*bend+.289*free*central;
  n.xy=spun(tangent)*n.xy;
  if(part>=2.){
    float angle=.078*sin(uPattern+uT*3.14+seat.x)-shake*1.52;
    p.y-=1.524;p.xy=spun(angle)*p.xy;p.y+=1.524;
    n.xy=spun(angle)*n.xy;
  }
  p*=vec3(seat.w,1.,seat.w);
  p+=vec3(x,grade(x,z)+shake,z);
  p.x*=uDirection;n.x*=uDirection;
}
`
const paint=light+`
vec4 paint(Hit h){
  float k=floor(h.part+.5);
  vec3 p=h.rest;
  float grain=lattice(58.*p+uPattern);
  float line=sin(84.*p.y+4.91*grain);
  vec3 c=mix(vec3(.147,.045,.009),vec3(.62,.343,.094),.347+.527*grain+.057*line);
  if(k>=2.)c=mix(vec3(.031,.109,.013),vec3(.327,.516,.064),grain);
  if(k==3.)c+=vec3(.119,.123,.039)*ink(abs(p.z)-.151,.008);
  c*=.482+.463*keyed(h.normal);
  return vec4(c,1.);
}
`
export function plants({group,detail,uniforms,own}){
  const seats=[[.408,.179,1,1],[-.071,-1.114,.062,.76],[1.432,-1.013,.11,.73],[2.227,-1.18,.042,.847]]
  seats[1][0]+=.056*own.layout
  bodies(group,{name:'Earth · buckling taproot, rootlets and shoots',uniforms,detail,
    geometry:roots(detail),copies:copiesOf(4,i=>[seats[i],[0,0,0,0]]),pose,paint,side:DoubleSide})
}
