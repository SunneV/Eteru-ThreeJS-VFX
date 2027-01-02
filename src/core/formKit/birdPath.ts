import {DataTexture,FloatType,HalfFloatType,LinearFilter,NearestFilter,Quaternion,RGBAFormat,Vector3} from 'three'
import {birdRound} from './birdRound.js'
import {heaves,strokeSum} from './birdWings.js'

// The flight of the phoenix, worked out once in JavaScript: the body is a mass
// that its strokes throw upwards and that falls, the wings are chains that hang
// on it, see birdWings.js. The shader reads both from two small maps, a camera
// or a combat asks `birdPlace`. Moments are seconds of the take; `prey` is where
// it strikes, seen from the middle of the circle.
// It lands as a feather, rises as a bud and opens. One stroke throws it off the
// spot (climbs), it tears round the valley, lays its wings back and shoots up
// (soars), and stops dead with its wings thrown open (stops): the sun bursts out
// of that blow behind it. It shows itself, cries, leaves for the dive and hits.
// Out of the ashes a feather is reborn that ends where the first one began.
export const BIRD={take:18.6,lands:1.7,rises:2.45,opens:4,climbs:6.1,soars:9.68,stops:10.3,bursts:10.5,shows:10.6,cries:11.95,leaves:13,hits:14.4,reborn:16}
const {rises,opens,climbs,soars,stops,cries,leaves,hits}=BIRD
// Strokes of the wings (start, seconds, strength): one on the spot, the one that
// throws it off, four on its way round, one slow one that falls together with
// its cry.
export const strokes=[[4.72,1.05,1],[5.6,.98,1.6],[6.5,.94,1.2],[7.36,.96,1.05],[8.26,.94,1.1],[9.02,.86,1.4],[11.06,1.14,1]]
export const beatOf=T=>strokeSum(strokes,T)
const hover=5.9,low=.35,rate=120
export const held=x=>Math.min(1,Math.max(0,x)),eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}

