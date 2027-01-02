import {tones} from '../../../shared/writing/tones.js'
import {gl} from '../kit.js'
import {HIGH,WISH} from './timing.js'

// What all parts of a rocket share: the colours of the flag, the page on which
// the letters hang, and the moments at which a place of it is lit and let go.
export const SPAN=7.9,LINE=1.75
// The pen, in lines of text.
export const PEN=.066
export const page=tones+gl`// Seconds after the blow at which a place burns. turn1: its turn in the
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
