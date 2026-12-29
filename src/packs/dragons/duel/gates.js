import {copiesOf,surface,tornFire} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {BEAT,DUEL,PITCH,RINGS,eased,struck} from './score.js'

// What opens inside the great wheels: two throats that go deep behind them. In
// the left one a fire turns, in the right one the cloud of the storm that is
// sucked in from the sky. Out of them come the two that are called.
const {meets,hushes,bird,dragon,rushes}=DUEL
const WIDE=RINGS[3].radius-RINGS[3].wide*.42,DEEP=19,f=x=>x.toFixed(3)
// How far a throat is open. It first draws all light in and closes, then it is
// torn open in one blow.
export const openOf=(storm,T)=>{
  const at=storm?dragon:bird,u=T-(storm?bird+.12:bird-.02),draws=.34*eased(meets+BEAT,hushes-.2,T)*(1-eased(hushes-.1,hushes+.22,T))
  // The cloud is seen turning for a bar before the dragon breaks through it.
  const grown=u<=0?0:storm?.72*(1-Math.exp(-u*2.6))+.30*(T>at?1-Math.exp(-(T-at)*9)*Math.cos((T-at)*16):0):1-Math.exp(-u*6.5)*Math.cos(u*11)
  return Math.max(draws,grown*(1-eased(rushes-1.6,rushes+.6,T)))
}
const throat=grit+`
uniform float uT;
uniform vec2 uOpen;
uniform vec4 uGate[2];
varying vec3 vIn;
varying float vHere;
vec3 surface(vec2 u){
  int s=int(seat.x);
  float open=s==0?uOpen.x:uOpen.y,a=u.x*6.2832,d=pow(u.y,1.35),turn=(s==0?1.:-1.);
  vHere=open;
  if(open<.01)return vec3(0.,-60.,0.);
  // It turns as one piece: a screw that winds up by itself becomes stripes.
  // A bell that narrows to a throat and hangs down a little at its end.
  float r=mix(${f(WIDE)},1.6,pow(u.y,.62))*min(1.06,open),w=a+turn*(d*3.4-uT*1.55);
  vec4 g=grit(vec3(cos(w)*1.5,sin(w)*1.5,d*3.2-uT*.5+float(s)*9.)),h=grit(vec3(cos(w)*4.,sin(w)*4.,d*8.-uT*1.1+float(s)*5.));
  r*=1.+smoothstep(.02,.16,u.y)*((s==0?.22:.34)*(g.x-.5)+(s==0?.12:.17)*(h.x-.5));
  vIn=vec3(w,d,r);
  return uGate[s].xyz+vec3(cos(a)*r,sin(a)*r,-d*${f(DEEP)}*mix(.35,1.,min(1.,open)));
}
`
const walls=grit+`
uniform float uT;
uniform vec4 uFlash;
uniform vec2 uHeat;
uniform vec4 uGate[2];
uniform vec3 deep,body,glow,deep2,body2,glow2;
varying vec3 vIn;
varying float vHere;
vec4 paint(Hit h){
  bool storm=h.seat.x>.5;
  float d=vIn.y,w=vIn.x,heat=storm?uHeat.y:uHeat.x;
  vec2 round1=vec2(cos(w),sin(w));
  // Streaks that are drawn in: long into the depth, so they turn as a screw.
  float run=d*5.5+uT*(storm?1.3:2.6);
  vec4 a=grit(vec3(round1*2.6,run*.16)),b=grit(vec3(round1*6.5+(a.xy-.5)*3.6,run*.26+a.z*1.2)),c=grit(vec3(round1*15.+(b.xy-.5)*4.2,run*.46+b.z*1.4)),e=grit(vec3(round1*34.+(c.xy-.5)*4.,run*.85+c.z*1.4));
  float fold=.46*a.x+.30*b.x+.16*c.x+.08*e.x,crease=smoothstep(.62,.36,fold),rim=smoothstep(.0,.07,h.uv.y);
  vec3 n=h.normal,toDeep=normalize(uGate[int(h.seat.x)].xyz+vec3(0.,1.,-${f(DEEP)}*.75)-h.pos);
  vec3 col;
  float cover=1.;
  if(storm){
    // Black cloud in rolls, lit by the lightning at its bottom and by its own.
    float lit=max(0.,.25+.75*dot(n,toDeep)),beat=floor(uT*13.),far=grit(vec3(beat*.37,2.,5.)).x,flick=smoothstep(.55,.9,far)*1.6+.35;
    col=mix(vec3(.012,.017,.027),vec3(.120,.150,.205),smoothstep(.34,.70,fold));
    col*=.45+1.25*lit;
    col+=mix(body2,glow2,.35)*(lit*lit*(.12+.9*crease)*exp(-(1.-d)*1.7)*flick*2.6+.055*crease)*(.6+heat);
    // Threads of current that crawl round the wall.
    float j=grit(vec3(round1*3.+b.xy*.5,d*4.+beat*.41)).y,t1=smoothstep(.030,.004,abs(j-.5))*smoothstep(.5,.8,grit(vec3(round1*1.3,beat*.7)).x);
    col+=mix(body2,glow2,.7)*t1*(1.+2.5*heat);
    col+=glow2*.9*exp(-pow((1.-d)*7.,2.))*flick*(.3+heat);
  }else{
    // Fire that turns: white in the depth, red folds, soot on the backs.
    float vein=1.-abs(2.*b.w-1.),hot=(.16+.62*crease+.34*vein*vein+.62*(c.y-.5)+.55*(e.y-.5))*(.40+.80*pow(d,.6))*(.70+.42*heat);
    vec3 fire=mix(vec3(.010,.005,.004),deep*.8+vec3(.16,.012,.0),smoothstep(.10,.34,hot));
    fire=mix(fire,body*1.15,smoothstep(.34,.62,hot));
    fire=mix(fire,glow*1.6,smoothstep(.62,.98,hot));
    fire=mix(fire,mix(glow,vec3(1.),.5)*2.4,smoothstep(1.02,1.5,hot));
    col=fire;
  }
  col+=(storm?mix(body2,glow2,.5):mix(body,glow,.4))*uFlash.w*.010*crease;
  // At its mouth it frays into rags instead of ending in a circle.
  float edge=h.uv.y*9.+1.1*(b.x-.5)+.9*(c.x-.5);
  cover=smoothstep(.05,.75,edge)*smoothstep(0.,.10,vHere);
  // Seen from behind it is no funnel of cloth: smoke covers its back, and it is
  // torn away long before its end. Seen from the front it stays whole.
  float back=smoothstep(-.05,.30,dot(normalize(vec3(normalize(h.pos.xy-uGate[int(h.seat.x)].xy),-.45)),normalize(cameraPosition-h.pos)));
  float far1=d+.62*(a.x-.5)+.42*(b.x-.5)+.22*(c.x-.5);
  col=mix(col,(storm?vec3(.020,.026,.038):vec3(.020,.015,.013))*(.6+1.2*fold)+col*.55*smoothstep(.50,.34,fold),back*.82);
  vec3 stands=normalize(cameraPosition-uGate[int(h.seat.x)].xyz);
  float aside=max(back,1.-smoothstep(.45,.80,stands.z));
  cover*=1.-smoothstep(mix(.90,.14,aside),mix(1.02,.42,aside),far1)*mix(step(.8,d),1.,aside);
  return vec4(col,cover);
}
`
// Tongues on the rim of the wheel of fire. When the bird comes they are thrown
// out at the lens, later they lick round it. seat: angle, start, layer, number.
const lick=grit+`
uniform float life,uT;
uniform vec4 uGate[2];
uniform vec2 uOpen;
vec3 wayOf(float v){
  float s=uT-${f(bird)},born=exp(-max(0.,s)*1.7)*step(0.,s),a=seat.x+uT*.55+v*(.55+.35*trait.x)*(1.-.6*born),r=${f(WIDE)}*min(1.05,uOpen.x)*(1.-.10*seat.z)-v*(1.4+1.8*trait.y)*(1.-born)+born*v*(2.+3.*trait.x);
  return uGate[0].xyz+vec3(cos(a)*r,sin(a)*r+v*v*1.3,(.6+1.6*trait.z)*v+born*v*(9.+9.*trait.y))+wander(uT*.8-v*.7+trait.y*9.,seat.w*5.)*(.35+.9*born)*v;
}
float girthOf(float v){float s=uT-${f(bird)},born=exp(-max(0.,s)*1.7)*step(0.,s);return (.55+.55*trait.z+.9*born)*(.7+.5*v);}
`
const lickPower=`uniform float life,pattern,uT;
uniform vec2 uOpen;
float powerOf(vec4 seat,vec4 trait,float v){
  float s=uT-${f(bird)};
  if(uOpen.x<.25||s<0.)return 0.;
  warm=.22*exp(-s*1.4)-.05;
  return smoothstep(.25,.7,uOpen.x)*(.72+.28*sin(uT*9.+seat.w*3.))*(1.-.35*v);
}
`
export function castGates(group,{roll,uniforms,detail,sides=[0,1]}){
  const own={...uniforms,uGrit:{value:gritTile()},uOpen:{value:[0,0]},uHeat:{value:[0,0]},uGate:uniforms.uMouth}
  surface(group,{name:'Throats of the wheels',columns:detail.pick(88,56,32),rows:detail.pick(64,40,22),closed:true,transparent:true,order:1.5,uniforms:own,detail,shape:throat,paint:walls,copies:copiesOf(sides.length,i=>[[sides[i],0,0,0],[roll.next(),0,0,0]])})
  if(sides.includes(0))tornFire(group,{name:'Tongues on the wheel of fire',uniforms:own,detail,way:lick,power:lickPower,long:2.4,run:44,torn:1.1,soot:.8,order:4,
    rows:Array.from({length:detail.pick(54,34,18)},(_,i)=>[[i*2.39996,0,i%3,i+1],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  return T=>{
    own.uOpen.value[0]=sides.includes(0)?openOf(0,T):0;own.uOpen.value[1]=sides.includes(1)?openOf(1,T):0
    own.uHeat.value[0]=.35+1.4*struck(bird,.55,T);own.uHeat.value[1]=.30+1.6*struck(dragon,.5,T)+.5*struck(bird+.12,.5,T)
  }
}
