import {copiesOf,surface} from '../../core/formKit/index.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {rigged} from './body.js'
import {HZ,JOINTS,ROWS} from './flight.js'
import {light} from './light.js'
import {boneOf} from './rig.js'
import {STOPS} from './shock.js'
import {STORM} from './timing.js'

// What it drags through the air: the cloud it was born in and does not get rid
// of, and the vapour its wings press out of the wet air when they carry hard or
// fall fast. A strand hangs with its foot on the body and lies where the body
// was: its end is the oldest. So a turn in the fall winds it into a screw. What
// is left behind stands still in the air, spreads and is eaten up.
// seat: which joint (wing 0, 1; 2 the body), number of the joint or how far
// back on the body, how many seconds it lasts, number. trait: around, how far
// out, width, its own share.
const {leaves,falls,opens,brakes,spent,lands,leaps}=STORM,n=x=>x.toFixed(2)
// When it drags a cloud along, in seconds of its own clock. born: until when the
// cloud winds itself round it, stops: when it stops dead, flung(t): how much of
// what was torn off then flies on past it, gives(t): how much is torn off, seat
// x below 1.5 the wings, 2 the body. A story of its own brings its own.
const tears={born:[1.5,2.6],stops:STOPS,
  flung:`smoothstep(${n(falls+.5)},${n(opens-.25)},t)*(1.-smoothstep(${n(opens+.12)},${n(opens+.34)},t))*exp(-max(0.,${n(opens+.1)}-t)*3.2)`,
  gives:`float out1=smoothstep(${n(leaves-.5)},${n(leaves+.05)},t)*(1.-smoothstep(${n(leaves+1.1)},${n(leaves+2.6)},t)),fall=smoothstep(${n(falls+.1)},${n(falls+.8)},t)*(1.-smoothstep(${n(brakes-.5)},${n(brakes+.2)},t));
  float open=smoothstep(${n(opens-.05)},${n(opens+.12)},t)*(1.-smoothstep(${n(opens+.5)},${n(brakes)},t)),dive=smoothstep(${n(spent+.6)},${n(spent+1.0)},t)*(1.-smoothstep(${n(lands-.15)},${n(lands)},t)),away=smoothstep(${n(leaps+.3)},${n(leaps+.9)},t);
  return seat.x<1.5?.16*out1+.20*fall+.08*away:.62*out1+.50*fall+.16*dive+.30*away;`}
