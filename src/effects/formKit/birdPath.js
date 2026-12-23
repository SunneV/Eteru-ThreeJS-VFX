import {DataTexture,FloatType,HalfFloatType,LinearFilter,NearestFilter,Quaternion,RGBAFormat,Vector3} from 'three'
import {heaves,strokeSum} from './birdWings.js'

// The flight of the phoenix, worked out once in JavaScript: the body is a mass
// that its strokes throw upwards and that falls, the wings are chains that hang
// on it, see birdWings.js. The shader reads both from two small maps, a camera
// or a combat asks `birdPlace`. Moments are seconds of the take; `prey` is where
// it strikes, seen from the middle of the circle.
// It lands as a feather, rises as a bud, opens, climbs, shows itself in front
// of the sun that bursts behind it, cries, leaves for the dive and hits. Out of
// the ashes a feather is reborn that ends where the first one began.
export const BIRD={take:17.4,lands:1.7,rises:2.45,opens:4,climbs:7.15,soars:8.85,bursts:9.42,shows:9.95,cries:11.15,leaves:12.3,hits:14.05,reborn:15.1}
const {rises,opens,climbs,shows,cries,leaves,hits}=BIRD
// Strokes of the wings (start, seconds, strength): two on the spot, three that
// carry it up, one slow one that falls together with its cry.
export const strokes=[[4.88,1.2,1],[5.86,1.1,1.05],[6.70,1.02,1.4],[7.54,.86,1.3],[8.2,.76,1.2],[10.26,1.14,1]]
export const beatOf=T=>strokeSum(strokes,T)
const hover=5.9,summit=21.6,low=.35,rate=120
export const held=x=>Math.min(1,Math.max(0,x)),eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}

