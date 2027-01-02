import * as T from 'three'
import {createMistLighting} from './mistLighting.js'
import {createMistSources} from './mistSources.js'

// A draft must leave the running simulation intact, including queued
// sub-tick sweeps and the light atlas seen on the last displayed frame.
// Pressure, advection, force splats and the final volume remain shared.
export function createMistHistory(heights,u,target){
  const samples=u.samples.value
  function createBank(geometry?){
    return {
      sources:createMistSources(heights,u.span.value,geometry),
      lighting:createMistLighting(heights,u,target()),
      older:target(),newer:target(),
      priorTrace:target(samples,samples),nextTrace:target(samples,samples),olderTrace:null,
      origin:new T.Vector2(),shift:new T.Vector2(),
      initialized:false,accumulator:0,elapsed:0
    }
  }

  const play=createBank()
  const {geometry}=play.sources
  let bank=play,preview,playOwner,portrait=false
  function clear(b){
    b.initialized=false
    b.olderTrace=null
    b.accumulator=b.elapsed=0
    b.origin.set(0,0)
    b.shift.set(0,0)
    b.sources.reset()
    b.lighting.reset()
  }

  function reset(mode,owner){
    const returning=mode==='play'&&bank===preview&&!portrait&&owner===playOwner
    if(mode==='preview'){
      bank=preview??=createBank(geometry)
      clear(bank)
    }else{
      bank=play
      if(!returning&&!(portrait&&mode==='play'&&owner?.entry))clear(play)
      if(preview)clear(preview)
      portrait=mode==='portrait'
      playOwner=mode==='play'?owner:undefined
    }
    return bank
  }

  // Bind once. An emitter cached by the combat systems follows the active
  // bank without rebuilding a dispatch table or packing argument arrays.
  const emitters={
    emitActor(px,pz,x,z,vx,vz,opts?){bank.sources.emitActor(px,pz,x,z,vx,vz,opts)},
    emitArc(w){bank.sources.emitArc(w)},
    emitBlade(ax,ay,az,bx,by,bz,vx,vz,power?){bank.sources.emitBlade(ax,ay,az,bx,by,bz,vx,vz,power)},
    emitRotor(x,z,dx,dz,radius,rate){bank.sources.emitRotor(x,z,dx,dz,radius,rate)},
    emitImpulse(x,z,dx,dz,size,peak,bias,turn,time){bank.sources.emitImpulse(x,z,dx,dz,size,peak,bias,turn,time)},
    emitProjectile(ax,ay,az,bx,by,bz,radius,speed,heat){
      bank.sources.emitProjectile(ax,ay,az,bx,by,bz,radius,speed,heat)
    },
    emitField(x,z,radius,radial,spin?,heat?){bank.sources.emitField(x,z,radius,radial,spin,heat)},
    emitLight(x,y,z,radius,color,gain?){bank.lighting.emitLight(x,y,z,radius,color,gain)}
  }
  function dispose(){
    play.lighting.dispose()
    preview?.lighting.dispose()
    geometry.dispose()
    playOwner=undefined
  }
  return {play,emitters,geometry,reset,dispose}
}