const shapeOf=({born,stops,flung,gives})=>rigged+`
uniform float uT;
varying float vPower,vThen;
varying vec3 vSide,vUp;
vec4 then(int row,float f){int i=int(f);return mix(texelFetch(uPose,ivec2(i,row),0),texelFetch(uPose,ivec2(i+1,row),0),f-float(i));}
// How much of what was torn off at a moment flies on past the dragon.
float flung(float t){return ${flung};}
vec3 placeAt(float t,float old){
  float f=clamp(t,0.,uT)*${HZ.toFixed(1)};
  vec3 p,far=vec3(cos(trait.x),sin(trait.x),0.)*trait.y;
  if(seat.x<1.5)p=then(${ROWS}+int(seat.x)*${JOINTS}+int(seat.y),f).xyz;
  else{int b=seat.y<.5?${boneOf.chest}:${boneOf.hips};p=turned(normalize(then(b*2,f)),far)+then(b*2+1,f).xyz;}
  // Before it is born the cloud winds itself around it and goes into it.
  float born=1.-smoothstep(${n(born[0])},${n(born[1])},uT),turn=seat.w*2.4+old*2.3+uT*1.1;
  // It goes round behind it: before its chest it would only make it look like glass.
  p+=born*vec3(cos(turn)*(2.1+2.6*old),.9*sin(seat.w*5.)+(old-.6)*1.4*sin(seat.w*3.),(sin(turn)*(1.2+2.6*old)-2.1)*1.4);
  // What it dragged down has its speed. It stops, the cloud does not: it shoots
  // past, is pressed flat by the wings and splashes out on all sides.
  float after=uT-${n(stops-.05)},fell=flung(t);
  if(after>0.&&fell>0.){
    int row=seat.x<1.5?${ROWS}+int(seat.x)*${JOINTS}+int(seat.y):(seat.y<.5?${boneOf.chest}:${boneOf.hips})*2+1;
    float a=seat.w*2.399;
    vec3 way=(then(row,f)-then(row,max(0.,f-3.))).xyz*${(HZ/3).toFixed(1)},wide1=vec3(cos(a),.22*sin(seat.w*5.),sin(a));
    p+=fell*(way*.95*(1.-exp(-after*6.))/6.+wide1*(9.+15.*fract(seat.w*3.7))*(1.-exp(-after*6.5)));
  }
  // The air it was torn from turns over on its own.
  vec3 w=grit(p*.11+vec3(seat.w*.7,uT*.10,0.)).xyz-.5;
  return p+w*(1.1+2.6*old)*min(1.,old*2.2)+vec3(.5,-.25,.2)*old;
}
// How much is torn off at a moment.
float gives(float t){
  ${gives}
}
vec3 sideAt(vec3 p,vec3 a,vec3 b){
  vec3 eye=normalize(eyePoint()-p),side=cross(normalize(b-a+1e-5),eye);
  return normalize(side+cross(vec3(0.,1.,0.),eye)*max(0.,.3-length(side))+1e-5);
}
vec3 surface(vec2 u){
  float lasts=seat.z,old=u.y*lasts,t=uT-old,e=.02*lasts,born=1.-smoothstep(${n(born[0]+.2)},${n(born[1]+.1)},uT);
  vThen=t;
  vPower=max(t<.05?0.:gives(t),seat.x>1.5?.42*born:0.)*trait.w*mix(smoothstep(.02,seat.x<1.5?.10:.34,u.y),smoothstep(.10,.38,u.y),born)*pow(1.-u.y,.8);
  float after=uT-${n(stops-.05)},spread=after>0.?flung(t)*smoothstep(0.,.16,after):0.;
  vPower*=1.-.5*spread;
  vec3 p=placeAt(t,old),a=placeAt(t-e,old+e),b=placeAt(t+e,max(0.,old-e)),side=sideAt(p,a,b);
  vSide=side;vUp=normalize(eyePoint()-p);
  float wide=trait.z*(seat.x<1.5?.45+1.7*sqrt(old):.9+2.5*sqrt(old))*(1.+.7*spread);
  // In a tight bend it is no wider than the bend, or it would fold over itself.
  float bend=length(sideAt(b,p,placeAt(t+2.*e,max(0.,old-2.*e)))-sideAt(a,placeAt(t-2.*e,old+2.*e),p))/max(.02,length(b-a));
  float room=min(1.,.8/max(.01,bend)/wide);
  wide*=room;
  // Unborn it lies in the great cloud, and a thin one before it would only
  // make the body look like glass.
  vPower*=smoothstep(.4,1.,room)*(1.-.92*born);
  return p+side*(u.x-.5)*2.*wide;
}
`
// shade: how light the cloud is.
const paintOf=({shade=1})=>light+grit+`
varying float vPower,vThen;
varying vec3 vSide,vUp;
vec4 paint(Hit h){
  float far=distance(cameraPosition,h.pos),there=vPower*smoothstep(3.,13.,far);
  if(there<=.01)discard;
  float x=h.uv.x*2.-1.,old=h.uv.y;
  // The pattern stays where it was torn off. It is all rags: nothing of the
  // strip it is drawn on may be seen.
  vec3 q=vec3(x*1.1,vThen*3.1,h.seat.w*3.7);
  vec4 a=grit(q),b=grit(q*vec3(2.2,2.1,1.)+(a.yzw-.5)*1.7+5.),c=grit(q*vec3(5.6,5.1,1.)+(b.yzw-.5)*1.8+9.),e=grit(q*vec3(13.,12.,1.)+(c.yzw-.5)*1.6+3.);
  float bend=x+(a.w-.5)*.9,torn=1.25*(a.x-.5)+.95*(.5-abs(2.*b.x-1.))+.55*(c.x-.5)+.30*(e.x-.5),edge=smoothstep(1.,.55,abs(x));
  float d=(exp(-bend*bend*2.6)-.42+torn*(.75+.9*old)-.45*old-.45*(1.-min(1.,there)))*edge;
  if(d<=0.)discard;
  // It is round: lit from the moon, from a flash and from what it hides.
  vec3 n=normalize(vSide*(x+(a.y-.5)*.9)+vUp*sqrt(max(.05,1.-x*x))+vec3(b.y-.5,b.z-.5,b.w-.5)*1.1);
  float fold=smoothstep(.15,.85,d+.5*(b.w-.3));
  vec3 col=mix(vec3(.011,.018,.034),vec3(.085,.122,.200),(.30+.70*max(0.,dot(n,MOON)))*(.35+.65*fold));
  vec3 f=uFlash.xyz-h.pos;float l2=dot(f,f),near=1.2*uFlash.w/(1.+l2/190.);near=near*3./(3.+near);
  col+=flashTone()*vec3(.56,.78,1.)*near*(.05+.34*max(0.,dot(n,f/sqrt(l2+.01)))+.10*exp(-d*3.));
  col+=mix(body,glow,.3)*(uBurn*uCharge)*.05*exp(-old*5.);
  col*=${n(shade)};
  float cover=smoothstep(0.,.30,d)*(1.-exp(-d*(h.seat.x<1.5?.9:1.9)))*smoothstep(0.,.35,there)*min(1.,.35+.65*there);
  return vec4(col,min(.80,cover));
}
`
export function dragonTrail(group,{roll,uniforms,detail,story={}}){
  // The tips, the middles of the fingers, the wrist: a comb of threads.
  const wing=[7,8,9,10,4,6,2].slice(0,detail.pick(7,5,3)),body=detail.pick(18,10,5),rows=[]
  for(let w=0;w<2;w++)wing.forEach((j,i)=>rows.push([[w,j,i<4?roll.range(1.3,1.9):roll.range(.6,1.0),rows.length+roll.next()],[0,0,i<4?roll.range(.75,1.15):roll.range(.9,1.4),i<4?1:.8]]))
  for(let i=0;i<body;i++)rows.push([[2,i%2,roll.range(1.0,2.0),rows.length+roll.next()],[i/body*6.2832*3+roll.next(),roll.range(.2,1.5),roll.range(.7,1.25),roll.range(.7,1.1)]])
  surface(group,{name:'Cloud it drags along',columns:2,rows:detail.pick(84,52,26),flat:true,transparent:true,order:3,detail,uniforms:{...uniforms,uGrit:{value:gritTile()}},shape:grit+shapeOf({...tears,...story}),paint:paintOf(story),copies:copiesOf(rows.length,i=>rows[i])})
}