// Height of the body until it leaves. The air under the wings pushes it up,
// its weight pulls it down all the time, so it sinks while they rise. On the
// spot and in front of the sun it also holds itself.
let heights
function climb(push){
  const out=new Float64Array(Math.ceil((leaves+.5-opens)*rate)+2)
  let y=hover,v=0,peak=0
  for(let i=0;i<out.length;i++){
    out[i]=y
    const T=opens+i/rate,load=beatOf(T)[2],free=eased(climbs-.05,climbs+.2,T)*(1-eased(shows-.35,shows+.25,T)),goal=T<8.5?hover:summit
    const holds=(1-free)*(5.2*(goal-y)-2.7*v+9.8*(1-.9*held(load)))
    v+=(load*(T<climbs-.2||T>shows?13:push)-9.8-.10*v*free+holds)/rate
    y+=v/rate
    if(T<shows)peak=y
  }
  return {out,peak}
}
function heightAt(T){
  if(!heights){
    let a=10,b=90
    for(let i=0;i<22;i++){const m=(a+b)/2;if(climb(m).peak<summit)a=m;else b=m}
    heights=climb(b).out
  }
  const x=held((T-opens)*rate/(heights.length-1))*(heights.length-1),i=Math.min(heights.length-2,Math.floor(x))
  return heights[i]+(heights[i+1]-heights[i])*(x-i)-8.4*(1-eased(rises,opens,T))
}
// Which way it dives over the ground, and how far it backs off for that.
function courseOf(prey){
  const far=Math.hypot(prey.x,prey.z),x=far>.5?prey.x/far:0,z=far>.5?prey.z/far:1
  return {x,z,back:Math.min(0,far-5.2)}
}
const fallen=T=>held((T-leaves)/(hits-leaves))**1.65
// Along the dive (m over the ground, height) for its four points of control.
function divePoints({back},prey,far){
  const top=heightAt(leaves)
  return [[back,top],[back+2.6,top+1.1],[far-1.5,prey.y+low+9],[far,prey.y+low]]
}
// The way up, aside of its axis: straight, once round it like a hawk in warm
// air, or thrown from side to side by its strokes.
function strays({heading,climb=0},T,out){
  const u=held((T-climbs)/(shows+.1-climbs)),wide=Math.sin(Math.PI*u)**2,a=2*Math.PI*(u*u*(3-2*u))*heading
  if(climb===1){out[0]=3.9*wide*Math.sin(a);out[1]=-3.9*wide*Math.cos(a)}
  else if(climb===2){out[0]=heading*5.4*wide*Math.sin(2*Math.PI*u);out[1]=0}
  else out[0]=out[1]=0
  return out
}
// The dive that comes in from one side leaves its course for that.
const sideOf=({heading,dive=0})=>dive===2?[0,4.5*heading,6.4*heading,0]:[0,0,0,0]
const stray=[0,0]
// The bird: {heading,climb,dive}, the last two are versions 0 to 2.
export function birdPlace(T,bird,prey,out){
  const c=courseOf(prey),far=Math.hypot(prey.x,prey.z),aside=far>.5?0:1
  let along=c.back*eased(climbs,shows+.2,T),y=heightAt(Math.min(T,leaves)),off=0
  if(T>leaves){
    const q=fallen(T),p=1-q,w=[p*p*p,3*p*p*q,3*p*q*q,q*q*q],P=divePoints(c,prey,far*(1-aside)),side=sideOf(bird)
    along=y=0
    P.forEach(([a,b],i)=>{along+=w[i]*a;y+=w[i]*b;off+=w[i]*side[i]})
  }
  strays(bird,T,stray)
  return out.set(c.x*along+c.z*off+stray[0],y,c.z*along-c.x*off+stray[1])
}
const lean=new Quaternion(),level=new Vector3(),early=[0,0],late=[0,0]
// Turn of the body as a quaternion. It stands upright, spins once round itself
// while it shoots up, leans into its curves, draws back for its cry and tips
// over head first when it leaves.
export function birdTurn(T,bird,prey,out){
  const {heading,climb=0,dive=0}=bird,c=courseOf(prey),t=Math.min(T,hits),far=Math.hypot(prey.x,prey.z)>.5?Math.hypot(prey.x,prey.z):0
  let tip=-.10*eased(climbs,climbs+.5,t)*(1-eased(shows-.2,shows+.7,t))-.2*eased(cries-.6,cries-.1,t)*(1-eased(cries+.6,cries+1.1,t))+.12*eased(cries-.08,cries+.12,t)*(1-eased(cries+.3,cries+.9,t)),x1=c.x,z1=c.z
  if(t>leaves-.25){
    const q=fallen(Math.max(leaves,t)),p=1-q,P=divePoints(c,prey,far),w=[p*p,2*p*q,q*q]
    const side=sideOf(bird)
    let a=0,b=0,d=0
    w.forEach((k,i)=>{a+=k*(P[i+1][0]-P[i][0]);b+=k*(P[i+1][1]-P[i][1]);d+=k*(side[i+1]-side[i])})
    const over=Math.hypot(a,d)
    if(over>1e-6){x1=(c.x*a+c.z*d)/over;z1=(c.z*a-c.x*d)/over}
    tip+=Math.atan2(over,b)*eased(leaves-.25,leaves+.62,t)-.16*Math.sin(Math.PI*held((t-leaves+.75)/.6))
  }
  // One that swings from side to side never turns its back.
  const spin=heading*(2.7*(1-eased(rises,opens,t))+(climb===2?0:2*Math.PI)*eased(climbs+.7,shows+.3,t)+.36*Math.sin(Math.PI*held((t-leaves)/1.3))+(dive===1?7.6:1.2)*held((t-leaves-.5)/(hits-leaves-.5))**(dive===1?1.5:2))
  // First the spin round its own height, then the tip over the level axis.
  const sy=Math.sin(spin/2),cy=Math.cos(spin/2),s=Math.sin(tip/2),k=Math.cos(tip/2),x=z1*s,z=-x1*s
  out.set(x*cy-z*sy,k*sy,z*cy+x*sy,k*cy)
  strays(bird,t-.05,early);strays(bird,t+.05,late)
  const vx=(late[0]-early[0])*10,vz=(late[1]-early[1])*10,fast=Math.hypot(vx,vz)
  return fast>1e-4?out.premultiply(lean.setFromAxisAngle(level.set(vz/fast,0,-vx/fast),Math.min(.6,.05*fast))):out
}

