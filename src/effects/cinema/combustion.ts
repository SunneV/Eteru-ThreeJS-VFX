import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {combustionDraw} from './combustionDraw.js'
import {flameRibbons,sparkTrails} from './combustionFlames.js'
import {bindBillows,smokeMotion,dustMotion} from './combustionSmoke.js'
import {burstFront} from './combustionBurst.js'

const emitters=new Map(Object.entries({
  flame:{flame:true},smoke:{smoke:true},mist:{mist:true},
  dust:{dust:true},sparks:{sparks:true},burst:{burst:true}
}))
export function combustion(group,recipe){
  const {kind,id,seed=id,colors,density=1,turbulence=1,mod=false,sourceKind=kind}=recipe
  const {flame=false,smoke=false,mist=false,dust=false,sparks=false,burst=false}=emitters.get(kind)??{}
  const blast=sourceKind==='burst'
  const chain=blast&&!!recipe.chainBurst
  const lod=recipe.quality==='eco'?Math.max(2,recipe.lod|0):Math.max(0,recipe.lod|0)
  const jet=!!recipe.flameJet, candle=!!recipe.candleFlame, torch=!!recipe.torchFlame, narrow=!!recipe.narrowSmoke
  const storm=!!recipe.sandstorm, low=!!recipe.groundDust
  const physical=!!recipe.physicalBurst
  const tints=colors.map(v=>new T.Color(v))
  const hot=tints[1].r>tints[1].b*1.7 && tints[1].r>.62
  const luminous=hot&&!physical&&!dust
  const uniforms={
    detail:{value:lod},seconds:{value:0}, air:{value:new T.Vector2()}, turbulence:{value:turbulence},
    shade:{value:tints[0]}, tint:{value:tints[1]}, bright:{value:tints[2]},
    extra:{value:mod?1:0},period:{value:recipe.gunshotBurst?1.7:recipe.chainBurst?1.48:2.86},
    ember:{value:luminous?1:0}, ident:{value:id}, origin:{value:(seed%32749)*.0123}
  }
  const random=lcg((seed^Math.imul(id,2246822519))>>>0)
  const draw=combustionDraw(group,uniforms,{recipe,kind,mist,chain,lod,random})
  const baseSetup={recipe,density,mod,sourceKind,blast,jet,candle,torch,narrow,storm,low,physical,
    chain,lod,luminous,draw,dust,sparks,burst,mist,smoke}
  const setup:typeof baseSetup & {billows?:(...args:unknown[])=>unknown}=baseSetup
  if(flame)flameRibbons(setup)
  if(smoke||mist||dust||burst){
    setup.billows=bindBillows(setup)
    smokeMotion(setup)
    dustMotion(setup)
    if(burst)burstFront(setup)
  }
  if(sparks||burst||dust)sparkTrails(setup)
  return (time,wx=0,wz=0)=>{
    uniforms.seconds.value=time
    uniforms.air.value.set(wx,wz)
  }
}
