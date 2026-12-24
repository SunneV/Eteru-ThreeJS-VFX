import {AdditiveBlending,DoubleSide,PlaneGeometry} from 'three'
import {bodies,copiesOf,mark,motes,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {inked} from '../evergreen/tree.js'
import {chest} from './chest.js'
import {ASH,LAND,OPEN} from './timing.js'

// The ribbon of the gift, thrown up in streamers. Each is one thread through
// its own past: what the head did, the tail does later. seat: angle, height,
// reach, own number. trait: coil, turns, moment, length in seconds.
const thread=chest+gl`
vec3 pathOf(float s){
  float a=seat.x,own=seat.w;
  if(s<=0.)return vec3(cos(a)*.10,.45+.25*s,sin(a)*.10);
  float out1=seat.z*(1.-exp(-1.35*s)),up=.45+seat.y*(1.-exp(-2.5*s))-.62*s*s*(.55+.45*own)*smoothstep(0.,1.2,s);
  float coil=trait.x*(1.-exp(-1.8*s)),w=s*trait.y+own*6.28;
  vec3 p=vec3(cos(a)*out1,up,sin(a)*out1)+vec3(cos(w),.55*sin(w),sin(w))*coil;
  p.x+=.16*sin(s*1.3+own*7.)*wild*s;p.z+=.12*cos(s*1.1+own*5.)*wild*s;
  // Snow holds what has come down.
  p.y=.05+.02*own+.5*(p.y-.05+sqrt((p.y-.05)*(p.y-.05)+.004));
  return p;
}
`
const strip=thread+gl`
vec3 surface(vec2 u){
  float t=now(),s=t-${OPEN}-trait.z,v=u.y,k=u.x*2.-1.,at=s-v*trait.w;
  if(s<0.)return vec3(0.,.4,0.);
  vec3 p=pathOf(at),go=normalize(pathOf(at+.03)-pathOf(at-.03)+vec3(0.,1e-4,0.));
  float a=v*trait.y*trait.w*.8+seat.w*20.+t*.9;
  vec3 x=normalize(cross(go,abs(go.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.))),z=cross(go,x);
  float wide=.046*smoothstep(0.,.03,v)*(1.-.35*v)*smoothstep(0.,.16,s);
  return (p+(x*cos(a)+z*sin(a))*k*wide)*size;
}
`
const silken=inked(chest)+gl`
uniform vec3 silk,trim;
vec4 paint(Hit h){
  float t=now(),s=t-${OPEN}-h.trait.z,k=h.uv.x*2.-1.,left=goneOf(h.pos/size,t+.25*h.uv.y);
  if(left<0.||s<0.)discard;
  vec3 dye=h.seat.w<.55?silk:mix(trim,silk,.25);
  float key=keyed(h.normal),shine=pow(max(0.,dot(h.normal,normalize(KEY+h.view))),12.),hem=smoothstep(.62,.88,abs(k));
  vec3 col=dye*(.18+.90*key)+mix(glow,dye,.3)*.75*shine+mix(dye,glow,.6)*.22*hem;
  col+=mix(body,glow,.5)*(1.9*exp(-2.6*s)+.20*litOf(t)*exp(-.8*length(h.pos/size-vec3(0.,.3,0.))));
  return vec4(burnt(col,left),1.);
}
`
// Bits of paper: thrown hard, stopped by the air, then they flutter down.
// seat: angle, rise, speed, moment. trait: own numbers.
const scrap=chest+gl`
void pose(inout vec3 p,inout vec3 n){
  float t=now(),s=t-${OPEN}-seat.w,own=trait.x;
  if(s<=0.){p=vec3(0.);return;}
  float drag=1.-exp(-(2.2+trait.y)*s),y=.55+seat.y*seat.z*drag-(.30+.42*trait.z)*max(0.,s-.35)-.05*sin(s*5.+own*9.),r=.18+(1.-seat.y*.62)*seat.z*drag*.72;
  float down=smoothstep(.09,.04,y),spin1=min(s,8.)*(4.+7.*trait.y)*(1.-down)+own*40.;
  vec3 c=vec3(cos(seat.x)*r,max(.045,y),sin(seat.x)*r);
  c.x+=(.20*sin(s*2.6+own*30.)*wild+.10*breeze.x)*smoothstep(.2,1.4,s)*(1.-.6*down);
  c.z+=.20*cos(s*2.2+own*23.)*wild*smoothstep(.2,1.4,s)*(1.-.6*down);
  p*=vec3(.055,.030+.028*trait.w,1.)*(.75+.6*own)*smoothstep(0.,.10,s);
  p.xz=spun(own*6.283)*p.xz;n.xz=spun(own*6.283)*n.xz;
  mat2 m=spun(mix(spin1,1.45,down));
  p.yz=m*p.yz;n.yz=m*n.yz;
  mat2 w=spun(spin1*.37);
  p.xy=mix(w*p.xy,p.xy,down);
  p=(p+c)*size;
}
`
const scrapPaint=inked(chest)+gl`
uniform vec3 cloth,silk,trim;
vec4 paint(Hit h){
  float t=now(),s=t-${OPEN}-h.seat.w,own=h.trait.x,left=goneOf(h.pos/size,t+.3*own);
  if(left<0.)discard;
  float c=fract(own*7.3);
  vec3 dye=c<.34?silk:c<.62?trim:c<.86?mix(cloth,trim,.35):vec3(.95,.93,.88);
  float key=keyed(h.normal),flash=pow(abs(dot(h.normal,normalize(KEY+h.view))),18.);
  return vec4(burnt(dye*(.20+.85*key)+mix(glow,dye,.3)*1.7*flash+mix(body,glow,.4)*1.2*exp(-2.4*s),left),1.);
}
`
// The light that comes out of the box: a cup of rays, seen soft at its rim.
const cup=chest+gl`
vec3 surface(vec2 u){
  float t=now(),s=t-${OPEN},a=u.x*6.28318,up=(1.-exp(-7.*max(0.,s)))*(5.2-.35*min(s,4.)),r=mix(.40,.40+1.15*seat.x*(1.-exp(-4.*max(0.,s))),u.y);
  return vec3(cos(a)*r,.10+up*u.y*seat.y,sin(a)*r)*size*step(0.,s);
}
`
const rays=chest+gl`
uniform vec3 deep,body,glow,trim;
vec4 paint(Hit h){
  float t=now(),s=t-${OPEN},a=h.uv.x*6.28318,v=h.uv.y;
  if(s<=0.)discard;
  vec2 c=vec2(cos(a),sin(a));
  float fine=lattice(vec3(c*4.2,t*.9+h.seat.z)),wide=lattice(vec3(c*1.6,t*.45+3.+h.seat.z)),ray1=pow(fine*.55+wide*.60,2.6)*2.2;
  float soft=pow(abs(dot(h.normal,h.view)),1.6),fade=pow(1.-v,1.7)*smoothstep(0.,.05,v),strong=(1.6*exp(-2.2*s)+.26*exp(-.45*s))*(1.-smoothstep(3.6,5.2,s));
  float light=ray1*soft*fade*strong*force;
  return vec4(mix(mix(trim,body,.55),glow,min(1.,light*.8+.25*(1.-v)))*light*1.7,min(1.,light));
}
`
// Shade under the gift, warm light on the snow and the marks of its landing.
const under=chest+gl`
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float t=now(),high=hopOf(t).x,open1=smoothstep(0.,.3,t-${OPEN});
  vec2 q=abs(spun(-yaw)*p/size)-.50;float d=length(max(q,0.))+min(0.,max(q.x,q.y));
  float dark=exp(-pow(max(0.,d)/(.13+.5*high),2.)*1.4)/(1.+2.2*high)*(1.-.55*open1)*(1.-smoothstep(${ASH},${ASH+1.1},t));
  float dent=t>${LAND}?exp(-pow((d-.16)/.10,2.))*.35*(.6+.4*lattice(vec3(p*6.,2.))):0.;
  return vec4(vec3(.004,.010,.030)+vec3(.05,.08,.15)*dent,min(.86,.86*dark+.25*dent*(1.-open1)));
}
`
const warmth=chest+gl`
uniform vec3 deep,body,glow,trim;
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${OPEN},lit=litOf(t)*(1.-smoothstep(${ASH},${ASH+1.2},t)),n=strata(vec3(p*1.6,pattern)),fine=lattice(vec3(p*11.,4.));
  vec2 q=abs(spun(-yaw)*p/size)-.50;float d=max(0.,length(max(q,0.))+min(0.,max(q.x,q.y)));
  float pool=s<0.?exp(-d*4.6)*lit*.8:exp(-d*mix(1.0,1.9,smoothstep(0.,2.,s)))*lit*.42;
  float run=s>0.?5.2*(1.-exp(-1.5*s)):0.,ring=s>0.?exp(-pow((r-run-.4*(n-.5))/(.10+.30*s),2.))*exp(-2.2*s):0.;
  float light=(pool*(.45+.75*n)*(.7+.5*fine)+ring*.9)*force*smoothstep(6.8,4.6,r);
  return vec4(mix(mix(body,trim,.35),glow,min(.8,light*.6))*light,min(1.,light));
}
`
// Snow of the night round the gift, a little of it close to the eye.
const flake=gl`
vec4 mote(float l){
  float t=l*cycle,own=trait.x,s=t-${OPEN},fall=fract(seat.y-t*(.34+.34*trait.y)/6.4),y=fall*6.4;
  vec3 p=vec3(seat.x,y,seat.z)+vec3(sin(t*(.8+own)+own*40.),0.,cos(t*(.7+trait.y)+own*31.))*.17*wild+vec3(.55,0.,.12)*turn*(1.-fall);
  vec3 off=p-vec3(0.,.8,0.);float d=length(off),hit=s-d*.07;
  if(hit>0.)p+=off/d*1.3*(1.-exp(-3.*hit))*exp(-.5*hit);
  return vec4(p*size,(.010+.020*trait.z*trait.z)*smoothstep(0.,.05,fall)*smoothstep(1.,.93,fall));
}
`
const crystal=gl`
uniform vec3 glow;
vec4 speck(vec2 f,float speed){float r=length(f);if(r>1.)discard;float a=pow(1.-r,1.4);return vec4(mix(vec3(.55,.70,1.),glow,.25)*a*.62,a*.62);}
`
export function burst(group,{base,H,G,M,detail,roll,colors,count,crowd}){
  const own={...base,uniforms:{...base.uniforms,...colors}}
  mark(group,{name:'Shade of the gift',radius:3.2,...own,paint:G+under,order:1.1,y:.03})
  mark(group,{name:'Warm snow',radius:7,...own,paint:G+warmth,order:1.2,y:.035,blending:AdditiveBlending})
  surface(group,{name:'Light of the box',columns:detail.pick(48,30,18),rows:8,closed:true,...own,shape:H+cup,paint:H+rays,transparent:true,blending:AdditiveBlending,order:4,side:DoubleSide,
    copies:copiesOf(2,i=>[[i?.55:1,i?1.15:.86,i*9,0],[0,0,0,0]])})
  surface(group,{name:'Streamers',columns:2,rows:detail.pick(110,60,30),...own,shape:H+strip,paint:H+silken,copies:copiesOf(count,i=>{
    const near=i%3===0
    return [[(i+roll.range(-.3,.3))/count*6.283,roll.range(2.6,4.6)*(near?.7:1),roll.range(1.1,2.9)*(near?1.25:1),roll.next()],[roll.range(.10,.26),roll.range(5.5,10)*roll.sign(),roll.range(0,.10),roll.range(.55,.95)]]})})
  bodies(group,{name:'Paper',geometry:new PlaneGeometry(1,1),...own,pose:H+scrap,paint:H+scrapPaint,side:DoubleSide,
    copies:copiesOf(crowd(260,50),()=>[[roll.range(0,6.283),roll.range(.25,1),roll.range(2,5.4),roll.range(0,.08)],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  motes(group,{name:'Snowfall',...own,mote:M+flake,speck:crystal,stretch:1.2,order:6,copies:copiesOf(crowd(240,50),()=>{
    const a=roll.range(0,6.283),r=roll.range(1.2,6.5);return [[Math.cos(a)*r,roll.next(),Math.sin(a)*r,0],[roll.next(),roll.next(),roll.next(),0]]})})
}
