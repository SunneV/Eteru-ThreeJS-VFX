import {stoneVertex,stoneFragment} from './paint/cliff.js'
import {cliffGeometry} from './mesh/cliff.js'
import {gritTile} from '../../../core/matter/grit.js'
import {gardenSheet} from './paint/impressions.js'
import {barkMap} from './paint/relief.js'
import {lightVolume} from './paint/volume.js'
import {atmosphere} from './atmosphere.js'
import {DoubleSide,Mesh,Sphere,Vector2,Vector3,Vector4} from 'three'
import {fxMaterial} from '../../../core/material.js'
import {sheetsOf,uvRect} from '../leafSheet.js'
import {sunOf} from '../light.js'
import {sampleMotion} from '../motion.js'
import {createReveal} from '../reveal.js'
import {createTouch} from '../touch.js'
import {accentGeometry} from './mesh/accents.js'
import {canopyGeometry} from './mesh/canopy.js'
import {clamp,ink,vec} from './mesh/geometry.js'
import {snowGeometry,snowAllowance} from './mesh/snow.js'
import {sprayGeometry} from './mesh/sprays.js'
import {barkGeometry} from './mesh/wood.js'
import {fragment} from './paint/pigment.js'
import {vertex} from './paint/surface.js'

const vertexBudget=110000
const value=v=>({value:v})
const sizeOf=g=>g?g.attributes.position.count*(g.instanceCount??1):0
const paint=hex=>value(vec(ink(hex)))

