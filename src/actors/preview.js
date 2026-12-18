import * as T from 'three'
import {createActor} from './rig.js'
import {createSweep} from './sweep.js'
import {movementRibbon} from './motionTrace.js'
import {createVolleyTargets} from './volleyTargets.js'
import {createBlastTargets} from './blastTargets.js'
import {updateGuardPreview} from './guard.js'
import {disposeTree} from '../engine/engine.js'

function effectPoint(s,xyz){
  const k=(s.scale??1)*(s.size??1)
  return new T.Vector3().fromArray(xyz).multiply(new T.Vector3(s.girth??1,s.stretch??1,s.girth??1))
    .multiplyScalar(k).add(new T.Vector3(0,s.height??0,0))
}

function incantation(group,colors,scale){
  const seal=new T.Group()
  seal.name='Incantation'
  const material=new T.MeshBasicMaterial({color:new T.Color(colors[1]).multiplyScalar(2.4),transparent:true,depthWrite:false})
  const glint=new T.MeshBasicMaterial({color:new T.Color(colors[2]).multiplyScalar(3.2),transparent:true,depthWrite:false})
  for(const [r,t,segments] of [[.62,.009,64],[.55,.007,6],[.51,.005,6],[.27,.011,42]]){
    const ring=new T.Mesh(new T.TorusGeometry(r,t,5,segments),material)
    if(r===.51)ring.rotation.z=Math.PI/6
    seal.add(ring)
  }
  const glyph=new T.OctahedronGeometry(.043)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const gem=new T.Mesh(glyph,glint)
    gem.position.set(.62*Math.cos(a),.62*Math.sin(a),0)
    gem.rotation.z=a
    gem.scale.x=1.55
    seal.add(gem)
  }
  group.add(seal)
  return (node,phase)=>{
    seal.visible=phase>0&&phase<1.3
    if(!seal.visible)return
    seal.position.setFromMatrixPosition(node.matrixWorld)
    seal.rotation.set(-.6*(1-phase),.95,phase*3)
    const power=T.MathUtils.smoothstep(phase,0,.62)*(1-T.MathUtils.smoothstep(phase,1,1.3))
    seal.scale.setScalar(scale*(.2+.8*power))
    material.opacity=glint.opacity=power
  }
}

