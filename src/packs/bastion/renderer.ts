import {fractureOf,cutNormal} from './fracture.js'
import {impactTraces} from './traces.js'
import {pulsePattern,barrierTime,lanceAt} from './pulse.js'
import {struck} from '../../core/wardModes.js'
import {impactSite,ejecta} from './ejecta.js'
import {innerSkin,lanceVertex,lanceFragment,casingVertex,casingFragment} from './lanes.js'
import * as T from 'three'
import {profiles} from './surfaces.js'
import {shell,anchors,approach,casing} from './geometry.js'
import {skinMaterial} from './skin.js'
import {debris} from './debris.js'
import {fxMaterial} from '../../core/material.js'
import {ravenSkin} from './ravenSkin.js'

const shared=`
uniform float clock,cycle,crack,hit,force,shine,seed,build,fracture;
uniform vec3 a,b,c,site,surfaceNormal;
uniform float reach;
uniform vec4 pulse;
uniform vec2 flow;
varying vec3 P;
varying vec2 tile;
varying float groupID;
`

const roundForms=new Set([3,4,5,13,16,19,25,29,31,34,36])

export function bastion(group,r){
  const form=r.variant,simple=r.lod>=2,steady=!r.shieldMode||r.shieldMode==='still'
  const absorb=r.shieldMode==='absorb',impact=r.shieldMode==='impact',breaking=r.shieldMode==='break',raise=r.shieldMode==='raise'
  const kind=fractureOf(r),cleave=kind==='cleave',breach=kind==='burst'
  const suction=absorb||kind==='implode',duration=r.duration||6
  // In the solo cinematic view, hold the glass at a slight angle to show
  // its thickness. The actor and the picking plane keep their own axes.
  const restYaw=group.rotation.y
  const posed=r.shieldMode==='powered'&&r.viewMode==='cinema'&&r.main!==false&&!r.mod
  const facing=restYaw+(posed?(form===2?.115:form===30?-.22:0):0)
  if(facing!==restYaw)group.rotation.y=facing
  const raven=form===6
  const {wrap}=profiles[form]
  const u=value=>({value}),uniforms:Record<string,import('three').IUniform>={sparkScale:u(raven?.71:form===2&&r.shieldMode==='powered'?.66:1),pulse:u(new T.Vector4(...pulsePattern(r))),build:u(1),fracture:u(0),clock:u(0),cycle:u(0),crack:u(0),shine:u(0),hit:u(-1),force:u(r.force??1),seed:u(((r.seed??r.id??0)%999)*.313),
    flow:u(new T.Vector2()),a:u(new T.Color(r.colors[0])),b:u(new T.Color(r.colors[1])),c:u(new T.Color(r.colors[2]))}
  if(r.variationProfile)uniforms.cellPattern=u(new T.Vector2(r.variationProfile.density,r.variationProfile.spin))
  const surface=shell(form,r.lod)
  const {p:site,n:axis}=impactSite(surface,r)
  uniforms.site=u(site);uniforms.surfaceNormal=u(axis);uniforms.reach=u(r.shockRadius??1)
  function add(geo,vs,fs,order,cells=uniforms){
    const material=fxMaterial({uniforms:cells,transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,forceSinglePass:true,
      blending:T.AdditiveBlending,chunks:['sat','hash21_a','rot'],vertex:shared+vs,fragment:shared+fs})
    const mesh=new T.Mesh(geo,material)
    mesh.userData.pickShield=order===4;mesh.frustumCulled=false;mesh.renderOrder=order;group.add(mesh)
    return mesh
  }
  if(cleave){
    uniforms.cutSide=u(1)
    uniforms.cutNormal=u(new T.Vector2(...cutNormal(r)))
  }
  const pane=push=>raven?ravenSkin(push,surface,r):skinMaterial(push,surface,r,{form,steady,wrap,impact,raise,breaking})
  const skin=pane(add)
  skin.name='Rigid contact surface'
  const second=cleave?pane((geo,vs,fs,order)=>add(geo,vs,fs,order,{...uniforms,cutSide:u(-1)})):null
  if(second){
    second.name='Separated half'
    second.userData.pickShield=false
  }
  // The emissive lines alone cannot cover a white actor. In a guard preview
  // the glass attenuates the background, while the inlay and sparks still add
  // light. Do not write to the depth buffer through openings in the shell.
  const glass=(blending,yaw)=>{
    skin.material.blending=blending
    if(second)second.material.blending=blending
    // In combat the caller owns the orientation of the whole group.
    // Reapplying even the initial yaw would undo the contact normal.
    if(facing!==restYaw)group.rotation.y=yaw
  }
  group.userData.setGuarded=()=>glass(T.NormalBlending,restYaw)
  const resetGlass=()=>glass(raven?T.NormalBlending:T.AdditiveBlending,facing)
  const round=roundForms.has(form)
  if(!simple&&!raven&&(!breaking||breach))innerSkin(add,surface,round,raise,breaking)
  if(steady){
    uniforms.clock.value=0
    uniforms.hit.value=1.6
    uniforms.force.value=0
    uniforms.crack.value=r.damage
    uniforms.shine.value=1
    return resetGlass
  }
  const attack=struck(r.shieldMode)&&(r.force??1)>0
  let blast,lance,spindle,traces
  if(attack){
    const met=uniforms
    met.approachOffset=u(1)
    met.breach=u(breach?1:0)
    traces=impactTraces(add,r,simple,met,suction,cleave)
    lance=add(approach(simple),lanceVertex,lanceFragment,5,met)
    lance.name='Converging lance'
    if(!simple){
      spindle=add(casing(),casingVertex,casingFragment,6,met)
      spindle.name='Helical lance head'
    }
    if(!suction)blast=ejecta(group,r,[{point:site.toArray(),n:axis.toArray(),power:(r.force??1)*(breaking?1.32:.93),at:.36}],uniforms)
  }
  debris(add,anchors(r,{form,simple,attack:attack&&!absorb,wrap}),breaking,duration,raise,kind)
  return (t,wx=0,wz=0)=>{
    resetGlass()
    const {phase,hit,force,damage,build,fracture,shine}=barrierTime(r,t)
    if(attack)uniforms.flow.value.set(wx,wz)
    uniforms.clock.value=phase*2*Math.PI
    uniforms.cycle.value=phase
    uniforms.hit.value=hit
    if(attack){
      lance.material.uniforms.approachOffset.value=lanceAt(hit,breach)
      lance.visible=hit>=-1.05&&hit<=(breach?1.06:.23)
      if(spindle)spindle.visible=hit>=-1.05&&hit<=(breach?.88:.097)
      if(traces)traces.visible=suction?hit>=-.13&&hit<=1.55:hit>=0&&hit<=1.17
      blast?.(phase*duration,wx,wz)
    }
    uniforms.force.value=force
    uniforms.crack.value=damage
    uniforms.shine.value=shine
    uniforms.build.value=build
    uniforms.fracture.value=fracture
  }
}