export function drawGarden(group,plant,r){
  const lod=Math.max(r.quality==='eco'?2:0,Math.min(3,r.lod|0))
  const density=Math.min(2,Math.max(.05,r.density??1))
  const [radius,height]=plant.extent
  const touch=createTouch(group,plant,r.touchResponse??1)
  const {leaf,brush}=sheetsOf(gardenSheet)
  const [shade,body,light]=(r.colors??plant.colors).map(paint)
  const [umber,ochre]=plant.garden.wood.map(paint)
  const snow=clamp(r.snowLoad??0)
  const clock={
    time:value(0),wind:value(1),gust:value(0),stem:value(0),crown:value(0),droop:value(0),flutter:value(0),
    heading:value(new Vector2(1,0)),height:value(height),reach:value(radius),
    touch:value(touch.touch),shove:value(touch.shove),spring:value(plant.garden.wind),lag:value(r.swayLag??1),
    gate:value(0),stump:value(Math.min(.92,height*.19)),seen:value(new Vector3(0,1,-1))
  }
  const reveal=createReveal(group,plant,r,{gate:clock.gate,seen:clock.seen.value})
  const sun=sunOf(plant)
  const groupName=plant.garden.group
  const bush=groupName==='shrubs'||groupName==='flowers'
  const paleBase=bush?.065:groupName==='conifers'?.48:groupName==='sculpted'?.68:groupName==='broadleaf'?.94:.41
  const glow=light.value.clone().lerp(new Vector3(1,1.26,.382),.45).clampScalar(0,1)
  const moss=light.value.clone().multiply(new Vector3(.593,1.067,.4))
  const scene={...clock,socket:value(plant.mount?vec(plant.mount.at):new Vector3()),...lightVolume(plant,sun,lod),
    shade,body,light,paleBase:value(paleBase),glow:value(glow),moss:value(moss),umber,ochre,sun:value(sun),snow:value(snow),
    uGrit:value(gritTile()),barkRelief:value(barkMap()),sheet:value(leaf),cells:value(['cluster','leaf','bud'].map(k=>new Vector4(...uvRect(k)))),
    grain:value(r.paperGrain??.8),shine:value(r.leafGlow??.52),natural:value(clamp(r.naturalLight??0))}
  if(plant.garden.sap){
    scene.sap=paint(plant.garden.sap)
    const jewel=plant.accents.find(a=>a.form==='heart')
    scene.hearth=value(jewel?new Vector4(...jewel.at,jewel.radius*1.68):new Vector4(0,height*.25,0,height*.043))
  }
  const bounds=new Sphere(new Vector3(0,height*.5,0),radius+height)
  let vertices=0,prepass
  function add(name,geometry,material,order=0){
    vertices+=sizeOf(geometry)
    geometry.boundingSphere=bounds
    const mesh=new Mesh(geometry,material)
    mesh.name=name
    mesh.renderOrder=order
    group.add(mesh)
    return mesh
  }
  function layer(name,geometry,tag){
    if(!geometry)return
    const defines={[tag]:1,...(plant.refined&&{LAYERED:1}),...(scene.sap&&(tag==='BARK'||tag==='ACCENT')&&{SAP:1}),...(bush&&tag==='CANOPY'&&{SHRUB:1}),...((r.touchResponse??1)>0&&{TOUCH:1})}
    const options={vertex,fragment,fragmentChunks:['hash21_a','noise2d'],side:DoubleSide,uniforms:scene,defines}
    // Depth first only wins on dense crowns with a light wood pass. Keep
    // the same positions, alpha threshold and reveal in both passes.
    if(tag==='CANOPY'&&lod===0&&vertices<24000&&geometry.userData.cover>16){
      prepass=()=>add('Foliage depth',geometry,fxMaterial({...options,colorWrite:false,defines:{...defines,DEPTH_ONLY:1}}),-1)
    }
    return add(name,geometry,fxMaterial(options))
  }
  if(plant.mount){
    const material=fxMaterial({vertex:stoneVertex,fragment:stoneFragment,defines:plant.refined?{LAYERED:1}:{},
      fragmentChunks:['hash21_a','noise2d'],side:DoubleSide,uniforms:{...scene}})
    add('Cliff',cliffGeometry(plant,lod),material)
  }
  layer('Wood',barkGeometry(plant,lod),'BARK')
  const sprays=sprayGeometry(plant,lod,density),accents=accentGeometry(plant,lod)
  // Allocate the remaining vertices to paint. Leave 2k for ground, eddies
  // and drift, and reserve every cap before the first change in snowfall.
  const room=vertexBudget-vertices-sizeOf(sprays)-sizeOf(accents)-2048
  const allowance=plant.refined?room-snowAllowance(plant,lod):Infinity
  const leaves=layer('Foliage',canopyGeometry(plant,lod,density,allowance),'CANOPY')
  layer('Sprays',sprays,'BLADE')
  layer('Flowers and fruit',accents,'ACCENT')
  const air=atmosphere(add,plant,scene,lod,density,brush,r.windRibbons??1)
  let settled,depth
  function snowCover(amount){
    scene.snow.value=clamp(amount)
    if(scene.snow.value&&!settled)settled=layer('Snow',snowGeometry(plant,lod),'CAP')??null
    if(settled)settled.visible=scene.snow.value>0
    if(prepass){
      const cover=leaves.geometry
      const extra=depth?0:cover.instanceCount*cover.attributes.position.count
      const off=settled&&!settled.visible?settled.geometry.attributes.position.count:0
      const fits=vertices-off+extra<=vertexBudget
      if(fits&&!depth)depth=prepass()
      if(depth)depth.visible=fits
    }
  }
  snowCover(snow)
  group.userData.snowCover=snowCover

  const pose={},lag=r.swayLag??1
  return (seconds,windX,windZ)=>{
    const force=Math.hypot(windX,windZ)
    sampleMotion(plant.motion,seconds,lag,pose)
    for(const key of ['time','gust','stem','crown','droop','flutter'])clock[key].value=pose[key]
    clock.wind.value=Math.min(2,force/2.4)
    if(force>1e-4)clock.heading.value.set(windX/force,windZ/force)
    air(clock.wind.value)
    reveal(seconds)
    touch.sample(seconds)
  }
}
