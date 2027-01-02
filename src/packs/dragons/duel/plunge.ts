import {AdditiveBlending,Vector3,Vector4} from 'three'
import {copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {windsAt} from './fall.js'
import {middle,on} from './flights.js'
import {DUEL,eased} from './score.js'

// What both tear along when they fall: fire, current and wet air are wound round
// them by their own turning and stay behind over them as one twisted tail, and
// before the lake the air under them is pressed to a glowing hood. The tail lies
// where they were, so it shows how they came and how fast.
const {locks:L,crash:C}=DUEL,POINTS=24,REACH=1.5,BEND=1.45,f=x=>x.toFixed(2)
const common=grit+`
uniform float uT;
// Where the middle of both was: place and how much was torn off there, and how
// far they had turned by then.
uniform vec4 uFell[${POINTS}];
uniform float uWind[${POINTS}];
vec4 fell(float t,out float wind){
  float x=${f(POINTS-1)}*pow(clamp(t/${f(REACH)},0.,1.),${f(1/BEND)}),i=min(floor(x),${f(POINTS-2)}),u=x-i;int k=int(i);
  vec4 a=uFell[max(k-1,0)],b=uFell[k],c=uFell[k+1],d=uFell[min(k+2,${POINTS-1})];
  wind=mix(uWind[k],uWind[k+1],u);
  vec4 o=.5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u);o.w=mix(b.w,c.w,u);return o;
}
`
// seat.x 0 burns, 1 is current, 2 is wet air.
const thread=common+`
varying float vOld,vPower,vLong;
vec3 blown(vec3 q){return (grit(q).xyz-.5)*2.;}
vec3 placed(float t){
  float wind;vec4 c=fell(t,wind);vPower=c.w;
  float r=mix(3.6,9.,trait.y)*(.5+.5*smoothstep(0.,.22,t))+t*mix(2.4,8.5,trait.z),a=-wind+trait.w*6.2832+t*(4.4-2.*trait.y);
  vec3 p=c.xyz+vec3(cos(a)*r,(trait.x-.5)*5.,sin(a)*r);
  return p+blown(vec3(p.x*.05+trait.x*20.,t*2.1-uT*.5,trait.y*30.))*(.6+3.2*t);
}
vec3 surface(vec2 u){
  float v=u.y,kind=seat.x,reach=${f(REACH)}*(kind<.5?.50+.45*trait.x:kind<1.5?.40+.35*trait.x:.62+.36*trait.x),t=reach*v;
  vec3 p=placed(t),q=placed(t+.03),eye=eyePoint();float power=vPower;
  // Current does not flow, it jumps to another place all the time.
  if(kind>.5&&kind<1.5){float beat=floor(uT*22.)*.41;p+=(grit(vec3(v*3.1,beat,trait.x*9.)).yzw-.5)*3.2+(grit(vec3(v*9.,beat,trait.y*9.)).yzw-.5)*1.1;}
  vec3 side=normalize(cross(q-p,eye-p)+1e-5);
  float full=pow(max(0.,sin(3.1416*(.03+.94*v))),.7),wide=(kind<.5?mix(.55,1.9,trait.x*trait.x)*(.5+1.1*v):kind<1.5?mix(.35,.75,trait.x):mix(1.3,3.8,trait.x*trait.x)*(.6+v))*full;
  wide=max(wide,.0014*distance(eye,p));
  vOld=v;vLong=t*9.+trait.y*31.;
  vPower=power*smoothstep(5.,15.,distance(eye,p))*smoothstep(0.,.07,v);
  return p+side*(u.x-.5)*2.*wide;
}
`
const threadPaint=grit+both+`
uniform float uT;
uniform vec4 uFlash;
uniform vec3 uTint;
varying float vOld,vPower,vLong;
vec4 paint(Hit h){
  if(vPower<.004)discard;
  float x=abs(h.uv.x*2.-1.),soft=pow(max(0.,1.-x*x),1.5),left=pow(1.-vOld,1.2);
  vec4 n=grit(vec3(vLong*.16-uT*1.1,h.uv.x*.8,h.trait.x*30.)),m=grit(vec3(vLong*.55-uT*2.3,h.uv.x*2.2+n.y,h.trait.y*30.));
  float torn=smoothstep(mix(.30,.50,vOld),mix(.52,.72,vOld),.55*n.x+.45*m.x);
  if(h.seat.x<.5){
    float hot=.18+.98*soft*mix(m.x,1.,.35)*(.35+.65*left)*(.4+.6*torn),a=vPower*soft*(.25+.75*torn)*left;
    return vec4(heated(hot)*a*1.9,a*.42);
  }
  if(h.seat.x<1.5){
    float core=smoothstep(.34,.0,x),on1=.35+.65*step(.42,fract(uT*13.+h.trait.x*7.)),a=vPower*left*on1;
    return vec4((mix(body2,glow2,.4)*soft*.9+vec3(.62,.90,1.30)*core*2.1)*a,a*core*.25);
  }
  vec3 l=uFlash.xyz-h.pos;float near=min(4.,8.*uFlash.w/(50.+dot(l,l))),a=soft*(.25+.75*torn)*vPower*left*.42;
  return vec4((vec3(.115,.138,.180)+uTint*near*.20)*a,a);
}
`
// Embers and sparks that were torn off and stay in the air.
const mote=common+`
varying vec3 vLit;
vec4 mote(float x){
  float T=uT+(x-life)*5.,t=fract(uT/${f(REACH)}+trait.x)*${f(REACH)}+(x-life)*5.,wind;
  vec4 c=fell(t,wind);
  float a=trait.w*6.2832-wind+t*3.,r=2.5+7.*trait.y+t*(3.+15.*trait.z);
  vLit=vec3(c.w*pow(max(0.,1.-t/${f(REACH)}),1.4)*(.4+.9*trait.y),seat.x,T);
  return vec4(c.xyz+vec3(cos(a)*r,(trait.z-.5)*7.+1.5*t,sin(a)*r)+(grit(vec3(trait.xy*9.,t*1.6)).xyz-.5)*4.*t,vLit.x>.01?.07+.17*trait.z*trait.z:0.);
}
`
const speck=`
uniform vec3 body,glow,body2,glow2;
varying vec3 vLit;
vec4 speck(vec2 q,float speed){
  float r=length(q);if(r>1.||vLit.x<.004)discard;
  float core=smoothstep(1.,.1,r)*vLit.x;
  return vec4((vLit.y<.5?mix(body,glow,.6)*2.2:mix(body2,glow2,.7)*1.8)*core,core*.4);
}
`
const hood=common+`
uniform float uHood;
varying float vSide;
vec3 surface(vec2 u){
  float wind;vec4 c=fell(0.,wind);
  if(uHood<.01)return vec3(0.,-99.,0.);
  float a=u.x*6.2832,v=u.y,n=grit(vec3(cos(a)*.8,sin(a)*.8,v*1.7+uT*4.)).x-.5,r=(12.5*sqrt(v)+2.6*n*v)*(.75+.25*uHood);
  vSide=cos(a+wind);
  return c.xyz+vec3(cos(a)*r,-9.+15.*pow(v,1.35)+2.4*n*v,sin(a)*r);
}
`
const hoodPaint=grit+both+`
uniform float uT,uHood;
varying float vSide;
vec4 paint(Hit h){
  float v=h.uv.y,a=h.uv.x*6.2832;
  // Air has no skin: it is drawn by what is torn along it.
  vec4 n=grit(vec3(cos(a)*1.5,sin(a)*1.5,v*2.1-uT*3.6)),m=grit(vec3(cos(a)*4.6+n.x,sin(a)*4.6,v*5.-uT*7.));
  float torn=smoothstep(.46,.74,.5*n.x+.5*m.x),p=uHood*smoothstep(1.,.30,v)*smoothstep(.02,.40,abs(dot(h.normal,h.view)))*(torn*(1.-.5*v)*.85+.30*exp(-v*12.)*(.4+.6*m.y));
  vec3 fire=heated(.30+.75*torn*(1.-v)+.25*exp(-v*9.)),cold=mix(body2,glow2,.35+.5*torn)*(.7+.9*torn)+vec3(.6,.85,1.25)*smoothstep(.07,.0,abs(m.z-.5))*(1.-v);
  return vec4(mix(fire,cold,smoothstep(-.35,.35,vSide))*p,min(1.,p)*.5);
}
`
export function plunge(group,{roll,uniforms,detail}){
  const at={value:Array.from({length:POINTS},()=>new Vector4())},wind={value:new Array(POINTS).fill(0)},hooded={value:0},own={...uniforms,uGrit:{value:gritTile()},uFell:at,uWind:wind,uHood:hooded},p=new Vector3(),q=new Vector3(),dice=()=>[roll.next(),roll.next(),roll.next(),roll.next()]
  // Golden shares again: of 21 strands 8 burn, 5 are current, 8 are air.
  const kindOf=i=>{const k=i%21;return k<8?0:k<13?1:2},many=detail.copies(63,21)
  const parts=[
    surface(group,{name:'Tail of the fall',columns:2,rows:detail.pick(52,34,18),flat:true,transparent:true,premultiplied:true,order:2.4,detail,uniforms:own,shape:thread,paint:threadPaint,copies:copiesOf(many,i=>[[kindOf(i),0,0,0],dice()])}),
    surface(group,{name:'Hood of pressed air',columns:detail.pick(48,30,18),rows:detail.pick(22,14,8),closed:true,transparent:true,blending:AdditiveBlending,order:6.05,detail,uniforms:own,shape:hood,paint:hoodPaint}),
    motes(group,{name:'Torn off in the fall',uniforms:own,detail,mote,speck,stretch:6,order:6.35,blending:AdditiveBlending,copies:copiesOf(detail.copies(420,70),i=>[[i%5<3?0:1,0,0,0],dice()])})]
  // How much is torn off: nothing where they hang under the clouds.
  const torn=T=>eased(9,26,middle(T+.03,p).sub(middle(T-.03,q)).length()/.06)*on([[L+2.5,C,1.2,.1]],T)
  return T=>{
    const shown=T>L-.5&&T<C+REACH
    for(const o of parts)o.visible=shown
    if(!shown)return
    hooded.value=on([[C-.62,C-.02,.75,.05]],T)
    for(let k=0;k<POINTS;k++){const t=T-REACH*(k/(POINTS-1))**BEND,much=torn(t);middle(Math.min(t,C+.1),p);at.value[k].set(p.x,p.y,p.z,much);wind.value[k]=windsAt(t)}
  }
}
