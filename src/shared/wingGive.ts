import {DataUtils} from 'three'
import {COLUMNS,J} from './wings/flight.js'
import {wingAt} from './wings/index.js'

// How far a feather gives way. The masses of wings/flight.js hang on their arm
// like threads, and a hard stroke throws them as far as it will: at the blow the
// ends roll in and the last feathers catch the front edge up, so a wing would be
// shut to a stick in the very moment it should stand widest. Quills and the
// flesh they grow in hold them. `bend`: how far the tip of an arm may stay
// behind its middle, `close`: how far the last feathers may come up to the front
// edge, both in radians. The other way, open, and to the front and back they are
// free as far as a real one would follow, and one that is whirled round (it swings
// far to the front or back then) goes with the front edge. `part`: how far the air
// of a hard stroke parts the feathers. A wing that is still folded is as closed
// and as bent as its muscles hold it.
const middle=.35,least=.3,wide=.5,wild=.4,number=x=>x.toFixed(4)

// GLSL, for a renderer that has wingCarry(name) already. It puts a point in its
// place as <name>Carry() does. `late`: seconds that this feather comes after the
// front edge.
export const wingGive=(name,{bend=.55,close=.2,part=0}={})=>`
vec3 ${name}Give(vec3 p,vec3 shoulder,float side,float reach,float s,float v,float t,float late){
  float along=${number(least)}+${number(1-least)}*s,folded=2.*(1.-${name}Life(t).x);
  float far=(${number(bend)}+folded)*s+.001,near=(${number(.4*close)}+folded)*v,last=${number(.6*close)}*v+.001,open=${number(wide)}*v+folded+.001;
  vec4 own=${name}At(side,along,v,t-late);
  float arm=${name}At(side,${number(middle)},0.,t).x,edge=${name}At(side,along,0.,t).x,calm=1./(1.+${number(wild)}*own.y*own.y*own.y*own.y),over=(own.x-edge-near)*calm;
  float a=side*(arm+far*tanh((edge-arm)/far)+near+(over>0.?last*(1.-exp(-over/last)):over/sqrt(1.+over*over/(open*open)))${part?`-${number(part)}*v*clamp(own.w,0.,1.2)`:''});
  vec3 q=p-shoulder;
  float l=length(q.xy),least=.3+folded,size=1.+calm*(own.z<0.?-least*(1.-exp(own.z/least)):own.z);
  q.xy=size*vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));
  q.z+=own.y*calm*l;
  return ${name}Hold(shoulder+q,shoulder,reach,t-late);
}`

// The same in JavaScript: turn round the shoulder, sweep, length.
export function givenAt(flight,side,s,v,t,late,{bend=.55,close=.2,part=0}={}){
  const {data}=flight.map.image,{seconds,loop}=flight.plan,x=loop?(t/seconds%1+1)%1*COLUMNS:Math.min(1,Math.max(0,t/seconds))*(COLUMNS-1),i=Math.floor(x)
  const opened=n=>DataUtils.fromHalfFloat(data[((4*J+1)*COLUMNS+(loop?n%COLUMNS:Math.min(COLUMNS-1,n)))*4]),folded=2*(1-opened(i)-(opened(i+1)-opened(i))*(x-i))
  const along=least+(1-least)*s,far=(bend+folded)*s+.001,near=(.4*close+folded)*v,last=.6*close*v+.001,open=wide*v+folded+.001,short=.3+folded
  const own=wingAt(flight,side,along,v,t-late),arm=wingAt(flight,side,middle,0,t)[0],edge=wingAt(flight,side,along,0,t)[0],calm=1/(1+wild*own[1]**4),over=(own[0]-edge-near)*calm
  const turn=arm+far*Math.tanh((edge-arm)/far)+near+(over>0?last*(1-Math.exp(-over/last)):over/Math.hypot(1,over/open))-part*v*Math.min(1.2,Math.max(0,own[3]))
  return [turn,own[1]*calm,1+calm*(own[2]<0?-short*(1-Math.exp(own[2]/short)):own[2])]
}

// A wing that a stroke lays flat would leave the picture. Its feathers come
// nearer to the shoulder then, as if the arm bent to the viewer: whole ones, so
// that no feather is rolled in at its end. `q` starts at the shoulder, `most` is
// how far to the side a feather of the length `reach` gets.
export const wingKept=`
vec2 wingKept(vec2 q,float reach,float most){
  float x=q.x/(length(q)+.0001)*reach/most;
  x*=x;
  return q/sqrt(sqrt(1.+x*x));
}`
export function keptAt(x,y,reach,most){
  const k=(1+(x/(Math.hypot(x,y)+.0001)*reach/most)**4)**-.25
  return [x*k,y*k]
}
