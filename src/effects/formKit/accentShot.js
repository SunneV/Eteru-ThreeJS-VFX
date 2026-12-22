import {flightNumbers} from '../classic/camera.js'
import {flightPath} from './flight.js'

// The flight of the original for the parts of an accent.
// Places: 0 where it starts, 1 where it hits, 2 the ground below the hit,
// 3 the head on its way (it stays at the hit once it is there).
export function shotOf(recipe){
  const {hit,arc,reach}=flightNumbers(recipe),f=.89,end=[(f-.5)*6.92*reach,1.31+Math.sin(Math.PI*f)*arc,.41*Math.sin(2*Math.PI*f)]
  return {hit,start:[-3.46*reach,1.31,0],end,ground:[end[0],.04,end[2]],
    colors:{flight:{value:[hit,arc,0,1]},reach:{value:reach}},
    spots:flightPath+`
const float HIT=${hit.toFixed(4)};
vec3 headAt(float t){return flightAt(clamp(phaseOf(t),0.,HIT));}
vec3 spot(float k,float t){
  if(k>2.5)return headAt(t);
  vec3 p=flightAt(k<.5?0.:HIT);
  return k>1.5?vec3(p.x,.04,p.z):p;
}
`}
}
// Ribbons that wind behind the head and run on into the hit. v is how far
// back a point lies. extra uniform wake: length, radius, turns, fan.
const wake=`
uniform vec4 wake;
float shareAt(vec4 trait,float v){return phaseOf(life)-v*wake.x*(.55+.45*trait.y);}
vec3 wayOf(float v){
  float c=clamp(shareAt(trait,v),0.,HIT),a=trait.x*6.2832+turn*(v*wake.z*6.2832-life*cycle*(3.+3.*trait.z)),r=wake.y*(.25+.75*trait.w)*(.25+v*wake.w)*size;
  vec3 p=flightAt(c)+vec3(.25*sin(a*.7)*r,cos(a)*r,sin(a)*r);
  return p+wander(v*1.7*way+trait.x*5.-life*cycle,seat.w*7.)*wild*.3*r*v;
}
float powerOf(vec4 seat,vec4 trait,float v){
  float c=phaseOf(life)-v*wake.x*(.55+.45*trait.y);
  return smoothstep(-.01,.03,c)*smoothstep(HIT+.06,HIT,c)*(1.-smoothstep(HIT,HIT+.3,phaseOf(life)));
}
`
export function trails(kit,{name='Wake',count=9,wide=.2,length=.2,radius=.5,turns=1.2,fan=1,...look}={}){
  return kit.ribbons({name,count,wide,way:wake,extra:{wake:{value:[length,radius,turns,fan]}},...look,
    fill:(i,n)=>[[3,0,0,i+1],[(i+kit.roll.next()*.6)/n,kit.roll.next(),kit.roll.next(),kit.roll.next()]]})
}
