import {PITCH,eased} from './score.js'

// The way behind each of the two doors, in metres of its own: it leaves the door
// into the depth, winds a little and widens to a hall. The shader that draws it
// and those who fly through it ask the same functions, so they never touch a wall.
export const DEEP=168,GATE=[PITCH,1.2,-4.2]
const RISE=4.2
// Near the door it runs straight: who comes out does not have to bend any more.
export const tunnelAt=(s,z)=>{const k=eased(22,96,-z),h=eased(0,24,-z);return [k*5.6*Math.sin(-z*.026+s*2.1),h*RISE+k*3.4*Math.sin(-z*.031+1+s),k*3.4*Math.sin(-z*.031+1+s)]}
export const TUBE=`
vec2 tunnel(float z,float s){
  float k=smoothstep(22.,96.,-z),h=smoothstep(0.,24.,-z);
  return vec2(k*5.6*sin(-z*.026+s*2.1),h*${RISE.toFixed(2)}+k*3.4*sin(-z*.031+1.+s));
}
float tubeWide(float z){return mix(mix(13.4,25.,smoothstep(0.,-26.,z)),15.,smoothstep(-104.,-160.,z));}
`
