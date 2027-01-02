import {AdditiveBlending} from 'three'
import {copiesOf,kinks,surface} from '../../core/formKit/index.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {leather,leatherTile} from '../../core/matter/leather.js'
import {rigged} from './body.js'
import {boneOf} from './rig.js'
import {JOINTS,ROWS} from './flight.js'
import {FLANK,skinBow,skinPlace,skinRead} from './skin.js'
import {light} from './light.js'
import {stormWeb} from './web.js'

// The wings: skin that is hung between four long fingers, the arm and the
// flank. The fingers bend where flight.js puts their joints, the skin between
// them stands where skin.js let the air push it, is cut out between the tips,
// torn at its edge and lets the lightning behind it through.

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
`+skinPlace
const skinShape=winged+skinRead+`
vec3 surface(vec2 u){
  int side=int(seat.x),k=int(seat.y);
  readWing(side);
  float s=seat.x*2.-1.,x=u.x,v=u.y;
  if(k<${4}){
    F[0]=boneAt(${boneOf[FLANK[0][0]]},vec3(s*${FLANK[0][1][0]},${FLANK[0][1][1]},${FLANK[0][1][2]}));
    F[1]=boneAt(${boneOf[FLANK[1][0]]},vec3(s*${FLANK[1][1][0]},${FLANK[1][1][1]},${FLANK[1][1][2]}));
    vec3 p=board(k,x,v,${skinBow});
    if(x<=0.||x>=1.||v<=.001)return p;
    float e=.03,a=min(x,1.-e),b=max(.04,min(v,1.-e));
    vec3 o=a==x&&b==v?p:board(k,a,b,${skinBow}),n=cross(board(k,a,b+e,${skinBow})-o,board(k,a+e,b,${skinBow})-o)*s;
    return p+n/max(length(n),1e-6)*stands(side,k,x,v);
  }
  // The small sail in front of the elbow.
  float belly=4.*x*(1.-x);
  vec3 up=normalize(cross(J[5]-J[2],J[3]-J[2]))*s,a=mix(boneAt(3,vec3(s*.24,.24,1.28)),J[2],x),b=x<.5?mix(J[0],J[1],x*2.):mix(J[1],J[2],x*2.-1.);
  return mix(b,mix(a,b,.30*pow(belly,.8)),v)+up*air*.10*belly*v;
}
`
const skinPaint=light+grit+leather+`
uniform float uSpark;
uniform sampler2D uWeb;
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
  // Leather: creases and vessels lean its normal, their depth keeps light out.
  vec2 tile=q*vec2(.44,.26)+id*.37;
  vec4 skin=texture2D(uLeather,tile),close=texture2D(uLeather,tile*4.3+.3);
  float web=skin.w*.6;
  vec3 n=leant(h.normal,h.pos,tile,(skin.xy-.5)*1.35+(close.xy-.5)*1.15);
  float deepIn=mix(.62,smoothstep(.20,.75,skin.z*.6+close.z*.4),.62);
  vec3 tone=mix(vec3(.0038,.0044,.0066),vec3(.024,.027,.039),deepIn*(.40+.75*b.x))*(.70+.5*fold)*(.70+.6*a.y);
  vec3 col=lit(tone,n,h.view,h.pos,.34+.46*deepIn*c.y,.40+.60*deepIn)*vec3(.62,.68,.82);
  // Thin skin: what shines behind it comes through, dark where vessels run.
  float thin=(.10+.90*smoothstep(.12,.95,rim))*(1.-.86*web)*(.12+1.15*deepIn*deepIn)*(.35+1.1*b.y*a.w)*(.55+.75*fold);
  // At the bones it is thick: there it stays black.
  if(k<3)thin*=.30+.70*smoothstep(0.,.24,min(x,1.-x));
  vec3 through=vec3(.010,.012,.022)+mix(deep,body,.42)*.21;
  vec3 f=normalize(uFlash.xyz-h.pos),m=normalize(uLamp.xyz-h.pos);
  col+=through*thin*(uHeart.w*1.5*smoothstep(-.15,.85,-dot(n,normalize(uHeart.xyz-h.pos+1e-4)))+reaches(uFlash,h.pos,30.)*1.0*smoothstep(-.1,.9,-dot(n,f))+reaches(uLamp,h.pos,6.)*.9*smoothstep(-.1,.9,-dot(n,m))+.22*smoothstep(0.,1.,-dot(n,MOON))+.30*smoothstep(-.2,.8,-h.view.y));
  // Lightning lives in it: it grows out of the wrist, forks on its way to the
  // edge and grows weaker, and light runs out along it.
  if(k<4){
    vec4 both=texture2D(uWeb,vec2((float(k)+clamp(x,.004,.996))/4.,v));
    vec2 w=h.seat.x<.5?both.xy:both.zw;
    float out1=k<3?exp(-v*2.3):.45*exp(-x*2.4),power=uBurn*smoothstep(.55,1.,uCharge),run=grit(vec3(w.y*7.-uT*4.2,id,2.)).x;
    float alive=(.30+1.25*uBurn*uCharge+1.0*uSpark)*(.35+1.3*run*run)*out1+.55*power*run*(1.-.6*v);
    // A white thread, its sheath and the light it lays on the skin around it.
    float core=smoothstep(.62,.86,w.x),sheath=smoothstep(.28,.85,w.x),haze=w.x*w.x;
    // A front runs out over it: every thread, every vessel and the thin skin
    // between them lights up as it passes.
    float front=waveAt(k<3?.30+.70*v:.16+.34*v+.18*(1.-x))*(.72+.56*a.x);
    col+=(mix(body,glow,.80)*core*5.2+body*(sheath*2.3+skin.w*1.5+haze*.9)+mix(deep,body,.62)*(.20+.55*deepIn)*(.45+.8*b.x))*front;
    col+=(mix(body,glow,.72)*core*2.6+body*sheath*1.15+mix(deep,body,.5)*haze*(.35+.9*deepIn))*alive;
    // Finer vessels, dark until it is charged.
    col+=body*skin.w*(.012+.55*power*run)*mix(1.,.3,v)*.5;
  }
  // The small sail in front lies in the shade of the arm.
  col*=k<4?mix(1.,.55,smoothstep(.12,0.,v)):.44;
  return vec4(col,1.);
}
`
// The long bones of the hand. seat.y: which finger.
const boneShape=winged+`
vec3 surface(vec2 u){
  readWing(int(seat.x));
  int k=int(seat.y);
  float w=u.y*1.11,v=min(w,1.),e=.02,hook=max(0.,w-1.)/.11;
  vec3 go=normalize(finger(k,min(1.,v+e))-finger(k,max(0.,v-e))),up=normalize(cross(J[5]-J[2],J[3]-J[2]));
  vec3 a=normalize(cross(go,up)),b=cross(a,go);
  // Thick at the wrist, a knuckle in its middle, a hooked claw at its end.
  float bow=seat.x*2.-1.;
  vec3 p=finger(k,v)+go*hook*.85+a*bow*hook*hook*.42*(k==0?1.:.6);
  float r=mix(.150,.050,pow(v,.7))*(1.-.10*seat.y)+.045*exp(-pow((v-.5)/.030,2.))+.03*exp(-pow((v-.03)/.05,2.))+.030*exp(-pow((w-.99)/.018,2.));
  r*=pow(max(0.,1.-hook),.75);
  float t=u.x*6.2832;
  return p+(a*cos(t)+b*sin(t))*r;
}
`
const bonePaint=light+grit+`
uniform float uSpark;
vec4 paint(Hit h){
  vec4 a=grit(vec3(h.uv.x*6.,h.uv.y*30.,h.seat.y*5.)),b=grit(vec3(h.uv.x*9.,h.uv.y*44.,h.seat.y*5.+2.));
  vec3 n=normalize(h.normal+(b.xyz-.5)*.30*smoothstep(.05,.01,length(fwidth(h.pos)))),tone=mix(vec3(.013,.013,.014),vec3(.060,.059,.062),a.x*.6+b.x*.4);
  vec3 col=lit(tone,n,h.view,h.pos,.42,.7)*NIGHT;
  // Near the wrist the lightning shines through the horn.
  float run=grit(vec3(h.uv.y*9.-uT*5.,h.seat.y,h.seat.x)).x;
  col+=body*(uBurn*uCharge*.8+uSpark*.5)*exp(-h.uv.y*9.)*(.05+.35*run*run);
  col+=mix(body,glow,.62)*waveAt(.30+.70*h.uv.y)*(.35+1.5*b.x*b.x+.8*pow(1.-abs(dot(n,h.view)),2.));
  return vec4(col,1.);
}
`
// Lightning on the wing: it runs from the wrist to the tips, jumps from bone
// to bone and is there only while a wing beats or the dragon burns.
const arcShape=kinks+winged+`
uniform float uSpark,uT,uBare;
uniform vec3 uFront,uFrontPower;
varying float vPower;
vec3 way1(float v){
  int k=int(seat.y);
  float w=min(1.,v*seat.w);
  return k<4?mix(finger(k,w),finger(min(3,k+1),w),trait.z*smoothstep(.2,1.,v)*.9):arm(1.-v);
}
vec3 surface(vec2 u){
  readWing(int(seat.x));
  float beat=floor(uT*17.+trait.x*9.),on=cellular(vec3(beat,trait.x*37.,seat.y));
  float jag=.30+.30*trait.y;
  vec3 p=way1(u.y)+kinked(u.y,beat*1.7+trait.x*31.,jag),q=way1(min(1.,u.y+.02))+kinked(min(1.,u.y+.02),beat*1.7+trait.x*31.,jag),o=way1(max(0.,u.y-.02))+kinked(max(0.,u.y-.02),beat*1.7+trait.x*31.,jag);
  // A front of light carries them along with it.
  vec3 past=uFront-.30-.70*u.y;float front=dot(uFrontPower,exp(-past*past*26.));
  vPower=(uSpark*step(1.-min(.92,uSpark*.75),on)+1.15*front*step(.35,on))*(.5+.5*cellular(vec3(beat,3.,trait.x*11.)))*uBare;
  if(vPower<=.01)return vec3(0.,-99.,0.);
  // It leaps over the bone it runs along, never through it.
  vec3 eye=eyePoint(),side=normalize(cross(q-o,eye-p)+1e-5);
  vPower*=smoothstep(130.,50.,distance(eye,p));
  return p+normalize(eye-p)*.20+side*(u.x-.5)*max(mix(.46,.14,u.y)*(.6+.7*trait.w),.009*distance(eye,p));
}
`
const arcPaint=`
varying float vPower;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float x=abs(h.uv.x*2.-1.),core=smoothstep(.16,.03,x),sheath=pow(max(0.,1.-x),3.2),halo=pow(max(0.,1.-x),1.5);
  float p=vPower*smoothstep(1.,.86,h.uv.y)*smoothstep(0.,.03,h.uv.y);
  vec3 col=mix(body,glow,.8)*core*1.9+body*sheath*.75+deep*halo*.3;
  return vec4(col*p,min(1.,(core+sheath+halo*.3)*p));
}
`
export function dragonWings(group,{roll,uniforms,detail}){
  const own={...uniforms,uGrit:{value:gritTile()},uLeather:{value:leatherTile()},uWeb:{value:stormWeb(roll,detail)}},two=(n,fill)=>copiesOf(n*2,i=>fill(i%2,Math.floor(i/2)))
  surface(group,{name:'Skin of the wings',columns:detail.pick(22,12,6),rows:detail.pick(28,16,9),uniforms:own,detail,shape:skinShape,paint:skinPaint,copies:two(5,(side,k)=>[[side,k,0,0],[roll.next(),roll.next(),roll.next(),0]])})
  surface(group,{name:'Fingers',columns:detail.pick(9,6,4),rows:detail.pick(34,20,10),closed:true,uniforms:own,detail,shape:boneShape,paint:bonePaint,copies:two(4,(side,k)=>[[side,k,0,0],[0,0,0,0]])})
  const n=detail.pick(10,6,4)
  surface(group,{name:'Lightning on the wings',columns:2,rows:detail.pick(44,28,16),transparent:true,blending:AdditiveBlending,order:7,flat:true,uniforms:own,detail,shape:arcShape,paint:arcPaint,
    copies:two(n,(side,i)=>[[side,i%5,i,roll.range(.6,1)],[roll.next(),roll.next(),i%5===4?0:roll.next()*(i>4?1:.3),roll.next()]])})
}
