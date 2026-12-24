import {impactSite,ejecta} from './ejecta.js'
import {innerSkin,lanceVertex,lanceFragment,casingVertex,casingFragment} from './lanes.js'
import * as T from 'three'
import {profiles} from './surfaces.js'
import {shell,anchors,approach,casing} from './geometry.js'
import {skinMaterial} from './skin.js'
import {debris} from './debris.js'
import {fxMaterial} from '../../core/material.js'
import {isRaven,ravenCode,ravenFlight,ravenPose} from './raven.js'

const shared=`
uniform float clock,cycle,crack,hit,force,shine,seed,build,fracture;
uniform vec3 a,b,c,site,surfaceNormal;
uniform float reach;
uniform vec2 flow,target;
varying vec3 P;
varying vec2 tile;
varying float groupID;
`

const {smoothstep}=T.MathUtils
const roundForms=new Set([3,4,5,13,16,19,25,29,31,34,36])

export function bastion(group,r){
  const form=r.variant,simple=r.lod>=2,steady=!r.shieldMode||r.shieldMode==='still'
  const impact=r.shieldMode==='impact',breaking=r.shieldMode==='break',raise=r.shieldMode==='raise'
  const duration=r.duration||6
  const {wrap}=profiles[form]
  const u=value=>({value}),uniforms={build:u(1),fracture:u(0),clock:u(0),cycle:u(0),crack:u(0),shine:u(0),hit:u(-1),force:u(r.force??1),seed:u(((r.seed??r.id??0)%999)*.313),
    flow:u(new T.Vector2()),target:u(new T.Vector2((r.impactX??0)*2,(r.impactY??0)*2)),a:u(new T.Color(r.colors[0])),b:u(new T.Color(r.colors[1])),c:u(new T.Color(r.colors[2]))}
  if(r.variationProfile)uniforms.cellPattern=u(new T.Vector2(r.variationProfile.density,r.variationProfile.spin))
  // Wings give way and swing back, every other shell is rigid.
  const flight=isRaven(r)&&ravenFlight(r),carried=flight?ravenCode(!simple):''
  if(flight)Object.assign(uniforms,flight.uniforms,{poise:u(0)})
  const surface=shell(form,r.lod)
  const {p:site,n:axis}=impactSite(surface,r)
  const strike=flight?new T.Vector3(...ravenPose(flight,{t:.36*duration,age:0,force:r.force??1,target:(r.impactX??0)*2})(...site)):site
  uniforms.site=u(site);uniforms.surfaceNormal=u(axis);uniforms.reach=u(r.shockRadius??1)
  function add(geo,vs,fs,order,cells=uniforms){
    const material=fxMaterial({uniforms:cells,transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,forceSinglePass:true,
      blending:T.AdditiveBlending,chunks:['sat','hash21_a','rot'],vertex:shared+vs,fragment:shared+fs})
    const mesh=new T.Mesh(geo,material)
    mesh.userData.pickShield=order===4;mesh.frustumCulled=false;mesh.renderOrder=order;group.add(mesh)
    return mesh
  }
  const skin=skinMaterial(add,surface,r,{form,steady,wrap,impact,raise,breaking,carried})
  skin.name='Rigid contact surface'
  // The emissive lines alone cannot cover a white actor. In a guard preview
  // the glass attenuates the background, while the inlay and sparks still add
  // light. Do not write to the depth buffer through openings in the shell.
  group.userData.setGuarded=()=>{skin.material.blending=T.NormalBlending}
  const resetGlass=()=>{skin.material.blending=T.AdditiveBlending}
  const round=roundForms.has(form)
  if(!simple)innerSkin(add,surface,round,raise,breaking,carried)
  if(steady){
    uniforms.clock.value=0
    uniforms.hit.value=1.6
    uniforms.force.value=0
    uniforms.crack.value=r.damage
    uniforms.shine.value=1
    return resetGlass
  }
  const attack=(impact||breaking)&&(r.force??1)>0
  let blast,lance,spindle
  if(attack){
    // The lance ends where the blow finds the glass, not where it rests.
    const met=flight?{...uniforms,site:u(strike)}:uniforms
    lance=add(approach(simple),lanceVertex,lanceFragment,5,met)
    lance.name='Converging lance'
    if(!simple){
      spindle=add(casing(),casingVertex,casingFragment,6,met)
      spindle.name='Helical lance head'
    }
    blast=ejecta(group,r,[{point:strike.toArray(),n:axis.toArray(),power:(r.force??1)*(breaking?1.32:.93),at:.36}],uniforms)
  }
  debris(add,anchors(r,{form,simple,attack,wrap}),breaking,duration,carried)
  return (t,wx=0,wz=0)=>{
    resetGlass()
    const phase=impact||r.shieldMode==='powered'?(t/duration)%1:Math.min(1,t/duration)
    if(impact||breaking)uniforms.flow.value.set(wx,wz)
    uniforms.clock.value=phase*2*Math.PI
    uniforms.cycle.value=phase
    if(flight)uniforms.poise.value=phase*duration
    uniforms.hit.value=impact||breaking?(phase-.36)*duration:1.6
    if(attack){
      const time=uniforms.hit.value
      lance.visible=time>=-1.05&&time<=.23
      if(spindle)spindle.visible=time>=-1.05&&time<=.097
      blast(phase*duration,wx,wz)
    }
    if(!impact&&!breaking)uniforms.force.value=0
    uniforms.crack.value=impact||breaking
      ?Math.max(breaking?.82:.13,r.damage??0)*smoothstep(phase,.36,.52)*(impact?1-smoothstep(phase,.72,.98):1)
      :r.damage??0
    uniforms.shine.value=breaking?1-smoothstep(phase,.78,1):1
    uniforms.build.value=raise?smoothstep(phase,0,.24)*(1-smoothstep(phase,.8,1)):1
    uniforms.fracture.value=breaking?smoothstep(phase,.39,.77):0
  }
}
