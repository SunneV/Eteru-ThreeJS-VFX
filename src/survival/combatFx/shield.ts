import * as T from 'three'
import {createWardSurface} from '../../combat/groupWard.js'
import {sat,smooth} from '../../combat/math.js'
import {seal} from '../../combat/surfaces.js'
import {MAX_SHIELD_LAYERS,ORB_HEIGHT,layerRadius,shieldReach} from './limits.js'

// Keep the panel tessellation fixed as the player increases the world radius.
const UNIT=2.2
const BREAK_SECONDS=.76
const restored=new T.Color('#149aae'),depleted=new T.Color('#fb803e')
const palette=['#112875','#149aae','#87fff0','#efffff'].map(value=>new T.Color(value))
const tint=['#44baff','#5affdc','#869aff','#8fffee'].map(value=>new T.Color(value))

// Independent uniforms let a broken shell stay in place while the next shell
// follows the player. Geometry and compiled shaders are shared by all layers.
function copySurface(root,source){
  const surface=source.surface.clone(),shards=source.shards.clone()
  surface.material=source.surface.material.clone()
  shards.material=source.shards.material.clone()
  const uniforms=surface.material.uniforms
  shards.material.uniforms=uniforms
  root.add(surface,shards)
  return {surface,uniforms,shards}
}

function createLayer(parent,index,source){
  const shell=new T.Group()
  shell.name='Aegis '+index
  parent.add(shell)
  const field={center:new T.Vector3(),radius:UNIT}
  const ward=source?copySurface(shell,source):createWardSurface(shell,field,{seed:179})
  const {uniforms:u,shards}=ward
  const flash=seal(shell,palette,1)
  const normal=new T.Vector3(),point=new T.Vector3()
  const strikes=u.strikes.value
  let latest=0,brokenFor=Infinity,restoredFor=Infinity

  function reset(){
    shell.visible=false
    latest=0
    brokenFor=restoredFor=Infinity
    for(const strike of strikes)strike.set(0,0,0,2)
    flash(null,null,0,0,0)
  }

  function block(dx,dz,broken,radius){
    latest=(latest+1)%strikes.length
    const length=Math.hypot(dx,dz)
    const strike=strikes[latest]
    if(length>1e-5){
      const reach=shieldReach(radius)*UNIT/(radius*length)
      strike.set(dx*reach,Math.min(ORB_HEIGHT/radius,1)*UNIT,dz*reach,0)
    }else strike.set(0,UNIT,0,0)
    if(broken){
      brokenFor=0
      u.hole.value.copy(strike)
    }
  }

  function updateContacts(dt,t,lod){
    for(const strike of strikes)strike.w=Math.min(2,strike.w+dt)
    const last=strikes[latest]
    point.copy(last)
    const pulse=1-smooth(last.w/.38)
    normal.copy(point).normalize()
    flash(point,normal,.18+.66*(1-pulse),lod?pulse:0,t)
    return pulse
  }

  function sync(run,t,dt,lod,radius,active,outer,restore){
    if(restore){
      if(brokenFor<Infinity)reset()
      restoredFor=0
    }
    const broken=brokenFor<BREAK_SECONDS
    const charge=active?1:index===1?smooth((run.shieldPct-.65)/.35)*.45:0
    shell.visible=broken||charge>0
    if(!shell.visible)return
    // A fractured shell stays where it broke even when the knight dashes.
    if(!broken||brokenFor===0){
      shell.position.set(run.x,0,run.z)
      shell.scale.setScalar(radius/UNIT)
    }
    const pulse=updateContacts(dt,t,lod)
    const rise=1-smooth(restoredFor/.55)
    const damage=broken?1:outer?sat(1-(run.shieldIntegrity??run.shieldHits/run.shieldHitsMax)):0
    brokenFor+=dt
    const fraction=brokenFor/BREAK_SECONDS
    u.clock.value=t
    u.after.value=broken?brokenFor:-1
    u.fraction.value=broken?fraction:-1
    u.damage.value=damage
    u.high.value.copy(outer?palette[2]:tint[index-1])
    u.mid.value.copy(restored).lerp(depleted,.8*smooth((damage-.28)/.72))
    u.contour.value=broken?0:charge*(outer?.145:.105)
    const ambient=outer?.125+.021*Math.sin(t*2.7):.024
    u.gain.value=broken?.68*(1-smooth((fraction-.54)/.46)):
      charge*(ambient+(outer?.22:.04)*rise+.41*pulse)
    shards.visible=broken||lod>0&&strikes[latest].w<.62
    restoredFor+=dt
  }
  reset()
  return {ward,sync,block,reset}
}

export function createHexShield(parent){
  const layers=[]
  for(let i=1;i<=MAX_SHIELD_LAYERS;i++)layers.push(createLayer(parent,i,layers[0]?.ward))
  const pending=Array.from({length:MAX_SHIELD_LAYERS},()=>new T.Vector3())
  let events=0,breaks=0,lastHits=0,enabled=false

  function reset(){
    for(const layer of layers)layer.reset()
    events=breaks=lastHits=0
    enabled=false
  }
  function block(dx,dz,broken){
    if(events>=pending.length)return
    pending[events++].set(dx,dz,Number(broken))
    if(broken)breaks++
  }
  function sync(run,t,dt,lod){
    const {shieldRadius:radius,shieldHits:hits}=run
    if(run.cast?.flight||!(run.shieldHitsMax>0&&radius>0)){
      if(enabled||events)reset()
      return
    }
    enabled=true
    const active=run.shieldLayers??Number(hits>0)
    // Contact callbacks arrive before the next sync. Reconstruct the radius
    // each projectile encountered, including successive breaks in one frame.
    for(let i=0;i<events;i++){
      const {x,y,z}=pending[i]
      const index=Math.max(1,Math.min(layers.length,active+breaks))
      layers[index-1].block(x,y,z,layerRadius(radius,index,active))
      breaks-=z
    }
    for(let i=1;i<=layers.length;i++){
      const outer=i===Math.max(1,active)
      layers[i-1].sync(run,t,dt,lod,layerRadius(radius,i,active),i<=active,outer,
        i<=active&&hits>lastHits)
    }
    lastHits=hits
    events=breaks=0
  }
  return {sync,block,reset}
}
