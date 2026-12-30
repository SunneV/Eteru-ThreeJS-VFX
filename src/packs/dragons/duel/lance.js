import {AdditiveBlending,Vector3,Vector4} from 'three'
import {copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {CHARGE,birdAt,dragonAt} from './course.js'
import {DUEL,eased,held} from './score.js'

// The last rush. Neither is a creature any more: she lights herself and is one shot
// of fire, it is one stroke of lightning. The head is pressed to a needle, a sheath
// is torn back from it and wound round, and rings of air stand where each went
// through its own sound. The body lies on the way it came, so it bends with it.
const {last}=DUEL,POINTS=22,REACH=.62,f=x=>x.toFixed(2)
// When each lights itself, and how much of it is a shot by then.
export const LIGHTS=[CHARGE+.42,CHARGE+1.02]
export const lanceOf=(s,T)=>T>last+.02?0:eased(LIGHTS[s]-.10,LIGHTS[s]+.16,T)
const spine=grit+`
uniform float uT;
uniform vec4 uWay[${POINTS*2}];
vec4 wayAt(int s,float t){
  float x=${f(POINTS-1)}*pow(clamp(t/${f(REACH)},0.,1.),.70),i=min(floor(x),${f(POINTS-2)}),u=x-i;int k=s*${POINTS}+int(i),e=(s+1)*${POINTS}-1;
  vec4 a=uWay[max(k-1,s*${POINTS})],b=uWay[k],c=uWay[k+1],d=uWay[min(k+2,e)];
  vec4 o=.5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u);o.w=mix(b.w,c.w,u);return o;
}
`
// seat: side, layer (0 needle, 1 sheath, 2 what is torn off it, 3 ribbons), number.
const shape=spine+`
varying float vOld,vPower,vLong;
vec3 surface(vec2 u){
  int s=int(seat.x);float l=seat.y,reach=l<.5?.20:l<1.5?.36:l<2.5?.60:.34+.26*trait.x,t=pow(u.y,1.5)*reach,a=u.x*6.28318;
  vec4 p=wayAt(s,t),q=wayAt(s,t+.012),head=wayAt(s,0.);
  float much=head.w;
  if(much<.01)return vec3(0.,-99.,0.);
  vec3 z=q.xyz-p.xyz;float fast=length(z);z=fast>1e-4?z/fast:vec3(1.,0.,0.);
  vec3 x=normalize(cross(z,vec3(.11,1.,.17))),y=cross(x,z);
  vOld=u.y;vLong=t*70.;vPower=much*mix(p.w,1.,.35);
  if(l>2.5){
    // Ribbons wound round it, tighter in front.
    float turn=trait.y*6.28318+t*(s==0?-19.:23.)-uT*(s==0?9.:0.),r=(1.6+5.2*sqrt(u.y))*(.55+.8*trait.z)*much;
    vec3 c=p.xyz+(x*cos(turn)+y*sin(turn))*r;
    if(s==1){float beat=floor(uT*31.+trait.w*9.)*.41;c+=((grit(vec3(u.y*4.,beat,trait.x*9.)).yzw-.5)*4.4+(grit(vec3(u.y*13.,beat,trait.y*9.)).yzw-.5)*1.5)*smoothstep(0.,.12,u.y);}
    else c+=(grit(vec3(c*.05+trait.x*9.)).xyz-.5)*5.*u.y;
    vec3 eye=eyePoint(),side=normalize(cross(z,eye-c)+1e-5);
    return c+side*(u.x-.5)*2.*max(.0016*distance(eye,c),(s==0?mix(.35,1.35,trait.w):.62)*pow(max(0.,sin(3.1416*(.05+.93*u.y))),.7));
  }
  float n=grit(vec3(cos(a)*1.1,sin(a)*1.1+l*3.,t*13.-uT*6.)).x-.5,n2=grit(vec3(cos(a)*3.1,sin(a)*3.1+l*5.,t*31.-uT*11.)).x-.5;
  float nose=l<.5?pow(clamp(u.y*4.5,0.,1.),.92):sqrt(clamp(u.y*5.,0.,1.)),tail=pow(1.-u.y,l<.5?1.5:l<1.5?.85:.55);
  float wide=(l<.5?.78:l<1.5?2.3:4.6)*nose*tail*(1.+(l<.5?.3:l<1.5?1.0:1.9)*n*sqrt(u.y)+(l<.5?0.:.55)*n2)*much;
  // The needle stands out before the rest.
  p.xyz-=z*(l<.5?10.5:l<1.5?4.6:1.8)*(1.-u.y)*(1.-u.y)*much;
  return p.xyz+(x*cos(a)+y*sin(a))*wide;
}
`
const paint=grit+both+`
uniform float uT;
varying float vOld,vPower,vLong;
vec4 paint(Hit h){
  bool storm=h.seat.x>.5;float l=h.seat.y,a=h.uv.x*6.28318,nv=abs(dot(h.normal,h.view)),v=vOld;
  if(l>2.5){
    float x=abs(h.uv.x*2.-1.),soft=pow(max(0.,1.-x*x),1.4),left=pow(1.-v,.9)*smoothstep(0.,.05,v);
    vec4 n=grit(vec3(vLong*.19-uT*2.,h.uv.x*1.1,h.trait.x*30.));float torn=smoothstep(.30,.62,n.x+.2*(1.-v));
    if(storm){float core=smoothstep(.42,.0,x);return vec4((mix(body2,glow2,.35)*soft*.8+vec3(.66,.92,1.3)*core*2.6)*left*vPower,min(1.,core*left*vPower));}
    return vec4(heated(.30+.80*soft*torn*(.4+.6*left))*soft*torn*left*vPower*1.7,.4*soft*torn*left*vPower);
  }
  float twist=a+vLong*.045*(storm?1.:-1.);
  vec4 n=grit(vec3(cos(twist)*1.3,sin(twist)*1.3+l*2.,vLong*.13-uT*7.)),m=grit(vec3(cos(twist)*3.4+n.x,sin(twist)*3.4,vLong*.34-uT*12.));
  float tear=smoothstep(.30+.22*v,.62+.16*v,.55*n.x+.45*m.x+.10-.18*v),edge=smoothstep(.02,.5,nv),p;
  // Not a bullet with a skin: threads of light that run back from one point.
  if(l<.5)p=pow(nv,1.35)*smoothstep(0.,.05,v)*(1.-v)*mix(.34+.95*smoothstep(.30,.68,.5*n.x+.5*m.x),1.35,pow(nv,5.));
  else p=tear*edge*smoothstep(.0,.10,v)*pow(1.-v,l<1.5?.8:1.2)*(l<1.5?1.:.62);
  p*=vPower;
  float hot=l<.5?1.45-.4*v:(l<1.5?1.02:.66)-.62*v+.75*(m.y-.5)+.35*(n.z-.5);
  vec3 col;
  if(storm){float thread=smoothstep(.09,.0,abs(m.z-.5));col=mix(mix(deep2*1.2,body2*1.05,smoothstep(.05,.5,hot)),vec3(.72,.95,1.30)*2.1,max(smoothstep(.55,1.2,hot),thread*.9));}
  else col=heated(hot)*1.35;
  return vec4(col*p,min(1.,p)*.75);
}
`
// Rings of air: seat side, number. trait.w when, in seconds after it lit itself.
const ring=spine+`
uniform vec2 uLit;
varying float vRing;
vec3 surface(vec2 u){
  int s=int(seat.x);float age=uT-(s==0?uLit.x:uLit.y)-trait.w;
  vRing=0.;
  if(age<0.||age>.75||uT>${f(last)})return vec3(0.,-99.,0.);
  // It stands where the shot was when it broke through.
  vec4 p=vec4(uRings0(int(seat.x),int(seat.y)),1.);vec3 z=vec3(s==0?1.:-1.,0.,0.),x=vec3(0.,1.,0.),y=vec3(0.,0.,1.);
  float a=u.x*6.28318,r=(4.+30.*(1.-exp(-age*4.2)))*(.8+.4*trait.x),n=grit(vec3(cos(a)*2.,sin(a)*2.,seat.y*3.+age*2.)).x-.5;
  vRing=(1.-age/.75)*(1.-age/.75);
  return p.xyz+(x*cos(a)+y*sin(a))*(r*(1.-.20*u.y)+2.4*n*u.y)-z*u.y*(3.+16.*age);
}
`
const ringPaint=grit+both+`
varying float vRing;
vec4 paint(Hit h){
  float a=h.uv.x*6.28318,v=h.uv.y;vec4 n=grit(vec3(cos(a)*4.,sin(a)*4.,v*2.+h.seat.y*7.)),m=grit(vec3(cos(a)*13.,sin(a)*13.,v*5.+n.x*2.));
  float p=vRing*smoothstep(0.,.05,v)*pow(1.-v,1.6)*(.25+.75*smoothstep(.35,.7,.5*n.x+.5*m.x));
  vec3 c=h.seat.x<.5?mix(heated(.92),vec3(1.),.25):mix(body2,vec3(1.),.45);
  return vec4(c*p*.95,p*.6);
}
`
const spark=spine+`
varying vec3 vLit;
vec4 mote(float x){
  int s=int(seat.x);float dt=(x-life)*5.,t=fract(uT*1.9+trait.x)*${f(REACH)}+dt;vec4 c=wayAt(s,t);
  float a=trait.w*6.28318+t*9.,r=.8+t*(9.+34.*trait.z*trait.z);
  vLit=vec3(c.w*pow(max(0.,1.-t/${f(REACH)}),1.3)*(.6+trait.y),seat.x,0.);
  return vec4(c.xyz+vec3(0.,cos(a)*r-3.*t*t,sin(a)*r),vLit.x>.01?.08+.22*trait.y*trait.y:0.);
}
`
const speck=`
uniform vec3 body,glow,body2,glow2;
varying vec3 vLit;
vec4 speck(vec2 q,float speed){
  float r=length(q);if(r>1.||vLit.x<.004)discard;
  float core=smoothstep(1.,.05,r)*vLit.x;
  return vec4((vLit.y<.5?mix(body,glow,.55)*2.6:mix(body2,glow2,.7)*2.2)*core,core*.4);
}
`
// Far off each is a star of its own colour, always as large in the picture.
const star=spine+`
varying float vFar;
varying vec2 vAt2;
vec3 surface(vec2 u){
  int s=int(seat.x);vec4 p=wayAt(s,0.);vec3 eye=eyePoint(),go=p.xyz-eye;float far=length(go);go/=far;
  vFar=smoothstep(105.,190.,far)*smoothstep(${f(last-6.6)},${f(last-5.4)},uT)*(1.-smoothstep(${f(last-.5)},${f(last-.25)},uT))*(.86+.14*sin(uT*31.+seat.x*2.));
  vec3 x=normalize(cross(go,vec3(0.,1.,0.))),y=cross(x,go);vAt2=(u-.5)*2.;
  if(vFar<.01)return vec3(0.,-99.,0.);
  // In front of the body, or its own breast would stand in the light.
  return p.xyz-go*18.+(x*vAt2.x+y*vAt2.y)*far*.15;
}
`
const starPaint=`
uniform vec3 body,glow,body2,glow2;
varying float vFar;
varying vec2 vAt2;
vec4 paint(Hit h){
  vec2 q=abs(vAt2);float r=length(q),rays=exp(-q.y*(17.+70.*q.x))*pow(max(0.,1.-q.x),2.)+.55*exp(-q.x*(22.+70.*q.y))*pow(max(0.,1.-q.y),3.),core=exp(-r*r*190.)*2.4+.34*pow(max(0.,1.-r),4.);
  vec3 c=h.seat.x<.5?mix(body,glow,.50):mix(body2,glow2,.45);
  float p=(rays*.9+core)*vFar*smoothstep(1.,.7,r);
  return vec4(mix(c,vec3(1.),smoothstep(.5,2.,core+rays))*p*1.7,min(1.,p));
}
`
const RINGS=[0,.17,.36]
export function lances(group,{roll,uniforms,detail}){
  const way={value:Array.from({length:POINTS*2},()=>new Vector4(0,-99,0,0))},places=[birdAt,dragonAt].flatMap((at,s)=>RINGS.map(t=>at(LIGHTS[s]+t+.02,new Vector3())))
  const own={...uniforms,uGrit:{value:gritTile()},uWay:way,uLit:{value:LIGHTS},uPlace:{value:places}},dice=()=>[roll.next(),roll.next(),roll.next(),roll.next()],p=new Vector3()
  const where=`uniform vec3 uPlace[${places.length}];\nvec3 uRings0(int s,int k){return uPlace[s*${RINGS.length}+k];}\n`,many=detail.pick(9,6,3)
  const parts=[
    surface(group,{name:'Shots of the last rush',columns:detail.pick(24,16,8),rows:detail.pick(96,56,26),closed:true,transparent:true,blending:AdditiveBlending,order:6.12,detail,uniforms:own,shape,paint,copies:copiesOf(6,i=>[[i%2,Math.floor(i/2),0,0],dice()])}),
    surface(group,{name:'Ribbons of the last rush',columns:2,rows:detail.pick(72,40,20),flat:true,transparent:true,blending:AdditiveBlending,order:6.14,detail,uniforms:own,shape,paint,copies:copiesOf(many*2,i=>[[i%2,3,i,0],dice()])}),
    surface(group,{name:'Rings of torn air',columns:detail.pick(72,48,28),rows:4,closed:true,transparent:true,blending:AdditiveBlending,order:6.05,detail,uniforms:own,shape:where+ring,paint:ringPaint,copies:copiesOf(places.length,i=>[[Math.floor(i/RINGS.length),i%RINGS.length,0,0],[roll.next(),roll.next(),roll.next(),RINGS[i%RINGS.length]]])}),
    surface(group,{name:'Two stars in the sky',columns:2,rows:2,flat:true,transparent:true,blending:AdditiveBlending,order:6.5,detail,uniforms:own,shape:star,paint:starPaint,copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])}),
    motes(group,{name:'Sparks of the last rush',uniforms:own,detail,mote:spark,speck,stretch:9,order:6.4,blending:AdditiveBlending,copies:copiesOf(detail.copies(320,60),i=>[[i%2,0,0,0],dice()])})]
  return T=>{
    const shown=T>last-6.6&&T<last+.03
    for(const o of parts)o.visible=shown
    if(!shown)return
    ;[birdAt,dragonAt].forEach((at,s)=>{const much=lanceOf(s,T);for(let k=0;k<POINTS;k++){const t=REACH*(k/(POINTS-1))**(1/.70);at(T-t,p);way.value[s*POINTS+k].set(p.x,p.y,p.z,Math.min(1,much*(k?eased(LIGHTS[s]-.25,LIGHTS[s]+.05,T-t):1)))}})
  }
}
