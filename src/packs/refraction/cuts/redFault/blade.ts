import {paintKit,skitter} from '../cutKit.js'
import {haul,heatCycle} from './haul.js'

const life=`
varying vec4 vState;
`

// A fixed pivot makes each piece rigid during pickup. At contact the
// point breaches the soil first. The same row's momentum ejects its
// pieces down the faults as the next row is still driving downwards.
export const bladePose=paintKit+life+haul+skitter+`
attribute vec4 pivot,journey;
void pose(inout vec3 p,inout vec3 n){
  float t=min(uT,uHit),side=pivot.w;
  float age=t-crossing(side,journey.x);
  float seal=welded(t,journey);
  float rise=pickUp(age,6.45);
  float height=pivot.y*lengthScale();
  float delay=height/impactSpeed;
  float split=uT-uHit-delay;
  vState=vec4(uT-crossing(side,journey.x),seal,split,journey.z);
  vec3 centre=suspended(pivot,journey,t);
  vec3 d=(p-pivot.xyz)*lengthScale();
  float wind=(1.-seal)*side;
  float roll=wind*(1.12*journey.z+.71+rise*(.42+1.91*journey.y));
  float pitch=wind*(1.31-.33*journey.y-1.42*rise);
  float spin=wind*(journey.w*5.61+rise*.83);
  centre.y-=min(height,impactSpeed*max(.0,uT-uHit));
  if(split>0.){
    // Nothing escapes down the transverse arms before the soil parts.
    float axis=side<0.?0.:2.;
    if(delay>=delayAt(.0,axis+1.)&&journey.w>.46)axis+=1.;
    vec2 path=arm(axis)+.15*vec2(journey.z-.5,journey.y-.5);
    float speed=1.36+3.49*journey.y;
    centre=hop(centre,vec3(path.x*speed,1.66+3.94*journey.w,path.y*speed),split,16.3,.24);
    float settle=smoothstep(.22,.91,split);
    float twist=pickUp(split,2.77);
    roll=side*(4.51+4.32*journey.y)*twist*(1.-settle);
    pitch=side*(1.52*settle+(1.-settle)*5.8*twist);
    spin=side*3.1*journey.z*twist;
  }
  d=mounted(d,t);n=mounted(n,t);
  // Spin on the ground, then tip the broad faces up into the light.
  d.xy=spun(roll)*d.xy;n.xy=spun(roll)*n.xy;
  d.yz=spun(pitch)*d.yz;n.yz=spun(pitch)*n.yz;
  d.xz=spun(spin)*d.xz;n.xz=spun(spin)*n.xz;
  p=centre+d;
}
`

// The two bevels carry different sky reflections. Heat follows the
// actual cut edges first, then chases the fuller from the guard to the tip.
export const bladeSkin=paintKit+life+heatCycle+`
vec3 rubyGlass(Hit h,vec3 ray,float grain,float seal){
  float x=abs(h.rest.x),y=h.rest.y;
  float z=abs(h.rest.z);
  float tight=bell((ray.y-.37*ray.x-.49)*21.4);
  float flare=gloss(h.normal,h.view,91.);
  float rim=fresnel(h.normal,h.view,2.8);
  float reflection=bell(13.7*(ray.y+.43*ray.z-.28*ray.x-.2*y+.27));
  float p=lattice(h.rest*vec3(9.,3.,11.)+grain*.42+ray*.21);
  float fleck=bell((p+.27*grain-.69)*29.);
  float lens=bell((y+.63*ray.y-.81*p-.68)*3.76);
  float bevel=outAt(.013,.072,z);
  float lit=keyed(h.normal);
  vec3 base=uDeep*.17+uBody*(.04+.15*lit+.24*p+.35*lens+.059*fleck);
  base*=.23+.46*step(.0,h.rest.x)+.28*lit;
  base+=vec3(.69,.86,1.)*(tight*.25+reflection*.11+rim*.21+flare);
  base+=uBody*(.44*bevel+.13*fleck+.36*reflection);
  float channel=ink(x,.016)*smoothstep(.0,.4,y);
  float undercut=ink(x-.057,.008)*smoothstep(.36,1.66,y);
  float score=ink(abs(y-2.11)+1.69*x-.38,.015);
  float spine=channel+.24*undercut+.63*score;
  float spark=bell(chase(y)*5.4);
  float thread=bell((y+.71*x-.61-8.6*(uT-1.56))*5.16);
  float glow=bevel*(.12+spark*.53)+spine*(.37+spark)+.16*thread;
  base+=uBody*seal*(.46*channel+1.6*spark+.36*thread);
  base+=uGlow*seal*glow;
  return base;
}
vec3 gilt(Hit h,vec3 ray,float grain){
  float cut=gloss(h.normal,h.view,59.);
  float sun=bell((ray.y+.29*ray.x-.46)*10.);
  float bright=keyed(h.normal);
  float shade=.037+.31*bright+.17*grain+.87*sun;
  vec3 bronze=mix(vec3(.22,.038,.009),uGlow,.098+.18*grain)*shade;
  bronze+=uGlow*(.97*cut+.12*h.edge+.26*max(.0,h.normal.x));
  if(h.part<1.5){
    float edge=bell((abs(h.rest.z)-.079)*38.);
    float groove=ink(abs(h.rest.x)-.69,.019);
    bronze=mix(bronze,vec3(.012,.006,.009),.79*edge+.2*groove);
    bronze+=uGlow*.21*groove;
  }else if(h.part<2.5){
    float r=abs(h.rest.x)+.82*abs(h.rest.y-2.68);
    bronze=mix(uBody*(.088+.47*bright),bronze,smoothstep(.19,.22,r));
    bronze+=uGlow*(2.44*bell(r*11.)+.53*ink(r-.274,.014));
  }else if(h.part<3.5&&h.rest.y>2.96){
    float wrap=fract(11.*h.rest.y+1.28*h.rest.x);
    bronze=vec3(.044,.014,.026)*(.37+.72*grain+.83*bright);
    bronze+=uGlow*(.044+.12*bright)*ink(wrap-.58,.052);
  }
  return bronze;
}
vec4 paint(Hit h){
  if(h.pos.y<.022)discard;
  float age=vState.x,seal=vState.y,split=vState.z;
  float grit=strata(7.46*h.rest+brush_pattern+vState.w*9.36);
  float end=h.part<.5?1.36:.52;
  if(split>end-.44*grit)discard;
  vec3 ray=reflect(-h.view,h.normal);
  vec3 c=h.part<.5?rubyGlass(h,ray,grit,seal):gilt(h,ray,grit);
  float passage=bell((age-.021)*7.5);
  float weld=bell((seal-.93)*14.)*outAt(.95,1.,seal);
  float plunge=smoothstep(uHit-.17,uHit-.026,uT);
  float flash=bell(split*19.);
  float edge=.089*(1.-seal)+.36*passage+.55*weld+.34*flash;
  c+=uGlow*(edge*h.edge+.16*flash+.093*passage)*uPower;
  c+=uBody*(.41*weld+.19*passage+.113*plunge)*uPower;
  float fire=.11+.89*smoothstep(-.072,.061,age);
  c=mix(c,vec3(.031,.005,.021)*(.79+grit),smoothstep(.06,end,split));
  return vec4(c*fire,1.);
}
`
