import {gl} from '../showKit.js'

// How a flag moves in the wind. There is no cloth: this is the place of every
// spark that belongs to it. Whoever shows a flag writes `facing`, the way its
// plane stands in the world.
export const cloth=steps=>gl`
uniform vec4 cloth,pole,wind,folds,when;
// cloth: metres of length and height, how fast it waves, its turn. pole: where
// the staff stands, y is the middle of the flag, w how much its folds lean.
// wind: strength of a gust, two moments of gusts, how far it carries loose
// sparks. folds: how many folds, weight of the short ones, how they lean, how
// much the flag shivers before it breaks. when: the blow, seconds until the
// flag stands, the moment it breaks, seconds that run over it then.
void frame(out vec3 right,out vec3 up,out vec3 front){
  vec3 r,f;facing(r,up,f);
  float c=cos(cloth.w),s=sin(cloth.w);
  right=r*c+f*s;front=f*c-r*s;
}
// The last seconds before it breaks, from nought to one.
float dread(float t){return folds.w*smoothstep(when.z-.72*when.y,when.z-.06,t);}
// Two gusts run from the staff to the free end. x: how they push, one way
// before their middle and the other way behind it. y: how near they are. z:
// what they leave behind them.
vec3 gustAt(float u,float t){
  vec2 d=((t-wind.yz)*cloth.z-u*1.15)/.34,e=exp(-d*d),left=smoothstep(.5,1.3,d)*(1.-smoothstep(1.6,3.6,d));
  return vec3(dot(d,e),dot(e,e*e),left.x+left.y);
}
// The way of the cloth at a place, as an angle from the straight line. Long
// waves run from the staff to the free end and grow on the way, shorter ones
// overtake them, and the corners come late. u from the staff, v upwards.
float bend(float u,float v,float t){
  float x=u*4.75,b=t*cloth.z,c=v*2.-1.,late=.75*c*c*u*u,beat1=1.+.22*sin(b*1.7+pattern);
  float a=.80*(.24+.76*u)*sin(folds.x*x-7.6*b+.85*folds.z*v+pattern-late);
  a+=.40*folds.y*u*sin(4.9*x-13.1*b-1.3*folds.z*v+pattern*1.7-1.6*late);
  a+=.13*u*u*sin(9.7*x-21.*b+2.4*v+pattern*.6);
  // The free end whips and curls after the wave that has just left it.
  a+=.62*pow(max(0.,u),6.)*sin(-7.6*b+folds.x*4.75+.85*folds.z*v+pattern-1.1-1.4*late);
  // A gust is one high fold that overtakes all others.
  a+=wind.x*1.45*gustAt(u,t).x*(.35+.55*u);
  // Before it breaks it shivers in short nervous waves.
  a+=dread(t)*(.12+.42*u)*sin(13.*x-t*37.+3.*v);
  return clamp(a*beat1*mix(.55,1.,min(1.,wild)),-1.16,1.16);
}
// Cloth does not stretch: a place lies as far from the staff as its thread is
// long, whatever way the thread takes. deep: how far it stands before the staff.
vec3 clothAt(vec2 q,float t,out float deep){
  vec3 right,up,front;frame(right,up,front);
  float x=0.,z=0.,ds=q.x*cloth.x/${steps};
  for(int i=0;i<${String(steps)};i++){
    float a=bend(q.x*(float(i)+.5)/${steps},q.y,t);
    x+=cos(a)*ds;z+=sin(a)*ds;
  }
  float u=max(0.,q.x),y=(q.y-.5)*cloth.y;
  // A fold leans, so that the edges rise and sink with it, and the cloth hangs
  // from the staff by its own weight, the upper corner most of all.
  y+=pole.w*z-((.04*u+.13*u*u)*(1.-.35*sin(t*cloth.z*1.7+pattern))+.10*u*u*u*q.y)*cloth.x*.21;
  deep=z/cloth.x;
  return vec3(0.,pole.y,0.)+right*(pole.x+x)+up*y+front*(z+pole.z);
}
`
