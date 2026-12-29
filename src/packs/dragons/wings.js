import {AdditiveBlending} from 'three'
import {copiesOf,kinks,surface} from '../../core/formKit/index.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {rigged} from './body.js'
import {JOINTS,ROWS} from './flight.js'
import {light} from './light.js'

// The wings: skin that is hung between four long fingers, the arm and the
// flank. The fingers bend where flight.js puts their joints, the skin between
// them fills with air, is cut out between the tips, torn at its edge and lets
// the lightning behind it through.

// All joints of one wing are read once for a corner. seat.x: which wing (0
// left, 1 right), seat.y: which piece of skin or which finger.
export const winged=rigged+`
vec3 J[${JOINTS}];
float air;
int wingRead=-1;
void readWing(int side){
  if(wingRead==side)return;
  wingRead=side;
  for(int i=0;i<${JOINTS};i++){vec4 v=poseAt(${ROWS}+side*${JOINTS}+i);J[i]=v.xyz;if(i==0)air=v.w;}
}
// Along finger k: from the wrist over its middle to its tip, without a corner.
vec3 finger(int k,float v){
  vec3 a=J[2],b=J[3+k],c=J[7+k],m=b*2.-.5*(a+c);
  return mix(mix(a,m,v),mix(m,c,v),v);
}
vec3 arm(float v){
  // From the wrist over the elbow to the shoulder.
  vec3 m=J[1]*2.-.5*(J[2]+J[0]);
  vec3 soft=mix(mix(J[2],m,v),mix(m,J[0],v),v),hard=v<.5?mix(J[2],J[1],v*2.):mix(J[1],J[0],v*2.-1.);
  return mix(hard,soft,.35);
}
`
const skinShape=winged+`
vec3 surface(vec2 u){
  int side=int(seat.x),k=int(seat.y);
  readWing(side);
  float s=seat.x*2.-1.,x=u.x,v=u.y,belly=4.*x*(1.-x);
  vec3 up=normalize(cross(J[5]-J[2],J[3]-J[2]))*s;
  if(k<3){
    // Between two fingers. The edge is cut out in a bow from tip to tip.
    float cut=1.-(.17+.05*trait.x)*pow(belly,.75),w=v*cut;
    vec3 p=mix(finger(k,w),finger(k+1,w),x);
    // It hangs in the wind like a sail, tight at the wrist.
    return p-up*0.+up*air*.36*belly*w*(1.15-.35*w)*(.9+.2*trait.y);
  }
  if(k==3){
    // From the last finger over the arm to the flank and the hip.
    vec3 flank=mix(boneAt(1,vec3(s*.34,.16,-.40)),boneAt(0,vec3(s*.33,.10,-1.75)),smoothstep(.2,1.,v));
    vec3 top=arm(x),tail=mix(finger(3,1.),flank,x),in1=mix(finger(3,v),flank,x);
    float cut=1.-.24*pow(belly,.8);
    vec3 far=mix(finger(3,cut),mix(top,flank,cut),x);
    vec3 p=mix(top,mix(tail,flank,smoothstep(.8,1.,x)),v*cut);
    // At its sides it has to follow the finger and the body.
    p=mix(p,finger(3,v),pow(1.-x,6.));
    p=mix(p,mix(J[0],flank,v),pow(x,8.));
    return p+up*air*.42*belly*v*(1.2-.5*v);
  }
  // The small sail in front of the elbow.
  vec3 a=mix(boneAt(3,vec3(s*.24,.24,1.28)),J[2],x),b=x<.5?mix(J[0],J[1],x*2.):mix(J[1],J[2],x*2.-1.);
  float in1=.30*pow(belly,.8);
  return mix(b,mix(a,b,in1),v)+up*air*.10*belly*v;
}
`
const skinPaint=light+grit+`
vec4 paint(Hit h){
  // The number of a copy comes as a mixed value: rounded, not cut off.
  h.seat=floor(h.seat+.5);
  int k=int(h.seat.y);
  float x=h.uv.x,v=h.uv.y,id=h.seat.x*7.+h.seat.y*3.1;
  // The pattern lies in the skin itself: across it in metres of its width.
  vec2 q=k<3?vec2((x-.5)*mix(.4,4.4,v),v*7.):k==3?vec2(x*6.,v*5.):vec2(x*6.,v*1.6);
  vec4 a=grit(vec3(q*.55,id)),b=grit(vec3(q*1.7+a.xy*.7,id+3.)),c=grit(vec3(q*5.+b.xy,id+9.));
  float torn=a.y*.5+b.x*.35+c.x*.25,rim=k<4?v:0.;
  // Rags at the edge, a few old holes behind it.
  if(rim>1.-.10*smoothstep(.35,.85,torn)-.05*c.y&&rim>.86)discard;
  if(k<3&&v>.35&&b.w*.6+a.z*.4>.80-.05*v&&c.x*.5+b.y*.5>.34)discard;
  // Folds run out from the wrist, veins branch between them.
  float fan=k<3?x*9.+b.x*1.1:x*7.+a.x*.9,fold=sin(fan*3.1416)*.5+.5;
  float vein=1.-smoothstep(.0,k<3?.075:.010+.016*v,abs(fract(fan*.5+.5*(k<3?.56:.22)*(a.w-.5)*2.+.5)-.5)*(.4+v)),thread=(1.-smoothstep(0.,.045,abs(b.z-.5)*(1.2-.4*v)))*smoothstep(.10,.30,abs(b.y-.5)+abs(c.z-.5)),web=max(vein*(1.-.45*v),thread*.55);
  // Its folds are small hills of the noise that also colours it.
  float near=smoothstep(.10,.012,length(fwidth(h.pos)));
  vec3 n=normalize(h.normal+((b.xyz-.5)*.55+(c.xyz-.5)*.40*near)*(1.-.5*web));
  vec3 tone=mix(vec3(.0055,.0068,.0115),vec3(.016,.020,.032),.5*b.x+.5*a.x)*(.7+.5*fold);
  tone=mix(tone,vec3(.010,.016,.032),.5*web);
  vec3 col=lit(tone,n,h.view,h.pos,(.26+.25*c.y)*(.5+.5*near),.75+.25*fold)*NIGHT;
  // Thin skin: what shines behind it comes through, dark where veins run.
  float thin=(.30+.70*smoothstep(.12,.7,rim))*(1.-.75*web)*(.55+.6*b.y);
  vec3 through=mix(deep,body,.30)*.55+vec3(.004,.014,.034);
  vec3 f=normalize(uFlash.xyz-h.pos),m=normalize(uLamp.xyz-h.pos);
  col+=through*thin*(reaches(uFlash,h.pos,30.)*1.15*smoothstep(-.1,.9,-dot(n,f))+reaches(uLamp,h.pos,6.)*.9*smoothstep(-.1,.9,-dot(n,m))+.05*smoothstep(0.,1.,-dot(n,MOON))+.16*smoothstep(-.2,.8,-h.view.y));
  // Its own charge runs in the veins.
  float power=uBurn*smoothstep(.55,1.,uCharge),run=grit(vec3(q*1.1-vec2(0.,uT*3.6),id)).x;
  col+=mix(body,glow,web*run)*power*(web*web*(.3+2.2*run*run)*1.1+.05);
  col*=mix(1.,.55,smoothstep(.12,0.,v)*step(float(k),3.5));
  return vec4(col,1.);
}
`
// The long bones of the hand. seat.y: which finger.
const boneShape=winged+`
vec3 surface(vec2 u){
  readWing(int(seat.x));
  int k=int(seat.y);
  float v=u.y,e=.02;
  vec3 p=finger(k,v),go=normalize(finger(k,min(1.,v+e))-finger(k,max(0.,v-e))),up=normalize(cross(J[5]-J[2],J[3]-J[2]));
  vec3 a=normalize(cross(go,up)),b=cross(a,go);
  // Thick at the wrist, a knuckle in its middle, a claw at its end.
  float r=mix(.125,.030,pow(v,.7))*(1.-.10*seat.y)+.038*exp(-pow((v-.5)/.035,2.))+.02*exp(-pow((v-.03)/.05,2.));
  r*=1.-smoothstep(.985,1.,v);
  float t=u.x*6.2832;
  return p+(a*cos(t)+b*sin(t))*r;
}
`
const bonePaint=light+grit+`
vec4 paint(Hit h){
  vec4 a=grit(vec3(h.uv.x*6.,h.uv.y*30.,h.seat.y*5.)),b=grit(vec3(h.uv.x*9.,h.uv.y*44.,h.seat.y*5.+2.));
  vec3 n=normalize(h.normal+(b.xyz-.5)*.30*smoothstep(.05,.01,length(fwidth(h.pos)))),tone=mix(vec3(.006,.007,.012),vec3(.017,.021,.032),a.x*.6+b.x*.4);
  vec3 col=lit(tone,n,h.view,h.pos,.26,.4)*.5*NIGHT+vec3(.0008,.0022,.008);
  float run=grit(vec3(h.uv.y*9.-uT*5.,h.seat.y,h.seat.x)).x,power=uBurn*smoothstep(.6,1.,uCharge);
  col+=mix(deep,body,.35+.65*run)*power*(.05+.30*run*run*smoothstep(.3,-.4,h.normal.y));
  return vec4(col,1.);
}
`
// Lightning on the wing: it runs from the wrist to the tips, jumps from bone
// to bone and is there only while a wing beats or the dragon burns.
const arcShape=kinks+winged+`
uniform float uSpark,uT;
varying float vPower;
vec3 way1(float v){
  int k=int(seat.y);
  float w=min(1.,v*seat.w);
  return k<4?mix(finger(k,w),finger(min(3,k+1),w),trait.z*smoothstep(.2,1.,v)*.9):arm(1.-v);
}
vec3 surface(vec2 u){
  readWing(int(seat.x));
  float beat=floor(uT*17.+trait.x*9.),on=cellular(vec3(beat,trait.x*37.,seat.y));
  float jag=.55+.5*trait.y;
  vec3 p=way1(u.y)+kinked(u.y,beat*1.7+trait.x*31.,jag),q=way1(min(1.,u.y+.02))+kinked(min(1.,u.y+.02),beat*1.7+trait.x*31.,jag),o=way1(max(0.,u.y-.02))+kinked(max(0.,u.y-.02),beat*1.7+trait.x*31.,jag);
  vPower=uSpark*step(1.-min(.92,uSpark*.75),on)*(.5+.5*cellular(vec3(beat,3.,trait.x*11.)));
  if(vPower<=.01)return vec3(0.,-99.,0.);
  vec3 side=normalize(cross(q-o,eyePoint()-p)+1e-5);
  return p+side*(u.x-.5)*mix(.62,.20,u.y)*(.6+.7*trait.w);
}
`
const arcPaint=`
varying float vPower;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float x=abs(h.uv.x*2.-1.),core=smoothstep(.16,.03,x),sheath=pow(1.-x,3.2),halo=pow(1.-x,1.5);
  float p=vPower*smoothstep(1.,.86,h.uv.y)*smoothstep(0.,.03,h.uv.y);
  vec3 col=mix(body,glow,.8)*core*1.9+body*sheath*.75+deep*halo*.3;
  return vec4(col*p,min(1.,(core+sheath+halo*.3)*p));
}
`
export function dragonWings(group,{roll,uniforms,detail}){
  const own={...uniforms,uGrit:{value:gritTile()}},two=(n,fill)=>copiesOf(n*2,i=>fill(i%2,Math.floor(i/2)))
  surface(group,{name:'Skin of the wings',columns:detail.pick(18,11,6),rows:detail.pick(26,16,9),uniforms:own,detail,shape:skinShape,paint:skinPaint,copies:two(5,(side,k)=>[[side,k,0,0],[roll.next(),roll.next(),roll.next(),0]])})
  surface(group,{name:'Fingers',columns:detail.pick(9,6,4),rows:detail.pick(34,20,10),closed:true,uniforms:own,detail,shape:boneShape,paint:bonePaint,copies:two(4,(side,k)=>[[side,k,0,0],[0,0,0,0]])})
  const n=detail.pick(13,8,4)
  surface(group,{name:'Lightning on the wings',columns:2,rows:detail.pick(44,28,16),transparent:true,blending:AdditiveBlending,order:7,flat:true,uniforms:own,detail,shape:arcShape,paint:arcPaint,
    copies:two(n,(side,i)=>[[side,i%5,i,roll.range(.6,1)],[roll.next(),roll.next(),i%5===4?0:roll.next()*(i>4?1:.3),roll.next()]])})
}
