import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'

// The grid runs from the suture to the flared lip and back on the inner
// face. Both halves pivot at the shoulders, never at the shell's centre.
const map=`
vec3 vault(vec2 uv){
  float lat=mix(.741,3.126,uv.x);
  float thick=smoothstep(.494,.51,uv.y)-smoothstep(.989,1.,uv.y);
  float phi=1.734*(1.-abs(uv.y*2.-1.));
  float section=sin(lat),r=section*(1.-.053*thick);
  float lip=smoothstep(1.59,1.73,phi);
  float shoulder=pow(1.-uv.x,5.);
  float x=-.245+.988*cos(lat)-shoulder*(.102+.02*smoothstep(0.,1.43,phi));
  float y=.049+.756*r*cos(phi)-.036*uv.x+.047*lip;
  y+=.063*smoothstep(.697,1.,uv.x)-.108*pow(1.-uv.x,8.)*max(0.,cos(phi));
  float z=.002+(r*.828+.072*pow(1.-uv.x,6.))*sin(phi)+.023*lip;
  return vec3(x,y,z);
}
`
const shape=frame+bodyFrame+map+`
uniform float uWidth;
vec3 surface(vec2 q){
  float signZ=seat.x,spread=signZ>0.?uTools.y:uTools.x;
  vec3 axis=vault(vec2(0.,1./3.));
  vec3 p=vault(q)-axis;
  p.z*=uWidth;
  axis.z*=uWidth;
  float vibration=.046*sin(uEffort.x-.46+.18*signZ)*uTools.w;
  float release=1.-pow(max(0.,1.-spread),2.);
  float cock=sin(3.141593*spread);
  p.yz=spun(.116*release+.054*spread+.056*cock)*p.yz;
  p.xz=spun(spread*(-.996+.053*uEffort.z*signZ))*p.xz;
  p.xy=spun(-1.14*spread-vibration-.083*cock)*p.xy;
  p+=axis;
  p.z*=signZ;
  return world(p);
}
`

// A single spot straddles the seam. The other six use distances in the rest pose
// over the two domes, so the marks keep their size through the opening.
const paint=light+map+`
float spot(vec3 p,float x,float angle,float radius){
  float a=acos(clamp((x+.245)/.988,-1.,1.));
  vec3 c=vault(vec2((a-.741)/2.385,angle/3.468));
  return length(p-c)-radius;
}
vec4 paint(Hit h){
  vec3 p=vault(h.uv),n=h.normal,v=h.view;
  float side=h.seat.x;
  float variation=.007*sin(uPattern*.91);
  float core=spot(p,.257,.0,.194+variation);
  float mark=min(core,spot(p,.081+variation,.975,.162-variation));
  mark=min(mark,spot(p,-.47,.503+variation,.202+variation));
  mark=min(mark,spot(p,-.769+variation,1.205,.178));
  float d=lattice(p*53.+uPattern);
  float pores=lattice(p*128.+uPattern);
  float detail=1.-smoothstep(.012,.036,length(fwidth(p)));
  vec2 pore=vec2(27.*p.x-.81*p.z,19.*p.z+1.69*p.y-1.6*p.x)+.58*(d-.5);
  pore.y+=.19*sin(floor(pore.x)*16.42+uPattern);
  float groove=length(fract(pore)-.5);
  float burin=detail*(1.-smoothstep(.017,.168,groove))*(.36+.64*pores);
  float poreLip=detail*ink(abs(groove-.147),.057);
  vec3 dx=dFdx(h.pos),dy=dFdy(h.pos),tx=cross(dy,n),ty=cross(n,dx);
  float area=dot(dx,tx);
  float height=.00063*detail*pores-.00241*burin+.00042*poreLip;
  n=normalize(n-(dFdx(height)*tx+dFdy(height)*ty)*sign(area)/max(.000001,abs(area)));
  float black=1.-smoothstep(-.012,.013,mark+.012*(d-.48));
  float edge=smoothstep(1.5,1.73,(1.-abs(h.uv.y*2.-1.))*1.734);
  float inside=smoothstep(.495,.507,h.uv.y);
  float hinge=1.-smoothstep(.004,.04,p.z);
  vec3 blackSpot=vec3(.003,.002,.006);
  float warm=.19+.13*sin(uPattern+p.x*2.7+side*.12)+.45*edge;
  vec3 pigment=mix(uBody,uGlow,warm*.119)*vec3(.804,.49,.617);
  float textureBand=.5+.5*sin(p.z*191.+10.*p.x+2.7*d);
  float faint=lattice(p*9.+uPattern);
  pigment*=.81+.116*d+.096*pores+.034*textureBand+.115*faint-.32*burin+.135*poreLip;
  float halo=ink(abs(mark-.022),.025);
  pigment*=1.-.103*halo;
  pigment=mix(pigment,blackSpot,black*.998);
  pigment*=1.-.38*hinge;
  float vArc=1.-abs(h.uv.y*2.-1.);
  float truss=ink(vArc-.59+.224*cos(4.71*h.uv.x),.021);
  float ribs=ink(fract(4.71*vArc-.34*h.uv.x+.07*d)-.5,.049);
  float cup=smoothstep(.0,.194,h.uv.x)*(1.-smoothstep(.72,1.,h.uv.x));
  vec3 lining=vec3(.131,.021,.005)*(.73+.483*faint)+vec3(.183,.057,.013)*cup*(truss+.68*ribs);
  pigment=mix(pigment,pigment*.384+lining,inside);
  vec3 reflection=reflect(-v,n);
  float skyLight=smoothstep(.11,.88,reflection.y);
  float span=dot(reflection,normalize(vec3(-.2,.96,.49)));
  float band=smoothstep(.21,.41,span)*(1.-smoothstep(.5,.75,span));
  float edgeLight=fresnel(n,v,2.77);
  float shine=gloss(n,v,183.)+.114*gloss(n,v,26.);
  vec3 c=pigment*(.242+.77*keyed(n))*(1.-.24*edge);
  c*=.77+.23*smoothstep(-.036,.65,p.y);
  c+=mix(vec3(.12,.22,.39),vec3(.82,.93,1.),skyLight)*(.015+.076*band+.111*edgeLight);
  float horizon=1.-smoothstep(.0,.114,abs(reflection.y-.246+.191*reflection.x));
  c+=vec3(.096,.134,.192)*horizon*(1.-.52*inside);
  c+=vec3(.62,.82,1.)*.28*sky(n,v)*(.54+.46*d);
  c+=vec3(1.,.959,.86)*(shine*.604+edgeLight*(.073+.341*backlit(n)))*(1.-.55*inside);
  c+=vec3(.244,.026,.008)*edge*(1.-black);
  float film=.5+.5*cos(24.*dot(n,v)+3.*p.x-5.*p.z+uPattern);
  float line=ink(abs(dot(reflection,normalize(vec3(-.26,.91,.34)))-.75),.038);
  c+=mix(vec3(.33,.56,.91),vec3(.71,.55,.39),film)*(.058*line+.091*edgeLight)*(.67+.33*d);
  c*=1.-.074*burin;
  return vec4(c,1.);
}
`
export function cases({group,detail,uniforms}){
  surface(group,{name:'Two hinged elytra · six spots and a shared seventh',detail,uniforms,shape,paint,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]]),
    columns:detail.pick(68,42,24),rows:detail.pick(90,54,30)})
}
