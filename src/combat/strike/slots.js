import * as T from 'three'
import {sat,stream} from '../plan.js'

// Every contact is one strike. The layers of a strike are drawn in single
// batches, so the number of draws does not grow with the number of hits.
export const live=6
export const scars=12
export const scarLife=4.6
const fastLife=1.7

// Reach of a strike in metres. A person is two metres tall, and a blow that
// barely covers the person it hits reads as a spark.
const powers={quick:2.5,normal:3.3,heavy:4.7,ultimate:6.6}
const shares={slash:.92,wave:1,beam:.9,lightning:.92,orb:1,volley:.52,bow:.62,crossbow:.66,meteor:1.5,special:1.45}
// What the light turns to at its tips, as a turn of the hue of the body.
// Far enough to be a second colour, near enough to belong to the same light.
const turns={fire:-.018,wind:.085,light:-.075,ice:.085,eclipse:-.14,lunar:.07}

export function accentOf(colors,skin,out=new T.Color()){
  const hsl={}
  colors[1].getHSL(hsl)
  return out.setHSL((hsl.h+(turns[skin]??.16)+1)%1,Math.max(.72,hsl.s),Math.min(.62,Math.max(.5,hsl.l)))
}

// How the weapon opens the hit. A cut is a slit and sprays in its own plane,
// an arrow goes through and sprays behind, a storm or a rock from above throws
// everything up and aside. `line` is the axis the hit is stretched along.
const forms={
  slash:{line:'cut',stretch:2.3,flat:.72,cone:.8},wave:{line:'cut',stretch:1.45,flat:.4,cone:1.15},
  bow:{line:'heading',stretch:1.75,flat:0,cone:2.1},crossbow:{line:'heading',stretch:1.9,flat:0,cone:2.6},
  volley:{line:'heading',stretch:1.35,flat:0,cone:1.5},beam:{stretch:1,flat:0,cone:.35},
  meteor:{stretch:1,flat:0,cone:.25},lightning:{stretch:1,flat:0,cone:.3},orb:{stretch:1,flat:0,cone:1}
}
export const formOf=c=>forms[c.type]??forms.orb

const guards=e=>e.defense==='guard'||e.defense==='ward'
export function strikeOf(e,c){
  const guarded=guards(e),breaks=!!e.barrier?.breaks||!!e.groupWard?.breaks
  const base=powers[c.power]*(shares[c.type]??1)*(.82+.18*c.force/100)
  const random=stream(e.seed,611)
  return {
    // 0 body, 1 shield that holds, 2 shield that breaks
    mode:breaks?2:guarded?1:0,
    reach:base*(e.secondary?.6:1)*(guarded&&!breaks?.74:1)*(.93+.14*random()),
    seed:random()*97,
    turn:random()*6.283
  }
}

export function createSlots(c,plan){
  // A body from the sky comes down once, however many people stand below it.
  const bird=c.type==='special'&&c.variant==='phoenix',falls=c.type==='meteor'||bird
  const strikes=(c.type==='special'&&!bird?[]:plan.events).filter(e=>e.end&&(falls?!e.index:e.defense!=='evade')&&e.groupWard?.primary!==false)
    .map(e=>falls&&!e.groupWard?{...e,end:e.landing,defense:'hit',...bird&&{contact:e.strike+.06}}:e)
    .sort((a,b)=>a.contact-b.contact||a.id-b.id).map((e,index)=>({e,index,...strikeOf(e,c)}))
  const uniforms={
    uPoint:{value:Array.from({length:live},()=>new T.Vector4(0,0,0,-1))},
    uAxis:{value:Array.from({length:live},()=>new T.Vector4(0,0,1,1))},
    uCast:{value:Array.from({length:live},()=>new T.Vector4())},
    uSweep:{value:Array.from({length:live},()=>new T.Vector3())},
    uLine:{value:Array.from({length:live},()=>new T.Vector4(1,0,0,1))},
    uShare:{value:new Float32Array(live).fill(1)}
  }
  // Several strikes at once share their light: three storms side by side must
  // stay three storms, not one white wall.
  for(const s of strikes){
    const near=strikes.filter(o=>Math.abs(o.e.contact-s.e.contact)<.12&&o.e.end.distanceTo(s.e.end)<s.reach*2).length
    s.share=near**-.62
    // A shield is the hero of its hit: the strike opens in front of it, on the
    // side of whoever struck, and leaves the light to it.
    s.ahead=s.mode?.38:0
    if(s.mode)s.share*=s.mode>1?.62:.5
  }
  const active=[],inward=new T.Vector3()
  function update(t){
    active.length=0
    for(const point of uniforms.uPoint.value)point.w=-1
    for(let i=strikes.length-1;i>=0&&active.length<live;i--){
      const s=strikes[i],age=t-s.e.contact
      if(age<0||age>fastLife+s.e.hold)continue
      const k=s.index%live
      if(uniforms.uPoint.value[k].w>=0)continue
      const {x,y,z}=s.e.end,face=s.e.barrier?.normal
      // A shield faces whoever strikes it, the blow goes the other way.
      const d=face?inward.copy(face).multiplyScalar(face.dot(s.e.heading)<0?-1:1):s.e.heading
      uniforms.uPoint.value[k].set(x-d.x*s.ahead,y-d.y*s.ahead,z-d.z*s.ahead,age)
      uniforms.uAxis.value[k].set(d.x,d.y,d.z,s.reach)
      // The longer a beam or a storm holds, the longer its strike keeps going.
      uniforms.uCast.value[k].set(s.mode,s.seed,sat(1-Math.max(0,age-s.e.hold)/fastLife),s.e.hold)
      uniforms.uShare.value[k]=s.share
      active.push(s)
    }
    return active
  }
  return {strikes,uniforms,update,active}
}

// Shared by every layer: which strike an instance belongs to and four stable
// random numbers of it. A strike that is not there folds its instances away.
export const slotChunk=/* glsl */`
  attribute vec4 aSeed;
  attribute float aSlot;
  uniform vec4 uPoint[${live}],uAxis[${live}],uCast[${live}];
  uniform vec3 uSweep[${live}];
  uniform float uShare[${live}];
  uniform vec4 uLine[${live}];
  vec4 dice(vec4 s,float seed){return fract(s*vec4(1.,1.7,2.3,3.1)+seed*vec4(.7548,.5698,.3819,.2360)+s.wxyz*.61);}
  // A hit high on a dome never reaches the floor under it.
  float lowOf(float y){return 1.-smoothstep(1.9,3.,y);}
  // Fast out of the hit, then held back by the air.
  float burst(float t,float k){return 1.-exp(-t*k);}
`

export function instanced(source,perSlot,slots=live,seed=1){
  const geometry=new T.InstancedBufferGeometry()
  geometry.index=source.index
  for(const [key,value] of Object.entries(source.attributes))geometry.setAttribute(key,value)
  const random=stream(seed,907),count=perSlot*slots
  const dice=new Float32Array(count*4),slot=new Float32Array(count)
  for(let i=0;i<count;i++){
    slot[i]=i%slots
    for(let k=0;k<4;k++)dice[i*4+k]=random()
  }
  geometry.setAttribute('aSeed',new T.InstancedBufferAttribute(dice,4))
  geometry.setAttribute('aSlot',new T.InstancedBufferAttribute(slot,1))
  geometry.instanceCount=count
  return geometry
}
