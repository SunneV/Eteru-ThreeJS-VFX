import * as T from 'three'
import {flightBounds} from './combatBounds.js'
import {mulberry32} from '../../core/rng.js'
import {breachDelay,weaponProfile} from './catalog.js'
import {patternOf} from './timing.js'
import {cell,dimensions,lights,strips} from './light.js'
import {wakeVertex,wakePixel} from './trajectory.js'
import {headVertex,headPixel,airframe,hullVertex,hullPixel,coreVertex,corePixel} from './payload.js'
import {loopsVertex,loopsPixel,sprayVertex,sprayPixel} from './emissions.js'
import {shock} from './shock.js'
import {crescent} from './blade.js'
import {coilVertex,coilPixel} from './coil.js'
import {hasLance,lance} from './lance.js'
import {createSpaceTargets,slotValues} from './targets.js'

// Number of independently routed rays and the radius of the luminous wake.
const missileLength={rocket:.86,swarm:.55}
const rays={laser:[1,.27],twin:[2,.2],arc:[4,.18],prism:[5,.16],drill:[3,.26],
  helix:[1,.36],plasma:[1,.62],solar:[1,.55],comet:[1,.29],rocket:[1,missileLength.rocket*.195],
  swarm:[1,missileLength.swarm*.215],void:[1,.52],rail:[1,.16],crescent:[1,.38],pulsar:[1,.94],pulse:[1,.19]}
const rings={drill:8,rail:8,void:3,pulsar:3}

export function makeWeapon(group,opts,recipe){
  const {from,point,to=point,mode='impact',impact=true}=opts
  const fx=lights(group,opts,recipe),{add,uniforms,seed}=fx
  const profile=weaponProfile(recipe.variant)
  const rocket=profile==='rocket'||profile==='swarm'
  const [count,delay]=patternOf(recipe.variant),[channels,width]=rays[profile]
  const targets=opts.targets??(count>1?createSpaceTargets({...opts,id:recipe.id}):null)
  const rng=mulberry32(seed),broken=mode==='break'
  const direction=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
  const simple=opts.quality==='eco'||opts.lod>=2
  Object.assign(uniforms,{
    salvoSites:cell(slotValues(targets?.points,point)),salvoEnds:cell(slotValues(targets?.destinations,to)),
    launch:cell(from),contact:cell(point),destination:cell(to),side:cell(side),up:cell(up),
    calibre:cell(missileLength[profile]??1),travel:cell(recipe.flight),delay:cell(delay),count:cell(count),channels:cell(channels),
    pierce:cell(broken?1:0),breach:cell(breachDelay),shape:cell(recipe.variant),
    turbulence:cell(opts.turbulence??1),spread:cell(.87+.26*rng()),weight:cell(width*(.88+.24*rng())),phaseShift:cell(rng()*Math.PI*2)
  })
  if(opts.path){
    uniforms.releases=cell(slotValues(opts.path.releases,from))
    uniforms.intercepts=cell(slotValues(opts.path.intercepts,point))
  }
  const fibres=simple?2:channels>1?3:profile==='pulsar'?10:6
  const coil=profile==='helix'
  const steps=profile==='arc'?104:coil?112:56
  const blade=profile==='crescent'?crescent(fx,simple):null
  const trail=blade?null:add('Ionised wake',strips(fibres*count*channels,simple?steps/2:steps,seed),coil?coilVertex:wakeVertex,coil?coilPixel:wakePixel,10)
  const flames=add('Muzzle and payload',strips(2*count,1,seed+7),headVertex,headPixel,11)
  const dots=dimensions(opts,Math.round((rocket?340:154)*Math.sqrt(count)),36)
  const exhaust=blade?null:add('Exhaust sparks',strips(dots,1,seed+19),sprayVertex,sprayPixel,9)
  const bore=rings[profile]?add('Confinement rings',strips(rings[profile],simple?30:64,seed+3),loopsVertex,loopsPixel,10):null
  const solid={transparent:false,blending:T.NoBlending,depthWrite:true}
  const body=rocket?add('Guided missile',airframe(count),hullVertex,hullPixel,7,solid):null
  const dart=hasLance(profile)?lance(fx,profile,count,solid):null
  const core=profile==='void'?add('Dark core',new T.SphereGeometry(.41,simple?12:28,simple?8:16),coreVertex,corePixel,7,solid):null
  if(opts.combat)flightBounds(fx,{flames,trail,exhaust,bore,rocket,profile})
  const weight=profile==='rocket'?2.06:profile==='swarm'?1.31:count>1?.87:profile==='pulsar'?2.17:1.45
  const burst=impact?shock(fx,{count,delay,profile,targets,penetrated:broken,size:weight*(.89+.22*rng())}):null

  function update(elapsed,hit,flight=recipe.flight){
    if(!opts.targets)targets?.update()
    fx.time(elapsed,hit)
    uniforms.travel.value=Math.max(.001,flight)
    direction.subVectors(point,from).normalize()
    side.set(0,1,0)
    if(Math.abs(direction.y)>.94)side.set(1,0,0)
    side.crossVectors(direction,side).normalize()
    up.crossVectors(side,direction)
    const age=hit-(broken?breachDelay:0),last=age-(count-1)*delay
    fx.group.visible=hit+flight>=-.54&&last<1.46
    blade?.(age,flight+(broken?breachDelay:0))
    if(trail)trail.visible=hit+flight>=0&&last<(coil?1.35:1.03)
    flames.visible=last<.65
    if(exhaust)exhaust.visible=hit+flight>=0&&last<.99
    if(bore)bore.visible=hit+flight>=-.18&&last<.53
    if(core)core.visible=hit+flight>=-.09&&last<.56
    if(dart)dart.visible=hit+flight>=0&&last<=(coil?.118:0)
    if(body)body.visible=hit+flight>=0&&last<=0
    burst?.(age,broken?to:point,targets?.normals[0]??opts.normal??direction.negate())
  }
  return {update,dispose:fx.dispose,recolor:fx.recolor}
}