// It gets as big as its wings ask for before it leaves the ground, by `grow`.
export const grownBy=(T,grow=0)=>1+grow*eased(opens,climbs,T)
// Height of the body until it leaves. The air under the wings pushes it up,
// its weight pulls it down all the time, so it sinks while they rise. On the
// spot and in front of the sun it also holds itself. What it had of its speed
// when it stopped throws it a little too high.
function heave(from,to,start,goal,kick){
  const out=new Float64Array(Math.ceil((to-from)*rate)+2)
  let y=start,v=kick
  for(let i=0;i<out.length;i++){
    out[i]=y
    const load=beatOf(from+i/rate)[2]
    v+=(load*13-9.8+5.2*(goal-y)-2.7*v+9.8*(1-.9*held(load)))/rate
    y+=v/rate
  }
  return T=>{const x=held((T-from)*rate/(out.length-1))*(out.length-1),i=Math.min(out.length-2,Math.floor(x));return out[i]+(out[i+1]-out[i])*(x-i)}
}
// Everything of one bird that does not depend on where it strikes.
const flown=new Map()
function flightOf({heading,climb=0,wide=1}){
  const key=[heading,climb,wide].join()
  if(!flown.has(key)){
    const summit=wide<1?21.6:27,early=heave(opens,climbs,hover,hover,0),low1=early(climbs),round=birdRound({heading,climb,wide},{from:climbs,to:stops,low:low1,top:summit}),late=heave(stops,leaves+.5,summit,summit,3.4),p=new Vector3()
    // Each stroke lifts it a little on its way round.
    const beats=T=>.55*(beatOf(T-.10)[2]-.35)*eased(climbs+.2,climbs+.7,T)*(1-eased(soars-.2,soars+.1,T))
    flown.set(key,{round,height:T=>T<climbs?early(T)-8.4*(1-eased(rises,opens,T)):T<stops?round.place(T,p).y+beats(T):late(T)})
  }
  return flown.get(key)
}
// Which way it dives over the ground, and how far it backs off for that.
function courseOf(prey){
  const far=Math.hypot(prey.x,prey.z),x=far>.5?prey.x/far:0,z=far>.5?prey.z/far:1
  return {x,z,back:Math.min(0,far-5.2)}
}
const fallen=T=>held((T-leaves)/(hits-leaves))**2.05
// Along the dive (m over the ground, height) for its four points of control.
function divePoints({back},prey,far,top){
  return [[back,top],[back+2.6,top+1.1],[far-1.5,prey.y+low+9],[far,prey.y+low]]
}
// The dive that comes in from one side leaves its course for that.
const sideOf=({heading,dive=0})=>dive===2?[0,4.5*heading,6.4*heading,0]:[0,0,0,0]
const aside1=new Vector3()
// The bird: {heading,climb,dive,wide,grow}: which way round, two versions 0 to 2,
// how much room there is for its round and how much bigger it gets.
export function birdPlace(T,bird,prey,out){
  const c=courseOf(prey),far=Math.hypot(prey.x,prey.z),aside=far>.5?0:1,{round,height}=flightOf(bird)
  let along=c.back*eased(climbs,stops,T),y=height(Math.min(T,leaves)),off=0
  if(T>leaves){
    const q=fallen(T),p=1-q,w=[p*p*p,3*p*p*q,3*p*q*q,q*q*q],P=divePoints(c,prey,far*(1-aside),y),side=sideOf(bird)
    along=y=0
    P.forEach(([a,b],i)=>{along+=w[i]*a;y+=w[i]*b;off+=w[i]*side[i]})
  }
  if(T>climbs&&T<stops)round.place(T,aside1);else aside1.set(0,0,0)
  return out.set(c.x*along+c.z*off+aside1.x,y,c.z*along-c.x*off+aside1.z)
}
const own=new Quaternion()
// Turn of the body as a quaternion. It stands upright on the spot, lies in the
// air on its way round, turns once round itself while it shoots up, draws back
// for its cry and tips over head first when it leaves.
export function birdTurn(T,bird,prey,out){
  const {heading,dive=0}=bird,c=courseOf(prey),t=Math.min(T,hits),far=Math.hypot(prey.x,prey.z)>.5?Math.hypot(prey.x,prey.z):0,{round,height}=flightOf(bird)
  // It leans back against the air when it stops.
  const u=t-stops,brake=u>0?-.34*Math.exp(-u*3.6)*Math.sin(Math.min(Math.PI,u*7.5)):0
  let tip=brake-.2*eased(cries-.6,cries-.1,t)*(1-eased(cries+.35,leaves-.25,t))+.12*eased(cries-.08,cries+.12,t)*(1-eased(cries+.3,cries+.8,t)),x1=c.x,z1=c.z
  if(t>leaves-.25){
    const q=fallen(Math.max(leaves,t)),p=1-q,P=divePoints(c,prey,far,height(leaves)),w=[p*p,2*p*q,q*q]
    const side=sideOf(bird)
    let a=0,b=0,d=0
    w.forEach((k,i)=>{a+=k*(P[i+1][0]-P[i][0]);b+=k*(P[i+1][1]-P[i][1]);d+=k*(side[i+1]-side[i])})
    const over=Math.hypot(a,d)
    if(over>1e-6){x1=(c.x*a+c.z*d)/over;z1=(c.z*a-c.x*d)/over}
    tip+=Math.atan2(over,b)*eased(leaves-.25,leaves+.62,t)-.16*Math.sin(Math.PI*held((t-leaves+.75)/.6))
  }
  const spin=heading*(2.7*(1-eased(rises,opens,t))+2*Math.PI*eased(soars-.02,stops+.02,t)+.36*Math.sin(Math.PI*held((t-leaves)/1.3))+(dive===1?7.6:1.2)*held((t-leaves-.5)/(hits-leaves-.5))**(dive===1?1.5:2))
  // First the spin round its own height, then the tip over the level axis.
  const sy=Math.sin(spin/2),cy=Math.cos(spin/2),s=Math.sin(tip/2),k=Math.cos(tip/2),x=z1*s,z=-x1*s
  if(t>climbs&&t<stops)return out.copy(round.turn(t,own)).multiply(own.set(0,sy,0,cy))
  return out.set(x*cy-z*sy,k*sy,z*cy+x*sy,k*cy)
}

