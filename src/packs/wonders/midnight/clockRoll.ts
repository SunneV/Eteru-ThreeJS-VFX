import {Vector4} from 'three'
import {gl} from '../kit.js'
import {HIGH} from './timing.js'

// The wheels outlive the clock: the blow throws them out, they drop, bounce
// once, run away over the ground, slow down, stagger and fall over.
export const FALL=9
// Heading on the ground (0 runs to the right, a bit of it always comes
// closer), speed, speed upwards, the second at which a wheel has lost its run.
export function rollsOf(roll,seats){
  const first=roll.sign()
  return seats.map(([,y],i)=>{
    const side=i%2?-first:first,lean=roll.range(.12,.62),up=roll.range(.6,2.4),land=(up+Math.sqrt(up*up+2*FALL*Math.max(0,HIGH+y-1)))/FALL
    return new Vector4(side>0?lean:Math.PI-lean,roll.range(2.6,3.9)*[.72,.95,1.2,1.1][i],up,land+roll.range(1.3,1.9))
  })
}
export const rolling=gl`
uniform vec4 rolls[4];
// Seconds until a wheel meets the ground, and its speed there.
vec2 landingOf(int i){
  vec4 m=rolls[i];
  float v=sqrt(m.z*m.z+2.*${FALL}*max(0.,hung(vec3(gears[i].xy,-.27)).y-gears[i].z));
  return vec2((m.z+v)/${FALL},v);
}
// Metres it has run s seconds after the blow.
float ranAt(int i,float s){return rolls[i].y*(1.-exp(-.62*s))/.62;}
vec3 headingOf(int i){return vec3(cos(rolls[i].x),0.,sin(rolls[i].x));}
// Middle of a wheel while it stands upright.
vec3 rolledAt(int i,float s){
  vec4 g=gears[i],m=rolls[i];
  vec3 from=hung(vec3(g.xy,-.27)),p=from+headingOf(i)*ranAt(i,s)+vec3(0.,0.,1.1*(1.-exp(-2.*s)));
  vec2 land=landingOf(i);
  float e=s-land.x,up=.30*land.y;
  p.y=g.z+(e<0.?from.y-g.z+m.z*s-${FALL/2}*s*s:max(0.,up*e-${FALL/2}*e*e));
  return p;
}
`
