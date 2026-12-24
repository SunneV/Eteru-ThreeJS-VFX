import {ClampToEdgeWrapping,DataTexture,DataUtils,HalfFloatType,LinearFilter,RGBAFormat,RepeatWrapping,Vector4} from 'three'
import {COLUMNS,J,ROWS,flyWings} from './flight.js'
import {sailFeathers} from './sail.js'
export {wingCarry} from './carry.js'
export {sailCarry} from './sail.js'
export {COLUMNS,ROWS,flyWings,wingPlan} from './flight.js'

// Flights that were asked for last. Effects with the same key share one map. An
// effect that goes frees it on the card like any texture of its own, the
// numbers stay here and are sent again for the next one.
const kept=new Map(),most=64
function once(work,options,make){
  const key=work+JSON.stringify(options,(_,v)=>typeof v==='number'?+v.toFixed(4):v)
  let flight=kept.get(key)
  if(flight)kept.delete(key)
  else{
    flight=make()
    if(kept.size>=most)kept.delete(kept.keys().next().value)
  }
  kept.set(key,flight)
  return flight
}
function texture(data,loop){
  const half=new Uint16Array(data.length)
  for(let i=0;i<data.length;i++)half[i]=DataUtils.toHalfFloat(data[i])
  const map=new DataTexture(half,COLUMNS,ROWS,RGBAFormat,HalfFloatType)
  map.minFilter=map.magFilter=LinearFilter
  map.wrapS=loop?RepeatWrapping:ClampToEdgeWrapping
  map.needsUpdate=true
  return map
}
const uniformsOf=(name,map,take)=>({[name+'Map']:{value:map},[name+'Take']:{value:take}})

// wingFlight(options) works out one pair of wings on a body, see flight.js:
//   seconds   length of the flight
//   seed      rhythm: number, moments and strength of the strokes, left against
//             right, and how it leaves
//   opens     when it unfolds (0)
//   hits      moments at which the effect has its blow, the first one gets the
//             heaviest stroke. None: the seed places it
//   leaves    when it goes, with a last hard stroke or limp. None: it stays
//   loop      the end runs into the start; no opening, no leaving
//   beats     most strokes (2 to 4 by the seed), the last one not counted
//   size      reach in metres (4): a bigger wing is slower
//   lead,trail   resting angles of the front edge and of the last feathers,
//             counted up from the level outward (.72, -1)
//   fold      angle at which the closed wing lies (-1.3, down along the body)
//   swing     how far the strokes go (1)
//   keeps     1: what a stroke closed stays closed, as a fist (0)
//   loose     how freely the body moves, 0 for one that is rooted (1)
//   low,high  angles at which the front edge comes to a soft stop: the ground,
//             the other wing over the head (none, 1.56)
// Gives {map,plan,uniforms}. `uniforms` are for wingCarry() of carry.js, give
// the same `name` to both. `plan.strokes` are [moment it lands, seconds,
// strength]: a sound or a lamp can follow them.
export function wingFlight({name='wing',...options}){
  const {map,plan,take}=once('wing',options,()=>{
    const {data,plan}=flyWings(options),{lead=.72,trail=-1}=options,wide=lead-trail
    return {map:texture(data,plan.loop),plan,take:new Vector4(plan.seconds,plan.loop?1:0,lead,Math.sign(wide||1)*Math.max(.05,Math.abs(wide)))}
  })
  return {map,plan,uniforms:uniformsOf(name,map,take)}
}

// The same numbers in JavaScript, for wings made of meshes and for lamps, sounds
// and cameras that go with them. `flight` is what wingFlight() gave.
function rowAt({map,plan},line,t,out){
  const data=map.image.data,x=plan.loop?(t/plan.seconds%1+1)%1*COLUMNS:Math.min(1,Math.max(0,t/plan.seconds))*(COLUMNS-1),i=Math.floor(x),u=x-i
  const cell=(n,k)=>DataUtils.fromHalfFloat(data[(line*COLUMNS+(plan.loop?(n+COLUMNS)%COLUMNS:Math.min(COLUMNS-1,Math.max(0,n))))*4+k])
  for(let k=0;k<4;k++){
    const a=cell(i-1,k),b=cell(i,k),c=cell(i+1,k),d=cell(i+2,k)
    out[k]=.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u)
  }
  return out
}
// Turn round the shoulder, sweep, stretch and load of the air at a place of the
// wing: `side` -1 or 1, s along the arm, v from the quill to the tip.
export function wingAt(flight,side,s,v,t){
  const x=Math.min(J-1,Math.max(0,s*J-1)),i=Math.min(J-2,Math.floor(x)),u=x-i,out=[0,0,0,0]
  for(const [line,share] of [[i,(1-u)*(1-v)],[i+1,u*(1-v)],[i+J,(1-u)*v],[i+1+J,u*v]]){
    if(share)rowAt(flight,line+(side<0?0:2*J),t,[]).forEach((x,k)=>out[k]+=x*share)
  }
  return out
}
// Height as a share of the reach, lean, push of the air, tilt of the body.
export const bodyAt=(flight,t)=>rowAt(flight,4*J,t,[0,0,0,0])

// sailFlight(options) works out single feathers in the draught, see sail.js:
// {name,seed,seconds,centres,gusts,loop,rests}. For sailCarry(name).
export function sailFlight({name='sail',...options}){
  const {map,take}=once('sail',options,()=>({map:texture(sailFeathers(options),options.loop),take:new Vector4(options.seconds,options.loop?1:0,0,1)}))
  return {map,uniforms:uniformsOf(name,map,take)}
}
