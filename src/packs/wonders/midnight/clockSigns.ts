import {Vector4} from 'three'
import {gl} from '../kit.js'
import {rollsOf} from './clockRoll.js'

// Middle lines of the two rings of gold.
export const RIM=3.02,MINUTES=2.535

// What is written on the dial: Roman numerals and the wheels behind the glass.
// A numeral is up to four letters, 1 is I, 2 is V, 3 is X.
const numerals=['1','11','111','12','2','21','211','2111','13','3','31','311']
export const SIGNS=numerals.flatMap(n=>Array.from({length:4},(_,i)=>+(n[i]??0)))
export const signs=gl`
uniform vec4 signs[12];
const float TALL=.25;
float letterAt(vec2 p,float what){
  float y=abs(p.y)-TALL,foot=abs(abs(p.y)-TALL+.016)-.016,lean=p.y/TALL*.118;
  // The first stroke of V and X is broad, the second one narrow, as a flat pen
  // draws them. Serifs end every stroke.
  if(what<1.5)return min(max(abs(p.x)-.036,y),max(foot,abs(p.x)-.064));
  if(what<2.5){
    float half1=(p.y/TALL+1.)*.062,d=max(min((abs(p.x+half1)-.040),(abs(p.x-half1)-.017))*.95,y);
    return min(d,max(max(foot,abs(abs(p.x)-.124)-.056),-p.y));
  }
  return min(max(min(abs(p.x+lean)-.041,abs(p.x-lean)-.017)*.91,y),max(foot,abs(abs(p.x)-.118)-.054));
}
float wideOf(float what){return what<.5?0.:what<1.5?.142:.315;}
// Distance to the numeral of the hour (0 is I, 11 is XII), below zero inside.
float numeralAt(vec2 q,int hour){
  vec4 row=signs[hour];
  float x=q.x+.5*(wideOf(row.x)+wideOf(row.y)+wideOf(row.z)+wideOf(row.w)),d=9.;
  for(int i=0;i<4;i++){
    float w=wideOf(row[i]);
    if(w<=0.)break;
    if(abs(x-.5*w)<.35)d=min(d,letterAt(vec2(x-.5*w,q.y),row[i]));
    x-=w;
  }
  return d;
}
`

// Three wheels in mesh. A tooth is as large on one as on the other.
const TOOTH=.0325
const trains=[{at:[-.58,.52],teeth:[40,26,16],ways:[-.62,-2.0]},{at:[.50,.62],teeth:[36,30,18],ways:[-2.55,-.55]},{at:[-.20,-.66],teeth:[42,20,24],ways:[.72,2.35]}]
// A small wheel nobody sees until the clock breaks.
const SPARE=[-.9,-.9,13]
export function trainOf({layout,roll}){
  const {at,ways}=trains[layout],teeth=[...trains[layout].teeth],radii=teeth.map(n=>n*TOOTH),seats=[at]
  for(const [i,w] of ways.entries()){const far=radii[i]+radii[i+1]+.012,[x,y]=seats[i];seats.push([x+Math.cos(w)*far,y+Math.sin(w)*far])}
  teeth.push(SPARE[2]);radii.push(SPARE[2]*TOOTH);seats.push(SPARE.slice(0,2))
  const gears={value:seats.map(([x,y],i)=>new Vector4(x,y,radii[i],0))},rolls={value:rollsOf(roll,seats)}
  // One step is two teeth of the first wheel. A tooth of one always meets a
  // gap of the next.
  const set=(steps,t)=>{
    let angle=(steps*2+t*.10)*2*Math.PI/teeth[0]
    gears.value[0].w=angle
    for(const [i,w] of ways.entries()){angle=w+Math.PI-(Math.PI-teeth[i]*(w-angle))/teeth[i+1];gears.value[i+1].w=angle%(2*Math.PI)}
  }
  return {uniforms:{gears,rolls,teeth:{value:teeth}},teeth,radii,set}
}
export const wheels=gl`
uniform vec4 gears[4],teeth;
// Light of a wheel: its edge, its inner rim, its spokes and a thin body.
// Seen from its own middle, before it has turned.
float wheelOf(vec2 q,int i,float px){
  vec4 g=gears[i];
  float r=length(q);
  if(r>g.z+.09)return 0.;
  float a=atan(q.y,q.x+1e-6),n=teeth[i],out1=r-g.z-.030*clamp(2.4*cos(n*a),-1.,1.),rim=r-g.z+.17,hub=r-.17;
  float s=6.2831853/(i==0?6.:5.),spoke=abs(mod(a+.35*(r-.2)/g.z+.5*s,s)-.5*s)*r-mix(.050,.026,r/g.z);
  float hole=max(max(rim,-hub),-spoke),body1=out1<0.&&hole>0.?1.:0.;
  return hair(out1,.0075,px)+.85*hair(hole,.0055,px)+.09*body1+.6*hair(r-g.z+.085,.003,px)+.8*hair(r-.075,.006,px);
}
float wheelAt(vec2 p,int i,float px){vec2 q=p-gears[i].xy;return length(q)>gears[i].z+.09?0.:wheelOf(spun(-gears[i].w)*q,i,px);}
`