// The maps: one column is a moment, 60 a second.
export const FLOWN={from:2.4,hz:60}
const {from,hz}=FLOWN,until=hits+.36,columns=Math.ceil((until-from)*hz)+1
function bake({prey,pairs,reach,tall,...bird}){
  const place=new Float32Array(columns*2*4),rows=pairs.length*24
  const wings=heaves({from,hz,columns,rows,pairs,reach,tall,strokes,BIRD,place:(T,out)=>birdPlace(T,bird,prey,out),turn:(T,out)=>birdTurn(T,bird,prey,out),write:(i,p,q)=>{
    place.set([p.x,p.y,p.z,0],i*4)
    place.set([q.x,q.y,q.z,q.w],(columns+i)*4)
  }})
  const map=(data,h,type,filter)=>{
    const texture=new DataTexture(data,columns,h,RGBAFormat,type)
    texture.minFilter=texture.magFilter=filter
    texture.needsUpdate=true
    return texture
  }
  return {bodyMap:map(place,2,FloatType,NearestFilter),wingMap:map(wings,rows,HalfFloatType,LinearFilter),summit:birdPlace(leaves-1,bird,prey,new Vector3())}
}
// The flights of one bird, one for each place it strikes. A combat names its
// places when it is built, so none is worked out in the middle of a fight.
export function birdFlights(bird,places){
  const flights=new Map(),to=prey=>{
    const key=[prey.x,prey.y,prey.z].map(v=>v.toFixed(3)).join()
    if(!flights.has(key))flights.set(key,bake({...bird,prey}))
    return flights.get(key)
  }
  places.forEach(to)
  return {to,dispose(){for(const {bodyMap,wingMap} of flights.values()){bodyMap.dispose();wingMap.dispose()}}}
}
const f=x=>x.toFixed(3)
export const birdPath=`
uniform float heading;
uniform vec3 prey;
uniform sampler2D bodyMap,wingMap;
float held(float x){return clamp(x,0.,1.);}
vec4 bodyAt(float T,int row){
  float x=clamp((T-${f(from)})*${f(hz)},0.,${f(columns-1.001)}),i=floor(x);
  return mix(texelFetch(bodyMap,ivec2(int(i),row),0),texelFetch(bodyMap,ivec2(int(i)+1,row),0),x-i);
}
vec3 birdAt(float T){return bodyAt(T,0).xyz;}
vec3 turnBy(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 birdTurned(float T,vec3 v){return turnBy(normalize(bodyAt(T,1)),v);}
// How much it is on its way: 1 in the climb and in the dive.
float flies(float T){return smoothstep(${f(climbs+.05)},${f(climbs+.6)},T)*(1.-smoothstep(${f(shows-.45)},${f(shows+.25)},T))+smoothstep(${f(leaves-.1)},${f(leaves+.5)},T);}
vec4 nodeAt(float row,float T){return textureLod(wingMap,vec2(((T-${f(from)})*${f(hz)}+.5)/${f(columns)},(row+.5)/float(textureSize(wingMap,0).y)),0.);}
// A place on the arm (kind 0) or on the line of the feather tips (kind 1).
// w: the scale of the pair, or how hard the air presses under the wing.
vec4 wingAt(float kind,float k,float side,float s,float T){
  float base=((k*2.+step(0.,side))*2.+kind)*6.,g=held(s)*5.,i=min(4.,floor(g)),u=g-i;
  vec4 b=nodeAt(base+i,T),c=nodeAt(base+i+1.,T),a=i>.5?nodeAt(base+i-1.,T):2.*b-c,d=i<3.5?nodeAt(base+i+2.,T):2.*c-b;
  return .5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u);
}
`