export function createActionPreview(binding,s){
  const {rig,bindMode:mode,socket,scale,profile}=binding
  const duration=s.duration||4
  const group=new T.Group(),visuals=new T.Group()
  group.name='Action preview'
  const actor=createActor({...binding,as:'Performer'},{duration,palette:s.colors})
  group.add(actor.group,visuals)
  const wake=movementRibbon(visuals,s,binding,actor)
  const blade=mode==='blade_sweep'
  const sweep=blade?createSweep(actor,binding,s,visuals):null
  const crowd=mode==='volley_release'?createVolleyTargets(binding,s,group):null
  const counter=binding.scenario==='counter'
  const reply=counter?rig.motions.map(({clip,at,reverse})=>({clip,at,reverse})):[{clip:'idle_ready',at:[0,1]}]
  const target=sweep&&binding.target?createActor({
    as:'Opponent',position:[0,0,0],rotation:[0,-Math.PI/2,0],scale,
    rig:{style:'knight',weapon:counter?'sword':'none',cloak:false,motions:reply}
  },{duration}):null
  const offsets=target&&sweep.points.map((point,i)=>{
    const anchor=counter?new T.Vector3().fromArray(target.sampleSocket('weapon_mid',binding.events[i]*duration,duration)):
      new T.Vector3(-.14*scale,Math.min(point.y,1.36*scale),0)
    return point.clone().sub(anchor)
  })
  const contact=new T.Vector3()
  if(target)group.add(target.group)
  const sample=at=>new T.Vector3().fromArray(actor.sampleSocket(socket,at*duration,duration))
  const source=binding.events?.[0]??0
  const release=mode==='projectile_release'||mode==='ground_slam'
  const anchor=effectPoint(s,profile.origin??[0,0,0])
  const fixed=release?sample(source).sub(anchor):null
  const thrown=profile.action==='throw'?actor.group.getObjectByName('weapon_'+rig.weapon):null
  const blast=binding.scenario==='blast'?createBlastTargets(binding,s,group):null
  const origins=mode==='volley_release'?binding.events.map(at=>{
    const point=sample(at),k=(s.scale??1)*(s.size??1)
    point.y-=s.height??0
    return point.divide(new T.Vector3(s.girth??1,s.stretch??1,s.girth??1)).divideScalar(k)
  }):null
  const live=new T.Vector3()
  const charge=mode==='incantation'?incantation(visuals,s.colors,scale):null
  function update(p,fx,glow){
    const time=p*duration
    actor.update(time,duration)
    const speed=wake.update(p)
    if(thrown)thrown.visible=p<source
    if(charge)charge(actor.sockets.staff_orb,p/source)
    const primary=fx.group.children[0]?.children[0]
    primary?.userData.setVolleyOrigins?.(origins)
    crowd?.update(p,primary)
    blast?.update(p)
    if(mode==='projectile_release')primary?.userData.setArrowRelease?.(p>=source)
    if(primary&&s.main!==false&&(binding.ink||binding.combo||binding.strike)){
      primary.userData.beforeSweep=primary.visible
      primary.visible=false
    }
    if(blade){
      visuals.visible=s.main!==false
      const {point,age}=sweep.update(p)
      if(target){
        target.update(time,duration)
        const recoil=age<0?0:Math.sin(Math.min(1,age/.34)*Math.PI)*Math.exp(-age*3)
        const times=binding.events
        const n=Math.max(0,times.findLastIndex(hit=>p>=hit)),next=Math.min(n+1,times.length-1)
        const u=next===n?0:T.MathUtils.smoothstep(p,times[n],times[next])
        contact.lerpVectors(offsets[n],offsets[next],u)
        target.group.position.add(contact)
        const after=next===n?1:1-T.MathUtils.smoothstep(u,.52,1)
        target.group.position.x+=(counter?.15:.43)*scale*recoil*after
        if(!counter)target.group.rotation.x=-.44*recoil*after
      }
      glow.position.copy(point)
      glow.color.set(binding.ink?'#ff3824':s.colors[1])
      glow.intensity=(age<0?.12:.12+1.6*Math.exp(-age*18))*(s.lightingPower??1)
    }else if(fixed){
      fx.group.position.copy(fixed)
      if(mode==='projectile_release'){
        const flight=Math.max(0,(p-source)/(1-source))
        fx.group.position.x+=Math.max(0,binding.distance-6)*scale*Math.min(1,flight/.8)
      }
      glow.position.add(fx.group.position)
    }else if(mode==='muzzle_socket'&&profile.delivery==='beam'){
      live.setFromMatrixPosition(actor.sockets[socket].matrixWorld)
      fx.group.position.copy(live).sub(anchor)
      glow.position.add(fx.group.position)
    }else if(mode==='weapon_aura'){
      live.setFromMatrixPosition(actor.sockets.weapon_mid.matrixWorld)
      fx.group.position.copy(live)
      fx.group.position.y-=scale*1.13
    }else if(mode==='center_aura'||mode==='stride'){
      if(mode==='stride')fx.group.visible=speed>.25
      fx.group.position.copy(actor.group.position)
      fx.group.position.y=0
    }else if(mode==='center_shield'){
      updateGuardPreview(s,fx,glow,actor,scale)
    }else if(mode==='physical_guard'||mode==='impact'){
      live.setFromMatrixPosition(actor.sockets[socket].matrixWorld)
      fx.group.position.set(live.x,0,live.z)
      if(mode==='physical_guard')updateGuardPreview(s,fx,glow,actor,scale,true)
    }
  }
  return {group,actor,target,update,liveWake:wake.live,origins,bladePaths:!binding.ink?sweep?.paths:null,
    releaseAt:mode==='projectile_release'||charge?source:0,
    dispose(){
      actor.dispose()
      target?.dispose()
      crowd?.dispose()
      blast?.dispose()
      disposeTree(visuals)
      group.removeFromParent()
    }}
}
