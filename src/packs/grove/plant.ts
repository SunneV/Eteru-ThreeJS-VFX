import {drawGarden} from './garden/render.js'
import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {airGeometry} from './air.js'
import {CARD_FLOATS,DRIFT_FLOATS,layPlant,thin} from './cards.js'
import {sheetsOf,uvRect} from './leafSheet.js'
import {canopyUniforms,sunOf} from './light.js'
import {sampleMotion} from './motion.js'
import {createReveal} from './reveal.js'
import {airFragment,airVertex,driftFragment,driftVertex,foliageFragment,foliageVertex,shadeFragment,shadeVertex,woodFragment,woodVertex} from './shaders.js'
import {role} from './species.js'
import {createTouch} from './touch.js'
import {woodGeometry} from './wood.js'

const value=v=>({value:v}),vec=list=>new T.Vector4(...list)
const ink=hex=>new T.Vector3(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
// The crown is one surface: a distant plant may lose a few cards, never a patch.
const cardShare=[1,1,.86,.72]

function instanced(base,data,floats,names){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(base.index)
  for(const [name,attribute] of Object.entries<import('three').BufferAttribute>(base.attributes))geometry.setAttribute(name,attribute)
  const buffer=new T.InstancedInterleavedBuffer(data,floats)
  names.forEach((name,i)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,i*4)))
  geometry.instanceCount=data.length/floats
  return geometry
}
// Falling leaf: a small bowl with a wave along the blade.
function leafPatch({size:[w,h],curl:[wave,rise,bowl]}){
  const geometry=new T.PlaneGeometry(w,h,4,2),p=geometry.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*wave)*rise+Math.abs(p.getY(i))*bowl)
  geometry.computeVertexNormals()
  return geometry
}
// Per role numbers as uniform rows. Roles a plant does not use stay at rest.
function rows(roles,index){
  const out=Array.from({length:9},()=>new T.Vector4())
  for(const [name,table] of Object.entries(roles))out[role[name]].fromArray(table[index])
  return out
}

// Middle and radius of the trunk where the cutaway saws it.
function trunkAt(plant,height){
  if(!plant.wood)return new T.Vector3()
  const [points,base,tip]=plant.limbs[0],line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const t=Math.min(1,height/points[points.length-1][1]),p=line.getPointAt(t)
  return new T.Vector3(p.x,p.z,base+(tip-base)*Math.pow(t,plant.wood.taper))
}

