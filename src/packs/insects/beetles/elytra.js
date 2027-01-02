import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {seatArc,baseX} from './shoulder.js'
import {enamel} from './enamel.js'

const vault=`
uniform vec4 uShell;
uniform float uLength,uWidth;
vec3 cover(vec2 q){
  float u=q.x,v=1.-abs(q.y*2.-1.);
  float angle=v*1.623;
  float thick=.049*smoothstep(.494,.51,q.y)*(1.-smoothstep(.98,1.,q.y));
  float lip=smoothstep(.879,1.,v);
  float flute=sin(59.3*v+2.251*sin(3.14*u));
  float taper=sqrt(max(.0,1.-pow(u,3.8)));
  float section=(.886+.142*sin(3.56*u))*taper;
  float r=section*(1.-thick+.0036*flute*smoothstep(.0,.068,u));
  float x=${baseX}+(${seatArc}-v)*.154*(1.-u)+.043*lip*pow(1.-u,5.);
  x-=u*(uShell.x*uLength-.088);
  float y=.051-.069*u+uShell.z*r*cos(angle);
  float z=.004+uShell.y*r*sin(angle);
  if(uBreed<.5){
    // A real cutout under the shoulder for the wing root, with the
    // midline welded shut for the entire duration of the flight.
    float notch=bell((u-.157)*7.23)*smoothstep(.62,1.,v);
    y+=.165*notch;
    z-=.028*notch;
  }
  if(uBreed>2.5)y-=.044*u;
  float tip=1.-smoothstep(.0,.069,u);
  y+=.021*lip*tip;
  return vec3(x,y,z);
}
`
const shape=frame+bodyFrame+'uniform float uBreed;\n'+vault+`
uniform mat3 uSutures[2];
uniform vec3 uSocket;
uniform float uSlot;
vec3 surface(vec2 q){
  float side=seat.x;
  vec3 p=cover(q);
  p.z*=uWidth;
  if(uBreed<.5){
    vec2 seam=cover(vec2(q.x,0.)).yz;
    seam.y*=uWidth;
    p.yz=seam+spun(-uSlot)*(p.yz-seam);
  }else{
    p=uSocket+uSutures[side<0.?0:1]*(p-uSocket);
  }
  p.z*=side;
  return world(p);
}
`
const paint=enamel+vault+`
float dash(vec2 st,vec2 origin,float span,float noise){
  vec2 p=st-origin;
  p.x+=.43*p.y+.016*noise;
  return 1.-smoothstep(.009,.022,length(vec2(p.x,max(0.,abs(p.y)-span))));
}
vec4 paint(Hit h){
  float u=h.uv.x,v=1.-abs(h.uv.y*2.-1.);
  vec3 p=cover(h.uv);
  float d=lattice(p*49.+uPattern);
  float fade=1.-smoothstep(.016,.039,length(fwidth(p)));
  vec2 q=vec2(34.*u,18.*v+.96*sin(3.14159*u))+.32*(d-.45);
  q.x+=.43*sin(floor(q.y)*17.28+uPattern);
  float pit=length(fract(q)-.5);
  float scar=fade*(1.-smoothstep(.01,.211,pit));
  float furrow=ink(abs(fract(q.y*.5)-.494),.081);
  float groove=mix(.196,.114,d)*furrow+.662*scar;
  vec3 c=patina(h,p,groove);
  float seam=1.-smoothstep(.0,.038,v);
  float hem=smoothstep(.921,.987,v);
  float inside=smoothstep(.492,.513,h.uv.y);
  float ridge=ink(abs(v-.051),.012)+ink(abs(v-.934),.014);
  if(uBreed<.5){
    vec2 st=vec2(u+.013*sin(uPattern+v*3.1+h.seat.x),v);
    float spots=dash(st,vec2(.293,.752),.072,d)+dash(st,vec2(.594,.526),.114,d);
    spots+=dash(st,vec2(.794,.687),.079,d)+dash(st,vec2(.711,.215),.046,d);
    spots+=dash(st,vec2(.84,.307),.043,d);
    c=mix(c,vec3(.768,.806,.538)*(.424+.57*keyed(h.normal)),clamp(spots*.9,0.,1.));
    c+=vec3(.379,.199,.014)*hem;
  }else if(uBreed>2.5){
    c+=vec3(.347,.174,.031)*(.11*ridge+.63*hem+.43*(1.-smoothstep(.001,.012,u)));
    c+=lowLight(h);
  }else{
    vec3 channel=uBreed<1.5?vec3(.121,.021,.006):vec3(.021,.044,.089);
    c+=channel*(.52*hem+.57*ridge+.45*ink(abs(pit-.192),.054)*fade);
  }
  c*=1.-.53*seam;
  float strut=ink(abs(fract(4.3*v+.241*u+.073*d)-.46),.044);
  float heel=smoothstep(.0,.121,u)*(1.-smoothstep(.76,1.,u));
  float arch=ink(v-.53+.239*cos(3.42*u),.031);
  vec3 lining=uBreed>1.5&&uBreed<2.5?vec3(.021,.027,.039):vec3(.043,.019,.013);
  vec3 ribs=mix(lining*1.41,vec3(.099,.064,.041),.34);
  vec3 under=c*.267+lining*(.619+.812*d)+ribs*heel*(.833*arch+.486*strut);
  under+=vec3(.134,.107,.079)*(.711*ridge+.241*hem+.107*fresnel(h.normal,h.view,2.1));
  c=mix(c,under,inside);
  return vec4(c,1.);
}
`

export function elytra({group,detail,uniforms}){
  surface(group,{name:'Elytra · rolled edges and paired shoulder hinges',detail,uniforms,shape,paint,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]]),
    columns:detail.pick(74,42,24),rows:detail.pick(92,56,30)})
}
