import {isZone} from './countZones.js'
import {debut} from './bestiary.js'
import {hit} from './damage.js'
import {assignWard,raiseWard} from './enemyWard.js'
import {enemyHeight} from './enemies/outfits.js'
import {spawnEnemy} from './entities.js'
import {elitePatterns,phases} from './patterns.js'
import {rebuild} from './progression.js'
import {createRun,simulate} from './simulation.js'

const heading=Math.PI*.25

// The book uses the actual rig and encounter simulation. Disabling the
// director and weapons leaves one repeatable enemy action in isolation.
export function createSpecimen(source,{enemy,action=undefined},{fx=undefined,mist=undefined}){
  const entry=debut(enemy)
  const move=entry.actions.includes(action)?action:null
  let run,e,elapsed,fired
  const baseScene={id:enemy,x:0,z:0,distance:11.2,rotate(delta){if(!move)e.turn+=delta},get run(){return run},step}
  const scene:typeof baseScene & {focus?:number,tilt?:number}=baseScene
  function reset(){
    run=createRun({heroId:source.hero.id,arena:false,mist,seed:907})
    run.weapons={}
    run.fx=fx
    fx?.reset()
    rebuild(run)
    const close=move==='sweep'||move==='split'||move==='lunge'
    const d=!move?0:close?2.16:move==='chase'?3.09:5.72
    e=spawnEnemy(run,enemy,-d*.94,d*.342)
    e.angle=heading-.32
    e.hp=e.maxHp=e.hpTrail=entry.hp
    e.speed=entry.speed
    if(entry.ward)assignWard(run,e,true)
    fired=false
    elapsed=0
    if(!move){
      e.specimen=true
      run.specimen=e
      e.turn=0
      const h=enemyHeight(e)
      scene.distance=Math.max(2.94,h*2.67)
      scene.focus=h*.51+(e.bodyType==='bat'?.33:.04)
      scene.tilt=.18
    }else{
      if(e.isBoss){
        e.stage=phases.findIndex(stage=>stage.patterns.includes(move))
        raiseWard(e,phases[e.stage].ward)
      }
      const pattern=e.isBoss?phases[e.stage].patterns:elitePatterns[enemy]
      e.pattern=Math.max(0,pattern?.indexOf(move)??0)
      e.teleCd=.29
      scene.x=e.x*.5
      scene.z=e.z*.5
      scene.focus=e.isElite?1.46:1.04
      const wide=move==='tide'||isZone(move)
      scene.tilt=wide?.72:.42
      scene.distance=wide?19.4:e.isElite?13.3:10.4
    }
  }
  function step(dt){
    if(move&&(elapsed>3.74||run.ended))reset()
    elapsed+=dt
    if(!move){
      run.elapsed=run.airTime=elapsed
      run.stepTime=dt
      e.angle=heading-.32+Math.sin(elapsed*.67)*.31+e.turn
      mist?.emitLight(0,.61,0,3.8,e.eyeColor,.88)
      mist?.emitField(0,0,2.4,.22,.53,.18)
      mist?.step(dt,0,0,elapsed)
      return
    }
    if(!fired&&move==='split'&&elapsed>=1.12){
      fired=true
      hit(run,e,'slash',e.hp,-1,0,.33)
    }
    simulate(run,dt)
    if(e.windup>0||run.enemyOrbs.length)e.teleCd=10
  }
  reset()
  return scene
}