export function growPlant(group,plant,r){
  if(plant.garden)return drawGarden(group,plant,r)
  const lod=Math.max(r.quality==='eco'?2:0,Math.min(3,r.lod|0))
  const {leaf:sheet,brush}=sheetsOf(plant.sheet)
  const dense=Math.max(.05,Math.min(2,r.density))
  const layout=layPlant(plant,Math.max(0,dense-1))
  const [shade,body,light]=r.colors.map(ink)
  const bounds=new T.Sphere(new T.Vector3(.4,plant.extent[1]*.5,0),plant.extent[1]*.5+plant.extent[0]+2)
  const touch=createTouch(group,plant,r.touchResponse??1)

  // Glow and moss follow the light leaf, so any palette stays in one family.
  const paint={
    shade:value(shade),body:value(body),light:value(light),
    glow:value(light.clone().lerp(new T.Vector3(1,1.26,.382),.45).clampScalar(0,1)),
    moss:value(light.clone().multiply(new T.Vector3(.593,1.067,.40)))
  }
  const clock={
    time:value(0),wind:value(1),gust:value(0),stem:value(0),crown:value(0),droop:value(0),flutter:value(0),
    heading:value(new T.Vector2(1,0)),height:value(plant.height),reach:value(plant.reach),
    touch:value(touch.touch),shove:value(touch.shove),
    gate:value(0),stump:value(plant.wood?.92:.42),seen:value(new T.Vector3(0,1,-1))
  }
  const sun=sunOf(plant),natural=Math.max(0,Math.min(1,r.naturalLight??0))
  const scene={sheet:value(sheet),sun:value(sun),grain:value(r.paperGrain??.8),shine:value(r.leafGlow??.52),
    ...(natural&&{natural:value(natural),...canopyUniforms(plant)})}
  const lit=natural?{NATURAL:1}:{}
  const heart=trunkAt(plant,clock.stump.value)
  const reveal=createReveal(group,plant,r,{gate:clock.gate,seen:clock.seen.value})
  const add=(name,geometry,material,order)=>{
    geometry.boundingSphere=bounds
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.renderOrder=order
    group.add(mesh)
  }

  if(plant.wood){
    const w=plant.wood
    add('Wood',woodGeometry(plant),fxMaterial({vertex:woodVertex,fragment:woodFragment,fragmentChunks:['hash21_a','noise2d'],
      side:T.DoubleSide,defines:{...lit,...(w.soft&&{SOFT_BARK:1})},
      uniforms:{...clock,...scene,bark:value(ink(plant.bark[0])),pale:value(ink(plant.bark[1])),
        swayStem:value(vec(w.trunk)),swayTwig:value(vec(w.twig)),follow:value(w.follow),turn:value(w.turn),
        collar:value(vec(w.wash)),top:value(new T.Vector3(...w.top)),heart:value(heart)}}),0)
  }
  add('Foliage',instanced(new T.PlaneGeometry(1,1),thin(layout.cards,cardShare[lod]),CARD_FLOATS,['cardX','cardY','cardAt','cardFace']),
    fxMaterial({vertex:foliageVertex,fragment:foliageFragment(!plant.shading),fragmentChunks:['hash21_a','noise2d'],
      side:T.DoubleSide,defines:{...lit,...(plant.paper==='leaf'&&{PAPER_LEAF:1})},
      uniforms:{...clock,...scene,...paint,cells:value(['cluster','leaf','bud'].map(c=>vec(uvRect(c)))),
        sway:value(rows(plant.roles,0)),beat:value(rows(plant.roles,1)),lift:value(rows(plant.roles,2)),rule:value(rows(plant.roles,3)),
        ripple:value(plant.shading?0:.17),
        form:value(new T.Vector2(plant.shading?.base??0,plant.shading?.under??0))}}),0)

  const f=plant.flight,sizes=[plant.leaves,plant.slivers,plant.wisps,plant.dew].map(p=>new T.Vector2(...p.size))
  add('Drift',instanced(leafPatch(plant.leaves),layout.motes,DRIFT_FLOATS,['origin','flight']),
    fxMaterial({vertex:driftVertex,fragment:driftFragment,transparent:true,depthWrite:false,side:T.DoubleSide,
      defines:plant.shading?{}:{SHRUB:1},
      uniforms:{...clock,...scene,...paint,density:value(Math.min(1,dense)),curled:value(plant.slivers.shrink<1?1:0),
        size:value([...sizes,new T.Vector2(1,1)]),cells:value(['leaf','wisp'].map(c=>vec(uvRect(c)))),
        leaf:value(f.leaf.map(vec)),sliver:value(f.sliver.map(vec)),fade:value(vec(f.fade)),
        wispWay:value(vec(f.wisp)),dewWay:value(new T.Vector2(...f.dew)),moteWay:value(vec(f.drift)),moteSize:value(f.mote)}}),1)
  const a=plant.air
  add('Air',airGeometry(a,lod>1?24:42),
    fxMaterial({vertex:airVertex,fragment:airFragment,transparent:true,depthWrite:false,side:T.DoubleSide,defines:lit,
      uniforms:{...clock,...scene,...paint,brush:value(brush),ribbons:value(r.windRibbons??1),ripple:value(a.ripple),
        gain:value(new T.Vector4(a.gust,a.gain,a.veil,a.soften?.58:1)),swirl:value(new T.Vector4(...a.swirl,0,0))}}),2)

  if(natural){
    const radius=plant.extent[1]*1.25+plant.extent[0],ground=new T.CircleGeometry(radius,40).rotateX(-Math.PI/2).translate(0,.02,0)
    add('Ground shade',ground,fxMaterial({vertex:shadeVertex,fragment:shadeFragment,fragmentChunks:['hash21_a','noise2d'],
      transparent:true,depthWrite:false,blending:T.NormalBlending,uniforms:{...clock,...scene,heart:value(heart),radius:value(radius)}}),-1)
  }

  const pose={},lag=r.swayLag??1
  return (seconds,windX,windZ)=>{
    const force=Math.hypot(windX,windZ)
    sampleMotion(plant.motion,seconds,lag,pose)
    for(const key of ['time','gust','stem','crown','droop','flutter'])clock[key].value=pose[key]
    // The authored breath belongs to the default wind of the stage.
    clock.wind.value=Math.min(2,force/2.4)
    if(force>1e-4)clock.heading.value.set(windX/force,windZ/force)
    reveal(seconds)
    touch.sample(seconds)
  }
}
