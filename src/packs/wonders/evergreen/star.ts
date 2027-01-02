import {AdditiveBlending} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl,TONES} from '../kit.js'
import {CROWN,inked,TALL,tree,WHEN} from './tree.js'

// The star opens like a flower: every ray is folded up at first.
const STAR=.97
const ray=gl`
float openOf(float s,float i){float q=max(0.,s-.035*i);return q<=0.?0.:1.-exp(-4.6*q)*(cos(7.*q)+.45*sin(7.*q));}
float winkOf(float t){return 1.-smoothstep(${WHEN.ash+1.05},${WHEN.ash+1.5},t);}
vec3 crownAt(float t){return vec3(0.,${CROWN},0.)+leanOf(${TALL},t)*1.12;}
`
export const spike=tree+ray+gl`
uniform float rays;
void pose(inout vec3 p,inout vec3 n){
  float t=now(),s=t-${WHEN.star-.02};
  if(s<0.||winkOf(t)<=0.){p=vec3(0.);return;}
  float layer=floor(part/20.),i=part-20.*layer,a=6.28318*(i+.5*layer)/rays+1.5708,o=openOf(s-.10*layer,abs(i-rays*.5));
  // A ray lies along x in the body. It unfolds about the heart of the star.
  float fold=(1.-o)*1.45,big=${STAR}*(.10+.90*smoothstep(0.,.16,s))*(1.+.60*smoothstep(0.,.26,s)*exp(-1.7*s)+.10*exp(-3.*s)*sin(13.*s)+.018*sin(live(t)*2.4))*mix(1.,.66,layer)*winkOf(t);
  p.x*=mix(.45,1.,o);
  p.xz=spun(fold)*p.xz;n.xz=spun(fold)*n.xz;
  p.xy=spun(a)*p.xy;n.xy=spun(a)*n.xy;
  p.z-=.05*layer;
  float rock=.07*sin(live(t)*1.3)*wild+turn*(1.-smoothstep(0.,1.3,s))*.8;
  p.xy=spun(rock)*p.xy;n.xy=spun(rock)*n.xy;
  // It looks at whoever watches, and rocks a little.
  vec3 c=crownAt(t);vec3 eye=eyePoint()/size-c;
  float yaw=atan(eye.x,eye.z)+.20*sin(live(t)*.8+1.)*wild;
  mat2 m=spun(-yaw);
  p.xz=m*p.xz;n.xz=m*n.xz;
  p=(p*big+c)*size;
}
`
export const goldleaf=TONES+gl`
uniform float beyond;
vec4 paint(Hit h){
  float t=now(),s=t-${WHEN.star},r=length(h.rest),n=strata(h.rest*5.+pattern);
  float key=keyed(h.normal),shine=pow(max(0.,dot(h.normal,normalize(KEY+h.view))),14.),face=max(0.,dot(h.normal,h.view));
  vec3 col=mix(mix(deep,body,.45)*.40,mix(body,glow,.30)*1.05,key*key)*(.70+.40*n);
  col+=glow*(1.1*shine+.40*pow(1.-face,3.))+mix(body,glow,.6)*.8*h.edge;
  // Light wells out of its heart into the rays.
  float well=exp(-r*3.4)*(.80+.2*sin((t+beyond)*2.4))+1.2*exp(-3.*max(0.,s))+.10;
  col+=mix(body,glow,.45)*well;
  return vec4(col*force,1.);
}
`
// The glory of the star, all of it light: thin rays with a halo (seat.x 0), a
// column (1), and northern lights that pour out of it as the cold tone of the
// night (seat.w 1: first angle, bow, reach).
const glory=tree+ray+gl`
vec3 veilAt(vec2 u,float t){
  float l=live(t),s=t-${WHEN.star}-.25*trait.x;
  if(s<0.)return vec3(0.,-9.,0.);
  // Each band runs from the star outwards in a wide bow and hangs in folds.
  float q=u.x*(1.-exp(-1.0*s)),a=seat.x+turn*seat.y*pow(q,.7)+.05*sin(q*7.+l*.55+trait.y*9.)*smoothstep(.1,.5,q),r=.25+seat.z*pow(q,.85)+.22*sin(q*6.-l*.45+trait.y*20.)*q;
  float high=(.10+2.7*smoothstep(0.,.65,q))*(.75+.5*trait.z),y=${CROWN}-.05+1.15*q+.35*sin(q*5.+l*.4+trait.x*7.)*q;
  return vec3(cos(a)*r,y+(u.y-.22)*high,sin(a)*r)*size;
}
vec3 surface(vec2 u){
  float t=now();
  if(seat.w>.5)return veilAt(u,t);
  float s=t-${WHEN.star},far=trait.x*(seat.x<.5?1.+.9*exp(-1.5*max(0.,s)):1.);
  if(s<0.||winkOf(t)<=0.)return vec3(0.,-9.,0.);
  vec3 c=crownAt(t)*size,eye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),eye)+1e-5),up=cross(eye,right);
  vec2 f=(u-.5)*2.*far*size;
  if(seat.x>.5)return c+right*f.x*.16+vec3(0.,1.,0.)*(f.y*1.+far*size*.55);
  return c-eye*.10+right*f.x+up*f.y;
}
`
const rays1=inked(tree+ray)+gl`
uniform float rays;
vec4 veiled(Hit h,float t){
  float s=t-${WHEN.star}-.25*h.trait.x,x=h.uv.x*2.,v=h.uv.y;
  float broad=strata(vec3(x*3.5,live(t)*.22,h.trait.y*20.)),fine=lattice(vec3(x*34.+3.*broad,live(t)*.7,h.trait.y*9.)),foot=.10+.22*broad;
  float l=smoothstep(.10,.80,abs(dot(h.normal,h.view)))*smoothstep(foot-.06,foot+.05,v)*pow(max(0.,1.-v),1.7)*(.30+.95*pow(broad,1.6)*(.55+.75*fine))*smoothstep(2.,1.0,x)*smoothstep(0.,.10,x);
  float on=smoothstep(0.,1.1,s)*(.62+.5*exp(-1.1*s))*(1.-smoothstep(${WHEN.ash+.1},${WHEN.ash+1.3},t));
  vec3 col=mix(mix(mix(body,glow,.4),vec3(.04,.95,.55),smoothstep(.05,.42,x)),mix(vec3(.10,.35,1.),vec3(.62,.12,.85),h.trait.z),smoothstep(.12,.75,v+.3*(broad-.5)));
  return vec4(col,min(1.,l*on*.62));
}
vec4 paint(Hit h){
  float t=now();
  if(h.seat.w>.5)return veiled(h,t);
  float s=t-${WHEN.star},hit=exp(-2.0*s),win=winkOf(t);
  vec2 p=(h.uv-.5)*2.;
  if(h.seat.x>.5){
    float w=abs(p.x)*mix(1.,.45,h.uv.y)*1.6,n=strata(vec3(p.x*3.,h.uv.y*2.-live(t)*.55,pattern)),l=exp(-w*w*7.)*(.45+.9*n)*smoothstep(0.,.16,h.uv.y)*pow(1.-h.uv.y,1.2);
    float on=smoothstep(0.,.22,s)*(.10+1.05*exp(-.85*s))*win;
    return vec4(mix(body,glow,.35+.5*l),min(1.,l*on*.9*force));
  }
  float r=length(p);
  if(r>1.)discard;
  float rock=.07*sin(live(t)*1.3)*wild+turn*(1.-smoothstep(0.,1.3,s))*.8,a=atan(p.y,p.x)-1.5708-rock,step1=6.28318/rays;
  float main1=abs(mod(a+step1*.5,step1)-step1*.5)*r,half1=abs(mod(a,step1)-step1*.5)*r;
  float thin=.0042+.006*hit,long1=thin/(main1+thin)*pow(1.-r,mix(3.2,1.7,hit))+.55*thin/(half1+thin)*pow(1.-r,mix(6.,2.4,hit));
  // Fine beams turn slowly behind the great ones.
  vec3 d=vec3(cos(a+live(t)*.12*turn),sin(a+live(t)*.12*turn),0.);
  float fine=pow(lattice(d*9.+vec3(0.,0.,live(t)*.35)),3.)*pow(1.-r,2.6)*(.16+1.5*hit);
  float halo=exp(-r*9.)*(.50+.10*hit)+exp(-r*3.2)*(.075+.34*hit)*(1.-r)*(1.-r);
  // The rays start outside the star, so that its shape is seen while it opens.
  float l=(long1*(.70+.9*hit)+fine)*mix(.22,1.,smoothstep(.02,.26,r))+halo;
  return vec4(mix(mix(body,glow,.35),glow,smoothstep(.25,1.2,l))*(1.+.5*hit),min(1.,l*win*force)*smoothstep(1.,.8,r));
}
`
export function radiance(group,{base,H,roll,detail,rays}){
  const veils=3
  surface(group,{name:'Glory',columns:detail.pick(72,44,24),rows:3,...base,uniforms:{...base.uniforms,rays:{value:rays}},transparent:true,blending:AdditiveBlending,order:8,
    copies:copiesOf(2+veils,i=>i<2?[[i,0,0,0],[i?4.2:3.8,0,0,0]]:[[i*2.0944+roll.range(-.3,.3),roll.range(1.1,1.7),roll.range(5.0,6.6),1],[i-2,roll.next(),roll.next(),0]]),shape:H+glory,paint:H+rays1})
}
