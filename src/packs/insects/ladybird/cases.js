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
  float x=-.245+.988*cos(lat)+.16*lip*pow(1.-uv.x,8.);
  float y=.049+.756*r*cos(phi)-.036*uv.x+.047*lip;
  float z=.005+r*.828*sin(phi)+.023*lip;
  return vec3(x,y,z);
}
`
const shape=frame+bodyFrame+map+`
uniform float uWidth;
vec3 surface(vec2 q){
  float signZ=seat.x,spread=signZ>0.?uTools.y:uTools.x;
  vec3 axis=vec3(.352,.126,.44);
  vec3 p=vault(q)-axis;
  float vibration=.018*sin(uEffort.x-.46+q.x*.93)*uTools.w;
  p.yz=spun(.413*spread)*p.yz;
  p.xy=spun(-1.221*spread-vibration)*p.xy;
  p.xz=spun(-.635*spread+.056*uEffort.z*signZ)*p.xz;
  p+=axis;
  p.z*=signZ*uWidth;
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
  float core=spot(p,.257,.0,.194);
  float mark=min(core,spot(p,.081,.975,.162));
  mark=min(mark,spot(p,-.47,.503,.202));
  mark=min(mark,spot(p,-.769,1.205,.178));
  float d=lattice(p*53.+uPattern);
  float pores=lattice(p*128.+uPattern);
  float burin=smoothstep(.716,.83,pores)*(1.-smoothstep(.23,1.,length(fwidth(p*128.))));
  float black=1.-smoothstep(-.012,.013,mark+.012*(d-.48));
  float edge=smoothstep(1.5,1.73,(1.-abs(h.uv.y*2.-1.))*1.734);
  float inside=smoothstep(.495,.507,h.uv.y);
  float hinge=1.-smoothstep(.004,.04,p.z);
  vec3 ink=vec3(.003,.002,.006);
  float warm=.19+.13*sin(uPattern+p.x*2.7+side*.12)+.45*edge;
  vec3 pigment=mix(uBody,uGlow,warm*.126)*vec3(.824,.68,.78);
  float textureBand=.5+.5*sin(p.z*191.+10.*p.x+2.7*d);
  float faint=lattice(p*9.+uPattern);
  pigment*=.81+.116*d+.096*pores+.034*textureBand+.115*faint-.284*burin;
  pigment=mix(pigment,ink,black*.998);
  pigment*=1.-.38*hinge;
  pigment=mix(pigment,pigment*.35+vec3(.213,.043,.007),inside);
  vec3 reflection=reflect(-v,n);
  float skyLight=smoothstep(.11,.88,reflection.y);
  float span=dot(reflection,normalize(vec3(-.2,.96,.49)));
  float band=smoothstep(.21,.41,span)*(1.-smoothstep(.5,.75,span));
  float edgeLight=fresnel(n,v,2.77);
  float shine=gloss(n,v,138.)+.17*gloss(n,v,19.);
  vec3 c=pigment*(.242+.77*keyed(n))*(1.-.24*edge);
  c*=.77+.23*smoothstep(-.036,.65,p.y);
  c+=mix(vec3(.12,.22,.39),vec3(.82,.93,1.),skyLight)*(.015+.076*band+.111*edgeLight);
  c+=vec3(.62,.82,1.)*.28*sky(n,v)*(.54+.46*d);
  c+=vec3(1.,.959,.86)*(shine*.604+edgeLight*(.073+.341*backlit(n)))*(1.-.55*inside);
  c+=vec3(.244,.026,.008)*edge*(1.-black);
  return vec4(c,1.);
}
`
export function cases({group,detail,uniforms}){
  surface(group,{name:'Two hinged elytra · six spots and a shared seventh',detail,uniforms,shape,paint,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]]),
    columns:detail.pick(68,42,24),rows:detail.pick(90,54,30)})
}
