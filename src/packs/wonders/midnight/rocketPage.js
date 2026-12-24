import {Color} from 'three'
import {gl} from '../kit.js'
import {HIGH,WISH} from './timing.js'

// What all parts of a rocket share: the colours of the flag, the page on which
// the letters hang, and the moments at which a place of it is lit and let go.
export const SPAN=7.9,LINE=1.75
// The pen, in lines of text.
export const PEN=.066
// A camera may fly straight through a greeting. What is about to fill the lens goes out before it.
export const lens=gl`
float lensAt(){return isOrthographic?1.:smoothstep(.5,2.2,1./gl_FragCoord.w);}
`
export const page=gl`
uniform vec3 flags[3],rims[3],heats[3],hazes[3];
uniform vec4 sheet;
uniform vec3 order;
// sheet: half the width and half the height of the greeting, metres of a line,
// colours of the flag. order: how it is coloured, lit and let go.
vec3 bandOf(vec3 a,vec3 b,vec3 c,float h){
  float n=sheet.w;
  a=mix(a,b,smoothstep(1./n-.05,1./n+.05,h));
  return n>2.5?mix(a,c,smoothstep(2./n-.05,2./n+.05,h)):a;
}
vec3 flagAt(float h){return bandOf(flags[0],flags[1],flags[2],h);}
// Where fire is thin it is deep in colour, where it is hot it turns to gold,
// ice or lime, but never to plain white.
vec3 rimAt(float h){return bandOf(rims[0],rims[1],rims[2],h);}
vec3 heatAt(float h){return bandOf(heats[0],heats[1],heats[2],h);}
// The same colours as light on smoke and land, where they run into each other.
vec3 softAt(float h){
  vec3 c=vec3(0.);float all=1e-4;
  for(int i=0;i<3;i++){float f=float(i),d=h*sheet.w-f-.5,k=f<sheet.w-.5?exp(-d*d*1.5):0.;c+=hazes[i]*k;all+=k;}
  return c/all;
}
// 0 from the middle out, 1 along the lines, 2 down the lines, each from 0 to 1.
float sweep(vec2 q,float kind,float way){
  vec2 f=q/max(sheet.xy,vec2(.01));
  float s=kind<.5?abs(f.x):kind<1.5?.5+.5*f.x*way:.5-.42*f.y+.08*f.x*way;
  return clamp(s,0.,1.);
}
float hueAt(vec2 q){
  vec2 f=q/max(sheet.xy,vec2(.01));
  return clamp(order.x<.5?.5+.5*f.x:order.x<1.5?.5-.5*f.y:.5+.36*f.x-.20*f.y,0.,1.);
}
// Seconds after the blow at which a place burns. turn1: its turn in the
// writing, which runs along the strokes of every letter, 0 to 1.
float litAt(float turn1){return .14+${WISH.written-WISH.blow-.19}*turn1;}
// Seconds after the blow at which the stroke there lets go, with a torn front.
float freeAt(vec2 q){return ${WISH.fall-WISH.blow}+.27*sweep(q,order.z,turn)+.035*sin(q.x*7.3+pattern)*sin(q.y*9.1+q.x*3.7);}
`
// The page in the air, for corners only: it turns to whoever watches.
export const air=page+gl`
uniform float drop,low;
// drop: how far the greeting stands lower. low: height of the ground.
const vec3 HEART=vec3(0.,${HIGH+.3},0.);
void facing(out vec3 right,out vec3 up,out vec3 front){
  vec3 eye=eyePoint()-vec3(0.,${HIGH},0.);
  float t=now(),yaw=atan(eye.x,eye.z+1e-4)+.085*sin(t*1.9+pattern)*wild,rise1=.75*atan(eye.y,length(eye.xz)+.01)+.03*sin(t*2.3+pattern*2.);
  right=vec3(cos(yaw),0.,-sin(yaw));
  front=vec3(sin(yaw)*cos(rise1),sin(rise1),cos(yaw)*cos(rise1));
  up=cross(front,right);
}
// A place of the page in the air. The page is bent, waves like cloth in the
// wind and breathes, and it swings past its place when it is lit.
vec3 hang(vec2 q,float depth){
  vec3 right,up,front;facing(right,up,front);
  float t=now(),s=max(0.,t-${WISH.blow}-litAt(sweep(q,order.y,1.)));
  vec2 p=q*(1.+.05*exp(-9.*s)*sin(24.*s)+.007*sin(t*3.1));
  p.y+=.035*sin(q.x*1.05+t*2.1+pattern)*wild;
  float z=.42-.045*q.x*q.x+.13*sin(q.x*.95-t*2.4+q.y*.7+pattern)*wild+depth;
  return vec3(0.,${HIGH}-drop,0.)+right*p.x+up*p.y+front*z;
}
// What falls out of a stroke, s seconds after it let go. It is thrown, the air
// stops it, the wind takes it along, and it falls as fast as it weighs. On the
// ground it hops once. own: three free numbers, a cluster has them in common.
vec3 fallen(vec2 q,vec3 own,float s){
  float a=own.y*6.2832,h=own.z*2.-1.,weight=1.9+3.1*own.x*own.x,brake=(1.-exp(-2.6*s))/2.6;
  vec3 p=hang(q,.03),d=vec3(cos(a)*sqrt(max(0.,1.-h*h)),h,sin(a));
  float hit=(p.y+.42*h-low)/weight+.385;
  p+=d*vec3(1.5,1.1,1.5)*(.4+own.z)*brake+wander(s*.40*way,own.y*50.)*.38*s*wild;
  p.y-=weight*(s-brake);
  p.x+=turn*(.30+.75*(1.-own.x))*s*s;
  if(s>hit){float hop=s-hit,jump=weight*.42;p.y=low+max(0.,jump*hop-4.9*hop*hop);}
  p.y=max(p.y,low);
  return p;
}
`
const mixed=(a,b,k)=>new Color(a).lerp(new Color(b),k)
const pale=hex=>{const c=new Color(hex);return Math.min(c.r,c.g,c.b)>.6}
// The hot heart of a colour: red burns to gold, green to lime, blue to ice.
const heatOf=hex=>{
  if(pale(hex))return new Color('#fff4e4')
  const {r,g,b}=new Color(hex)
  return b>r&&b>g?mixed(hex,'#c4ecff',.55):g>r?mixed(hex,'#f1ffab',.55):g>.3?mixed(hex,'#fff3b8',.6):mixed(hex,'#ffa060',.36)
}
export function flagOf(wish){
  const colours=wish.colors,strong=colours.filter(c=>!pale(c)),three=list=>[0,1,2].map(i=>list[Math.min(i,list.length-1)])
  // White fire is a cool pearl, and its tips borrow from the neighbour.
  const near=i=>strong[Math.min(strong.length-1,i?i-1:0)]
  const rim=(c,i)=>pale(c)?mixed('#6d8ae6',near(i),.08):mixed(c,'#000000',.12)
  return {flags:{value:three(colours.map(c=>pale(c)?new Color('#d3dcff'):new Color(c)))},rims:{value:three(colours.map(rim))},heats:{value:three(colours.map(heatOf))},
    // White light on smoke would be grey: it stays with its neighbour.
    hazes:{value:three(colours.map((c,i)=>pale(c)?mixed(near(i),'#ffffff',.22):new Color(c)))}}
}
