import {gl} from '../showKit.js'
import {tones} from './tones.js'

// A page that stands in the world. One may walk around it and fly through it.
// when: the moment the pen is set down, seconds until all letters flare up,
// seconds until they let go, seconds before the pen at which sparks leave for the
// page, less than 0 if the pen is first. span: seconds until all is written. bar: a moment of the beat, length of a bar, two more beats in it.
// blast: where the blow is, and how hard it throws. nib: half the pen in lines
// of text. low: height of the ground.
export const page=tones+gl`
uniform vec4 when,bar,blast;
uniform float nib,low,span;
float litAt(float turn1){return span*turn1;}
float freeAt(vec2 q){return when.z+.15*sweep(q,order.z,turn)+.03*sin(q.x*7.3+pattern)*sin(q.y*9.1+q.x*3.7);}
// All of it flares up at once, when the last stroke is done or on a later beat.
float flashAt(float s){return s<when.y?0.:exp(-7.*(s-when.y));}
// Seconds since the last beat, and a long time before the text is written.
float beatAt(float t){
  float u=mod(t-bar.x,bar.y);
  return u-bar.z*step(bar.z,u)-(bar.w-bar.z)*step(bar.w,u)+9.*step(t-when.x,when.y+.3);
}
`
// It stands upright and is read from +z.
export const upright=gl`void facing(out vec3 right,out vec3 up,out vec3 front){right=vec3(1.,0.,0.);up=vec3(0.,1.,0.);front=vec3(0.,0.,1.);}
`
// The same page for corners. Whoever writes says how it stands: 'facing' is GLSL
// 'void facing(out vec3 right,out vec3 up,out vec3 front)'.
export const standing=facing=>page+facing+gl`
uniform vec4 middle;
// middle: the middle of the page, and how much it sways.
vec3 hang(vec2 q,float depth){
  vec3 right,up,front;facing(right,up,front);
  float t=now(),s=t-when.x;
  // It jumps when it flares up, and a little on every beat.
  vec2 p=q*(1.+.045*flashAt(s)*cos(17.*(s-when.y))+.016*exp(-9.*beatAt(t)));
  p.y+=middle.w*.020*sin(q.x*.9+t*2.1+pattern);
  float z=middle.w*(.085*sin(q.x*.8-t*2.3+q.y*.6+pattern)+.03*sin(q.x*2.1-t*3.7+pattern*2.));
  return middle.xyz+right*p.x+up*p.y+front*(z+depth);
}
`
