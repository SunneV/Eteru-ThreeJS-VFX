import {AdditiveBlending,Vector2,Vector3,Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {birdAt,birdGrown,dragonAt,dragonGrown} from './flights.js'
import {speedOf} from './course.js'
import {hides} from './hidden.js'
import {eased} from './score.js'

// Who is fast enough is a shot: the air in front of it is pressed to a glowing
// hood, its power is torn back along its sides, and a line stays in the sky
// where it was, so a chain of blows writes a sign over the lake.
const POINTS=26,REACH=1.9
const shape=grit+`
uniform float uT;
// Where it was: place and how much of a shot it was then.
uniform vec4 uSpine[${POINTS*2}];
uniform vec2 uBig;
varying float vOld,vPower,vLong;
vec4 spine(int s,float t){
  float x=${(POINTS-1).toFixed(1)}*pow(clamp(t/${REACH.toFixed(2)},0.,1.),.62),i=min(floor(x),${(POINTS-2).toFixed(1)});int k=s*${POINTS}+int(i),e=(s+1)*${POINTS}-1;float f=x-i;
  // A curve through the places, not a line from one to the next: it has no corners.
  vec4 a=uSpine[max(k-1,s*${POINTS})],b=uSpine[k],c=uSpine[k+1],d=uSpine[min(k+2,e)];
  vec4 o=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);o.w=mix(b.w,c.w,f);return o;
}
vec3 surface(vec2 u){
  int s=int(seat.x);
  float l=seat.y,big1=s==0?uBig.x:uBig.y,reach=l<.5?${REACH.toFixed(2)}:l<1.5?.46:.30,t=u.y*u.y*reach,a=u.x*6.2832;
  vec4 p=spine(s,t),q=spine(s,t+.03);
  vec3 z=p.xyz-spine(s,max(0.,t-.012)).xyz-(q.xyz-p.xyz);
  z=q.xyz-p.xyz;float fast=length(z);z=fast>1e-3?z/fast:vec3(0.,0.,1.);
  vOld=t/reach;vPower=p.w;vLong=t*60.;
  if(l>.5&&max(spine(s,0.).w,max(spine(s,reach*.5).w,spine(s,reach).w))<.02)return vec3(0.,-99.,0.);
  vec3 x=normalize(cross(z,vec3(.13,1.,.2))),y=cross(x,z);
  float n1=grit(vec3(cos(a)*.9,sin(a)*.9+l*3.,t*7.-uT*5.+float(s)*3.)).x-.5;
  float wide;
  if(l<.5){
    // The line thins out and trembles as it grows old.
    wide=(.09+.62*exp(-t*2.1))*smoothstep(0.,.07,t)*(.55+.9*grit(vec3(t*3.1-uT*.7,float(s)*3.,.4)).x)*big1;
    p.xyz+=(grit(vec3(p.xyz*.09+uT*.05)).xyz-.5)*2.6*smoothstep(.2,1.7,t);
    // Behind the dragon the air stays charged: its line is a bolt that jumps.
    if(s==1){float beat=floor(uT*24.)*.37;p.xyz+=((grit(vec3(t*3.4,beat,.2)).yzw-.5)*3.4+(grit(vec3(t*9.5,beat,.7)).yzw-.5)*1.1)*smoothstep(.0,.22,t)*big1;wide=max(wide*.20,.0022*distance(eyePoint(),p.xyz));}
    // Whoever looks after her sees no pole that comes out of the lens.
    float near1=distance(eyePoint(),p.xyz);wide=min(wide,.013*near1);
  }else{
    float nose=sqrt(clamp(u.y*(l<1.5?4.2:3.),0.,1.)),tail=pow(1.-u.y,l<1.5?.8:1.3);
    wide=(l<1.5?2.5:3.3)*nose*mix(.16,1.,tail)*(1.+n1*mix(.35,1.5,u.y))*big1*p.w;
    p.xyz-=z*(l<1.5?3.4:5.2)*(1.-u.y)*(1.-u.y)*big1*p.w;
  }
  // The line that stays in the sky would be a flat band right before the lens.
  vPower*=l<.5?smoothstep(13.,42.,distance(eyePoint(),p.xyz)):smoothstep(6.,20.,distance(eyePoint(),p.xyz));
  return p.xyz+(x*cos(a)+y*sin(a))*wide;
}
`
const paint=grit+both+`
uniform float uT;
varying float vOld,vPower,vLong;
vec4 paint(Hit h){
  bool storm=h.seat.x>.5;
  float l=h.seat.y,nv=abs(dot(h.normal,h.view)),a=h.uv.x*6.2832,p;
  vec3 col;
  if(l<.5){
    float left=pow(max(0.,1.-vOld),1.6)*smoothstep(.03,.4,vPower);
    // Not a tube but a bundle of threads: they part from each other as they
    // cool, and only the hot one in the middle holds together.
    float swing=a+vLong*.035;
    vec4 n=grit(vec3(cos(swing)*1.1,sin(swing)*1.1,vLong*.045-uT*1.2)),k=grit(vec3(cos(swing)*2.7+n.y,sin(swing)*2.7,vLong*.15-uT*2.6));
    float torn=smoothstep(mix(.34,.54,vOld),mix(.60,.78,vOld),.5*n.x+.5*k.x);
    p=left*(torn*pow(nv,1.5)*1.15+(storm?.95:.42)*left*pow(nv,6.)*smoothstep(.22,.55,k.z));
    col=storm?mix(body2,glow2,.35+.65*left)*(1.1+1.6*left*left)*(.7+.6*step(.5,fract(uT*19.+vOld*7.))):heated(min(.22+.80*left,.34+.62*p));
    return vec4(col*p,min(1.,p)*.6);
  }
  float twist=a+vLong*.05*(storm?1.:-1.);
  vec4 n=grit(vec3(cos(twist)*1.2,sin(twist)*1.2+l*2.,vLong*.10-uT*4.5)),m=grit(vec3(cos(twist)*3.1+n.x,sin(twist)*3.1,vLong*.27-uT*8.));
  float tear=smoothstep(.43,.70,.5*n.x+.5*m.x+.13-.34*h.uv.y),rim=pow(max(0.,1.-nv),l<1.5?1.2:2.2);
  // It dies away towards its own outline, or it would be a tube of glass.
  float edge=smoothstep(.04,.55,nv);
  if(l<1.5)p=tear*edge*smoothstep(.03,.26,h.uv.y)*(1.-h.uv.y);
  else p=edge*(1.-.7*nv)*smoothstep(.01,.17,h.uv.y)*smoothstep(.60,.04,h.uv.y)*smoothstep(.40,.72,.5*n.y+.5*m.x+.16*(1.-h.uv.y*2.))*.58; // licks of pressed air
  p*=vPower;
  float hot=(1.-h.uv.y)*.95+.45*(m.y-.5)+.35*rim;
  if(storm){float thread=smoothstep(.10,.0,abs(m.z-.5));col=mix(mix(deep2*1.3,body2,smoothstep(.1,.6,hot)),vec3(.62,.90,1.30)*1.7,max(smoothstep(.55,1.15,hot),thread*.8));}
  else col=heated(min(.24+.95*hot,.46+.80*p)); // thin fire is red: thin yellow before a blue sky looks like olive glass
  return vec4(col*p,min(1.,p)*.7);
}
`
export function streaks(group,{uniforms,detail}){
  const spine={value:Array.from({length:POINTS*2},()=>new Vector4())},big={value:new Vector2(1,1)},v=new Vector3()
  // The line behind the dragon is a bolt: a film draws it once, sharp, and does not smear it.
  for(const [name,seats] of [['Shots of fire and storm',[[0,0],[0,1],[1,1],[0,2],[1,2]]],['Lightning behind the dragon',[[1,0]]]] as const)
    hides(surface(group,{name,columns:detail.pick(22,14,8),rows:detail.pick(170,84,36),closed:true,transparent:true,blending:AdditiveBlending,order:6.1,detail,uniforms:{...uniforms,uGrit:{value:gritTile()},uSpine:spine,uBig:big},shape,paint,copies:copiesOf(seats.length,i=>[[...seats[i],0,0],[0,0,0,0]])}),uniforms)
  // alive(s, T): how much of it there is to be seen.
  return (T,alive)=>{
    big.value.x=birdGrown(T);big.value.y=dragonGrown(T)
    ;[birdAt,dragonAt].forEach((at,s)=>{for(let k=0;k<POINTS;k++){const t=T-REACH*(k/(POINTS-1))**(1/.62);at(t,v);spine.value[s*POINTS+k].set(v.x,v.y,v.z,eased(34,82,speedOf(at,t))*alive(s,t))}})
  }
}