// The maps: one column is a moment, 60 a second.
export const FLOWN={from:2.4,hz:60}
const {from,hz}=FLOWN,until=hits+.36,columns=Math.ceil((until-from)*hz)+1
const mapOf=(data,columns,h,type,filter)=>{
  const texture=new DataTexture(data,columns,h,RGBAFormat,type)
  texture.minFilter=texture.magFilter=filter
  texture.needsUpdate=true
  return texture
}
// A flight that is written elsewhere: maps {from,hz,columns}, place(T,out) and
// turn(T,out), size(T): metres of the world in one of the bird, the three rows of
// what it does `acting(T)` (see birdPathOf), its strokes and its wings `acts`.
export function bakeFlight({maps:{from,hz,columns},place,turn,size,acting,strokes,acts,pairs,reach}){
  const way=new Float32Array(columns*5*4),rows=pairs.length*24
  const wings=heaves({from,hz,columns,rows,pairs,reach,tall:size,strokes,acts,place,turn,write:(i,p,q)=>{
    const [a,b,c]=acting(from+i/hz)
    way.set([p.x,p.y,p.z,0],i*4);way.set([q.x,q.y,q.z,q.w],(columns+i)*4);way.set(a,(columns*2+i)*4);way.set(b,(columns*3+i)*4);way.set(c,(columns*4+i)*4)
  }})
  return {bodyMap:mapOf(way,columns,5,FloatType,NearestFilter),wingMap:mapOf(wings,columns,rows,HalfFloatType,LinearFilter)}
}
function bake({prey,pairs,reach,tall,grow=0,...bird}){
  const place=new Float32Array(columns*2*4),rows=pairs.length*24
  const wings=heaves({from,hz,columns,rows,pairs,reach,tall:T=>tall*grownBy(T,grow),strokes,BIRD,place:(T,out)=>birdPlace(T,bird,prey,out),turn:(T,out)=>birdTurn(T,bird,prey,out),write:(i,p,q)=>{
    place.set([p.x,p.y,p.z,0],i*4)
    place.set([q.x,q.y,q.z,q.w],(columns+i)*4)
  }})
  return {bodyMap:mapOf(place,columns,2,FloatType,NearestFilter),wingMap:mapOf(wings,columns,rows,HalfFloatType,LinearFilter),summit:birdPlace(leaves-1,bird,prey,new Vector3())}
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
// GLSL of a flight. Marks are the moments of the take, maps: where its columns
// begin, how many a second, how many. One that is `acted` brings three more rows
// of its map: how much it flies, strains, draws breath and cries, how far its
// wings are closed, how burnt it is, how big and where it looks, and what it
// spits at: the way there in its own space and how much its neck obeys.
// Its columns may also begin at a uniform: then one program flies several maps.
export const birdPathOf=({opens,climbs=undefined,stops,leaves},{from,hz,columns},acted?)=>{const start=typeof from==='string'?from:f(from);return `
uniform float heading,tall,grow${typeof from==='string'?','+from:''};
uniform vec3 prey;
uniform sampler2D bodyMap,wingMap;
float held(float x){return clamp(x,0.,1.);}
vec4 bodyAt(float T,int row){
  float x=clamp((T-${start})*${f(hz)},0.,${f(columns-1.001)}),i=floor(x);
  return mix(texelFetch(bodyMap,ivec2(int(i),row),0),texelFetch(bodyMap,ivec2(int(i)+1,row),0),x-i);
}
// Metres of the world in one of the bird.
${acted?'float tallAt(float T){return tall*bodyAt(T,3).z;}':`float tallAt(float T){return tall*(1.+grow*smoothstep(${f(opens)},${f(climbs)},T));}`}
vec3 birdAt(float T){return bodyAt(T,0).xyz;}
vec3 turnBy(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 birdTurned(float T,vec3 v){return turnBy(normalize(bodyAt(T,1)),v);}
// How much it is on its way: 1 in the climb and in the dive.
${acted?'float flies(float T){return bodyAt(T,2).x;}':`float flies(float T){return smoothstep(${f(climbs+.02)},${f(climbs+.4)},T)*(1.-smoothstep(${f(stops-.04)},${f(stops+.30)},T))+smoothstep(${f(leaves-.1)},${f(leaves+.5)},T);}`}
vec4 nodeAt(float row,float T){return textureLod(wingMap,vec2(((T-${start})*${f(hz)}+.5)/${f(columns)},(row+.5)/float(textureSize(wingMap,0).y)),0.);}
// A place on the arm (kind 0) or on the line of the feather tips (kind 1).
// w: the scale of the pair, or how hard the air presses under the wing.
vec4 wingAt(float kind,float k,float side,float s,float T){
  float base=((k*2.+step(0.,side))*2.+kind)*6.,g=held(s)*5.,i=min(4.,floor(g)),u=g-i;
  vec4 b=nodeAt(base+i,T),c=nodeAt(base+i+1.,T),a=i>.5?nodeAt(base+i-1.,T):2.*b-c,d=i<3.5?nodeAt(base+i+2.,T):2.*c-b;
  return .5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u);
}
`}
export const birdPath=birdPathOf(BIRD,{from,hz,columns})
