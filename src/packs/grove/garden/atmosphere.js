import {CircleGeometry,DoubleSide,Vector3,Vector4} from 'three'
import {fxMaterial} from '../../../core/material.js'
import {airGeometry} from '../air.js'
import {uvRect} from '../leafSheet.js'
import {airVertex,shadeVertex} from '../shaders.js'
import {groundShade,shafts} from './paint/shade.js'
import {driftGeometry,driftFragment,driftVertex} from './paint/drift.js'

const value=v=>({value:v})
const translucent={transparent:true,depthWrite:false,side:DoubleSide}

function currents({height,extent:[r],focus:[x]}){
  const at=(along,h,across)=>[x+r*along,height*h,r*across]
  const brush=Math.min(height,r*2)*.034
  return {
    ribbons:[
      [[at(-1.32,.56,.14),at(-.68,.74,.54),at(.24,.91,.39),at(1.37,.68,-.08)],brush],
      [[at(-1.23,.42,-.19),at(-.84,.32,.38),at(.10,.48,.58),at(1.37,.35,.08)],brush*.74],
      [[at(-1.22,.72,-.18),at(-.36,.96,.08),at(.43,.88,-.43),at(1.38,.67,-.23)],brush*.65]
    ],
    swirls:[[x+r*.5,height*.53,height*.13,r*.26,1.14,r*.63,.42,brush*.69]],
    swell:.69,veils:[
      [...at(.25,.68,.25),r*.42,height*.62,-.54,0],
      [...at(.49,.54,.22),r*.32,height*.56,-.52,0],
      [...at(-.21,.58,.32),r*.34,height*.52,-.55,0],
      [...at(.16,.60,.21),r*.47,height*.68,.48,1],
      [...at(-.20,.52,-.29),r*.31,height*.55,.51,1]
    ]
  }
}

function ground(add,plant,scene){
  const radius=plant.extent[0]+plant.height*1.12
  const area=new CircleGeometry(radius,36).rotateX(-Math.PI/2)
  const base=plant.branches[0],root=base?.path[0]??[0,0,0]
  const foot=plant.mount?.rocks[0].base??root
  const heart=new Vector3(foot[0],foot[2],base?.base??0)
  add('Ground shade',area,fxMaterial({vertex:shadeVertex,fragment:groundShade,
    fragmentChunks:['hash21_a','noise2d'],transparent:true,depthWrite:false,
    uniforms:{...scene,heart:value(heart),radius:value(radius)}}),-1)
}

export function atmosphere(add,plant,scene,lod,density,brush,amount){
  if(scene.natural.value)ground(add,plant,scene)
  const drift=driftGeometry(plant,lod,density)
  if(drift)add('Drift',drift,fxMaterial({...translucent,defines:plant.refined?{LAYERED:1}:{},vertex:driftVertex,fragment:driftFragment,
    uniforms:{...scene,leafRect:value(new Vector4(...uvRect('leaf')))}}),1)
  const ribbons=value(0)
  if(amount>0&&lod<3){
    const glow=scene.light.value.clone().lerp(new Vector3(1,1,.62),plant.refined?.62:.44)
    const uniforms={...scene,brush:value(brush),ribbons,glow:value(glow),ripple:value(plant.height*.012),
      gain:value(plant.refined?new Vector4(.05,.46,.17,.55):new Vector4(.055,.71,.22,.65)),
      swirl:value(plant.refined?new Vector4(.21,.29,0,0):new Vector4(.35,.38,0,0))}
    add('Air',airGeometry(currents(plant),lod>1?18:40),
      fxMaterial({...translucent,vertex:airVertex,fragment:shafts,uniforms,defines:{NATURAL:1}}),2)
  }
  return wind=>{ribbons.value=amount*Math.min(1,wind)}
}
