import {Vector4} from 'three'
import {copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'

// Whatever strikes the lake throws it up: a column that shoots out of the
// water, opens into a torn crown and falls back as spray. Where fire strikes it
// burns, where the storm strikes it is lit from inside. A whole row of them,
// one after the other, is the line a needle has drawn. kind: 0 fire, 1 storm, 2
// plain water. The last two slots stand where something strikes the water right
// now and go along with it.
const LISTED=34,SLOTS=36
const common=grit+`
uniform float uT;
// Place and second, height, width, kind and how long it lasts.
uniform vec4 uAt[${SLOTS}],uHow[${SLOTS}];
float topOf(float x){return (1.-exp(-8.*x))*(1.-x*x)*1.18;}
`
const shape=common+`
varying vec2 vWay;
varying float vAge,vKind,vRough,vTall;
vec3 surface(vec2 u){
  int k=int(seat.x);
  vec4 at=uAt[k],how=uHow[k];
  float x=how.w<0.?-how.w:(uT-at.w)/how.w,l=seat.y,a=u.x*6.2832,v=u.y;
  if(x<=0.||x>=1.||how.x<=0.)return vec3(0.,-99.,0.);
  vAge=x;vKind=how.z;vTall=how.x;
  vec4 g=grit(vec3(cos(a)*.9+at.x,sin(a)*.9+at.z,v*1.6-x*2.6+l*3.)),h=grit(vec3(cos(a)*2.6,sin(a)*2.6+at.x,v*3.8-x*5.+l));
  vRough=.6*g.x+.4*h.x;vWay=vec2(v,l);
  // The inner jet is thin and highest, the crown wide, low and open.
  float tall=how.x*topOf(x)*(l<.5?1.:l<1.5?.62:.34)*(.72+.56*g.y),wide=how.y*(l<.5?.42:l<1.5?.85:1.25);
  float r=wide*(.42+.58*min(1.,x*5.)+x*.75)*(1.-.62*v*(l<.5?1.:.35)+(l<.5?0.:1.05*v*v*(.4+x*1.5)))*(.62+.80*vRough);
  vec3 p=vec3(at.x,0.,at.z)+vec3(cos(a)*r,v*tall,sin(a)*r);
  p.xz+=(g.zw-.5)*v*wide*.9;
  return p;
}
`
const paint=common+both+`
uniform vec4 uFlash;
uniform vec3 uTint;
varying vec2 vWay;
varying float vAge,vKind,vRough,vTall;
vec4 paint(Hit h){
  float v=vWay.x,a=h.uv.x*6.2832,nv=abs(dot(h.normal,h.view));
  vec4 g=grit(vec3(cos(a)*2.1,sin(a)*2.1,v*3.4-vAge*7.)+h.seat.xyz),m=grit(vec3(cos(a)*5.3+g.x,sin(a)*5.3,v*9.-vAge*13.)),e=grit(vec3(cos(a)*12.,sin(a)*12.+m.x,v*21.-vAge*20.));
  float body1=.5*g.x+.3*m.x+.2*e.x,torn=smoothstep(.28+.42*v*v+.50*vAge*vAge,.40+.42*v*v+.50*vAge*vAge,body1+.12*(1.-v));
  // The higher one is, the further it has to stand from the lens: sheets of water across the picture hide the fight.
  float p=torn*smoothstep(0.,.5,nv)*(1.-vAge*vAge)*smoothstep(max(4.,.42*vTall),max(15.,1.05*vTall),distance(cameraPosition,h.pos));
  if(p<.01)discard;
  float thick=smoothstep(.35,.7,body1),up=max(0.,dot(h.normal,normalize(vec3(-.42,.82,.38))));
  vec3 l=uFlash.xyz-h.pos;float near=uFlash.w*9./(30.+dot(l,l));
  vec3 water=mix(vec3(.020,.028,.040),vec3(.20,.25,.32),(.25+.75*up)*(.35+.65*thick))+uTint*near*(.10+.30*thick+.35*(1.-nv));
  if(vKind<.5){
    float hot=1.10-.95*body1-1.05*vAge+.22*(1.-v)+.30*nv*(1.-body1);
    vec3 smoke=mix(vec3(.007,.006,.007),vec3(.060,.050,.048),up*thick);
    return vec4(mix(smoke,heated(hot),smoothstep(.15,.55,hot)),p);
  }
  if(vKind<1.5){
    float beat=floor(uT*21.),j=grit(h.pos*.5+vec3(beat*.37,beat*.11,0.)).x,thread=smoothstep(.06,.0,abs(j-.5)),in1=exp(-vAge*4.5)*(1.-.6*v);
    water+=mix(deep2,body2,.7)*in1*(.5+1.7*(1.-thick))+vec3(.62,.90,1.3)*(thread*1.6+pow(nv,3.)*1.1)*in1;
  }
  return vec4(water,p*.94);
}
`
const drop=common+`
varying vec2 vLit;
varying float vKind;
vec4 mote(float x){
  int k=int(seat.x);
  vec4 at=uAt[k],how=uHow[k];
  float t=uT+(x-life)*5.-at.w-.05*seat.z,lasts=abs(how.w)*1.25;
  // Where it goes on striking the spray never ends.
  if(how.w<0.){lasts=.9;t=t<0.?t:mod(t+seat.z*.9,.9);}
  vLit=vec2(0.);vKind=how.z;
  if(t<0.||t>lasts||how.x<=0.)return vec4(0.);
  float a=trait.x*6.2832,up=sqrt(how.x)*(2.2+3.1*trait.y),out1=how.y*(.5+2.2*trait.z*trait.z);
  vec3 p=vec3(at.x+cos(a)*(how.y*.4+out1*t),up*t-(vKind<.5?1.2:7.2)*t*t,at.z+sin(a)*(how.y*.4+out1*t));
  if(p.y<0.)return vec4(0.);
  vLit=vec2((1.-t/lasts)*(.4+.6*trait.w),t);
  return vec4(p,(.06+.13*trait.w*trait.w)*(.6+how.y*.16));
}
`
const dropPaint=`
uniform vec3 body,glow,body2,glow2;
varying vec2 vLit;
varying float vKind;
vec4 speck(vec2 q,float speed){
  float r=length(q);if(r>1.||vLit.x<=.004)discard;
  float core=smoothstep(1.,.1,r);
  vec3 c=vKind<.5?mix(body,glow,.55)*1.8:mix(vec3(.30,.36,.44),mix(body2,glow2,.6)*1.3,vKind<1.5?exp(-vLit.y*2.4):0.);
  return vec4(c*core*vLit.x,core*vLit.x*(vKind<.5?.35:.6));
}
`
// list: [{t, x, z, high, wide, kind, lasts}] in their order.
export function columns(group,{roll,uniforms,detail,list}){
  const at={value:Array.from({length:SLOTS},()=>new Vector4())},how={value:Array.from({length:SLOTS},()=>new Vector4())},own={...uniforms,uGrit:{value:gritTile()},uAt:at,uHow:how}
  surface(group,{name:'Columns out of the lake',columns:detail.pick(20,13,8),rows:detail.pick(20,12,7),closed:true,transparent:true,order:4.2,detail,uniforms:own,shape,paint,copies:copiesOf(SLOTS*3,i=>[[i%SLOTS,Math.floor(i/SLOTS),0,0],[0,0,0,0]])})
  motes(group,{name:'Spray of the columns',uniforms:own,detail,mote:drop,speck:dropPaint,stretch:4,order:6.3,copies:copiesOf(SLOTS*detail.copies(26,6),i=>[[i%SLOTS,0,roll.next(),0],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  const long=Math.max(...list.map(c=>c.lasts*1.3))
  let first=0
  // now: [{x, z, high, wide, kind, since}], at most two.
  return (T,now=[])=>{
    if(first&&list[first-1].t>T-long)first=0
    while(first<list.length&&list[first].t<T-long)first++
    // Each keeps its place for as long as it lasts: number for number.
    for(const v of how.value)v.set(0,0,0,0)
    for(const v of at.value)v.set(0,0,0,0)
    for(let i=first;i<list.length&&list[i].t<=T;i++){const c=list[i],k=i%LISTED;at.value[k].set(c.x,0,c.z,c.t);how.value[k].set(c.high,c.wide,c.kind,c.lasts)}
    now.slice(0,2).forEach((c,i)=>{at.value[LISTED+i].set(c.x,0,c.z,c.since);how.value[LISTED+i].set(c.high,c.wide,c.kind,-.15-.04*Math.sin(T*37))})
  }
}
