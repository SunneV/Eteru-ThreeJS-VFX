import {AdditiveBlending} from 'three'
import {bodies,copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {stoneGeometry} from '../../../core/matter/stone.js'
import {both} from '../marched.js'
import {KINDS,WAYS,vortexCode} from './vortex.js'

// What the whirl carries: filaments of vapour, of fire and of current that are
// drawn in low over the lake, wind round the core and are torn away under the
// clouds, the drops and embers between them, and stones that are too heavy to
// stay: they are flung out in a wide bow and fall back. All of them ride on the
// ways worked out in vortex.js.
const placed=`uniform float uT;
`+vortexCode+`
uniform vec4 uStorm;
uniform vec2 uFoot;
uniform vec4 uGuest[2];
// Only what the whirl can hold: it reaches up as far as the funnel has come down.
float heldAt(float y){float tip=72.*(1.-uStorm.x*1.45),rise=34.*smoothstep(.36,.80,uStorm.x);return max(smoothstep(tip-6.,tip+16.,y),smoothstep(rise,rise*.3,y)*step(.5,rise))*(1.-uStorm.z);}
vec3 along(float row,float u,float turned){vec3 p=carried(row,u,turned);p.xz+=uFoot;return p;}
// What stands behind the funnel is covered by it.
float hidden(vec3 p,vec3 eye){
  vec2 c=p.xz-uFoot-rope(p.y),d=normalize(p.xz-eye.xz);float s=dot(c,d),off=length(c-d*s),g=girth(p.y);
  return 1.-.90*smoothstep(-.35*g,.55*g,s)*smoothstep(1.15*g,.70*g,off);
}
`
const thread=placed+`
varying float vShown,vKind,vLong;
vec3 surface(vec2 u){
  float row=seat.x,kind=seat.y,lasts=wayAt(row,0.).w,reach=(kind<.5?1.5:kind<1.5?1.15:.85)*(.6+.8*trait.x)/lasts;
  // It runs its way once, then another begins somewhere else.
  float turns=uT/lasts*(kind<.5?1.:1.12)+trait.y,run=fract(turns)*(1.+reach),id=floor(turns),v=u.y,at=run-reach*(1.-v),turned=6.2832*(trait.z+id*.618);
  vShown=0.;vKind=kind;vLong=v+id*.37+trait.x*7.;
  if(at<=0.||at>=1.)at=clamp(at,0.,1.);
  vec3 p=along(row,at,turned),q=along(row,min(1.,at+.004),turned),o=along(row,max(0.,at-.004),turned),eye=eyePoint();
  // It is loose: the gusts pull at it, more the further out it is.
  vec3 gust=wander(uT*.45+at*2.2,trait.x*31.+id)*(.30+.035*min(40.,length(p.xz-uFoot)));
  vec3 side=normalize(cross(q-o,eye-p)+1e-5);
  float wide=(kind<.5?mix(1.1,3.4,trait.w*trait.w)*(.55+.9*at):kind<1.5?mix(.45,1.5,trait.w*trait.w):mix(.35,.8,trait.w))*pow(max(0.,sin(3.1416*(.04+.92*v))),.7);
  wide=max(wide,.0014*distance(eye,p));
  vShown=smoothstep(0.,.03,at)*(1.-.94*smoothstep(26.,46.,length(p.xz-uFoot)))*smoothstep(1.,.80,at)*heldAt(p.y)*hidden(p,eye)*smoothstep(4.,14.,distance(eye,p))*smoothstep(0.,.45,v)*smoothstep(1.,.80,v);
  if(kind>1.5)vShown*=.35+.65*step(.45,cellular(vec3(floor(uT*17.),row+trait.x*9.,3.)));
  return p+gust+side*(u.x-.5)*wide*2.;
}
`
const threadPaint=both+`
uniform float uT;
uniform vec4 uFlash;
uniform vec3 uTint;
uniform vec4 uStorm;
varying float vShown,vKind,vLong;
vec4 paint(Hit h){
  if(vShown<.004)discard;
  float x=abs(h.uv.x*2.-1.),soft=pow(max(0.,1.-x*x),1.6),strand=lattice(vec3(vLong*5.,h.uv.x*7.+3.*lattice(vec3(vLong*4.,h.trait.x*40.,1.)),h.trait.z*50.));
  if(vKind<.5){
    vec3 l=uFlash.xyz-h.pos;float near=min(4.,8.*uFlash.w/(50.+dot(l,l)));
    float a=soft*(.30+.50*strand)*vShown*.46;
    return vec4((vec3(.105,.128,.170)+uTint*near*.16+mix(body,glow,.25)*uStorm.y*.10*smoothstep(38.,4.,h.pos.y))*a,a);
  }
  // A flame is never a line: it breaks up along its way and has rags.
  float torn=smoothstep(.22,.78,.62*lattice(vec3(vLong*9.-uT*2.,h.uv.x*1.3,h.trait.x*50.))+.38*lattice(vec3(vLong*27.-uT*5.,h.uv.x*3.,h.trait.y*50.)));
  if(vKind<1.5){float a=vShown*uStorm.y*pow(soft,1.+1.6*(1.-torn))*(.25+.75*strand)*(.25+.75*torn);return vec4(heated(.20+.86*soft*mix(strand,1.,.4)*torn)*a*1.7,a*.35);}
  float core=smoothstep(.30,.0,x)*(.4+.6*torn);
  return vec4((mix(body2,glow2,.35)*soft*.7+vec3(.62,.90,1.30)*core*1.6)*vShown*uStorm.y,vShown*core*.2);
}
`
const drop=placed+`
varying vec3 vLit;
vec4 mote(float x){
  float row=seat.x,t=uT+(x-life)*5.,lasts=wayAt(row,0.).w,turns=t/lasts+trait.y,u=fract(turns),turned=6.2832*(trait.z+floor(turns)*.618+seat.z);
  vec3 p=along(row,u,turned);
  float shown=smoothstep(0.,.04,u)*smoothstep(1.,.86,u)*heldAt(p.y)*(1.-uStorm.z);
  vLit=vec3(shown*(.35+.65*trait.w),seat.y,u);
  p+=(wander(t*.9,trait.x*47.+row))*(.4+.05*length(p.xz-uFoot));
  return vec4(p,shown>.01?(.06+.15*trait.w*trait.w)*(seat.y<.5?1.25:1.):0.);
}
`
const dropPaint=`
uniform vec3 body,glow,body2,glow2;
uniform vec4 uStorm;
varying vec3 vLit;
vec4 speck(vec2 q,float speed){
  float r=length(q);if(r>1.||vLit.x<=.004)discard;
  float core=smoothstep(1.,.1,r)*vLit.x;
  vec3 c=vLit.y<.5?mix(vec3(.26,.32,.40),mix(body,glow,.4),.28*uStorm.y*smoothstep(.6,.0,vLit.z)):mix(body,glow,.50)*2.3*uStorm.y;
  return vec4(c*core,core*(vLit.y<.5?.6:.35));
}
`
const stonePose=placed+`
varying float vGlow;
void pose(inout vec3 p,inout vec3 n){
  float row=seat.x,lasts=wayAt(row,0.).w,turns=uT/lasts+trait.y,u=fract(turns),id=floor(turns),turned=6.2832*(trait.z+id*.618);
  vec3 at=along(row,u,turned);
  float size=(.35+1.15*trait.w*trait.w)*smoothstep(0.,.03,u)*step(.02,heldAt(min(at.y,30.)))*(1.-uStorm.z)*smoothstep(12.,24.,distance(eyePoint(),at));
  // None flies before the face of those that pass.
  for(int i=0;i<2;i++)if(uGuest[i].w>.1)size*=smoothstep(6.,15.,distance(uGuest[i].xyz,at));
  // It keeps on tumbling round an axis of its own.
  vec3 k=normalize(cellular3(vec3(trait.x*9.,id,2.))-.5);float a=u*lasts*(2.5+4.*trait.x),c=cos(a),s=sin(a);
  p*=vec3(1.,.72+.4*trait.x,.86);
  p=p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);n=n*c+cross(k,n)*s+k*dot(k,n)*(1.-c);
  p=at+p*size;
  if(size<.01)p=vec3(0.,-9.,0.);
}
`
const stonePaint=both+`
uniform vec4 uFlash;
uniform vec3 uTint;
vec4 paint(Hit h){
  float n=.5+.5*sin(h.rest.x*7.+3.*sin(h.rest.y*5.+h.trait.x*20.))*sin(h.rest.z*9.+2.*sin(h.rest.x*4.));
  vec3 l=uFlash.xyz-h.pos;float near=min(3.,8.*uFlash.w/(50.+dot(l,l)));
  vec3 col=mix(vec3(.012,.013,.016),vec3(.085,.092,.110),n)*(.35+.9*max(0.,dot(h.normal,normalize(vec3(-.42,.82,.38)))))+uTint*near*.10*max(0.,dot(h.normal,normalize(l)));
  return vec4(col+mix(vec3(.45,.60,.85),uTint,.5)*.10*fresnel(h.normal,h.view,3.),1.);
}
`
export function whirled(group,{roll,uniforms,detail}){
  // Golden shares: of 34 threads 21 are vapour, 8 are fire and 5 are current.
  const own=uniforms,threads=detail.copies(136,34),drops=detail.copies(760,120),stones=detail.pick(34,18,0),dice=()=>[roll.next(),roll.next(),roll.next(),roll.next()],kindOf=i=>{const k=i%34;return k<21?0:k<29?1:2}
  surface(group,{name:'Filaments of the whirl',columns:2,rows:detail.pick(54,34,18),flat:true,transparent:true,premultiplied:true,order:2.2,detail,uniforms:own,shape:thread,paint:threadPaint,copies:copiesOf(threads,i=>[[roll.int(0,WAYS-1),kindOf(i),0,0],dice()])})
  // Spray is caught by the ways of drops too, embers only by those of light things.
  motes(group,{name:'Drops and embers of the whirl',uniforms:own,detail,mote:drop,speck:dropPaint,stretch:5,blending:AdditiveBlending,order:2.3,copies:copiesOf(drops,i=>[[roll.int(0,WAYS-1)+(i%5<2?WAYS:0),i%5===4?1:0,roll.next(),0],dice()])})
  if(stones)bodies(group,{name:'Stones of the whirl',geometry:stoneGeometry(1,41),uniforms:own,detail,pose:stonePose,paint:stonePaint,copies:copiesOf(stones,()=>[[roll.int(0,WAYS-1)+WAYS*(KINDS-1),0,0,0],dice()])})
}
