import {PASSIVES,WEAPONS} from './data.js'
import {placeMonument} from './districts.js'
import {raiseWard} from './enemyWard.js'
import {spawnEnemy} from './entities.js'
import {prepareDash,releaseDash} from './movement.js'
import {rebuild} from './progression.js'
import {syncShield} from './shield.js'
import {shootEnemy} from './projectiles.js'
import {createRun,simulate} from './simulation.js'
import {previewBuild} from './upgrades.js'
import {triggerUltimate} from './ultimate.js'

const right=Math.SQRT1_2
const targetAngle=Math.PI*.7
// A passive has its own effect, even when it unlocks a weapon evolution.
// Unknown rewards stay neutral rather than firing the hero's basic attack.
export function previewTarget(build,choice){
  const id=choice.target||choice.id
  return build.profiles[id]||PASSIVES[id]||id==='coins'?id:null
}

function dummy(run,x,z){
  const e=spawnEnemy(run,'skeleton',x,z)
  e.stun=12
  e.angle=Math.atan2(-x,-z)
  e.contactCd=12
  return e
}

// Rehearse a single ability with the actual upgraded stats. Only the time
// to first contact or recharge is skipped. The real run stays frozen.
export function createPreview(source,choice,{fx,mist}:{
  fx?:{reset():void}
  mist?:{emitLight(...values:unknown[]):void,emitField(...values:number[]):void}
}){
  const build=previewBuild(source,choice)
  const id=previewTarget(build,choice)
  const x=Math.sin(targetAngle),z=Math.cos(targetAngle)
  let run,age,resetAt,fired,walker
  const scene={id,x:0,z:0,distance:11.2,get run(){return run},step}

  function reset(){
    run=createRun({heroId:build.hero.id,arena:false,mist,seed:771})
    const {stats,profiles,...loadout}=build
    Object.assign(run,loadout,{fx,weapons:WEAPONS[id]?{[id]:build.weapons[id]||1}:{}})
    fx?.reset()
    rebuild(run)
    age=0
    fired=false
    walker=null
    resetAt=3
    run.aimAngle=targetAngle
    const p=run.profiles[id]
    if(!p){
      run.gift=id
      scene.distance=6.9
      resetAt=Infinity
      run.aimAngle=Math.PI/4-.18
    }else if(id==='ultimate'){
      run.ultimaCharge=100
      run.aimAngle=Math.PI/4
      for(let i=0;i<9;i++){
        const a=i*2.39,d=3.1+(i%3)*1.32
        dummy(run,Math.sin(a)*d,Math.cos(a)*d)
      }
      if(run.ultimateId==='angel'){
        // Keep the first automatic target far enough away to see the dive.
        for(const target of run.enemies){target.x*=1.33;target.z*=1.33}
      }
      resetAt=3.8
      scene.distance=17
    }else if(id==='dash'){
      // Show a real solid gate with a collision slab in the Rift rehearsal.
      const mid=right*p.distance*.5
      if(p.gate){
        const wall={id:run.nextId++}
        placeMonument(wall,'gate',mid,-mid,false)
        run.walls.push(wall)
      }
      // Lock the rehearsal onto the far side even if a dummy at departure
      // is closer than the ones demonstrating the exit shockwave.
      Object.assign(run.input,{tx:mid*2,tz:-mid*2,hasPointer:true})
      prepareDash(run)
      run.aimAngle=Math.PI*.75
      scene.x=right*p.distance*.5;scene.z=-scene.x
      scene.distance=Math.max(11.5,p.distance*(p.aftershock||p.undertow?2.36:1.95))
      if(p.gate||p.transfer)dummy(run,mid*.63,-mid*.63)
      if(p.element&&!p.gate)dummy(run,scene.x+.14,scene.z)
      if(p.undertow)dummy(run,-1.23,.57)
      if(p.aftershock)dummy(run,2*mid+.92,-2*mid+.36)
      if(p.collapse)resetAt=3.12
    }else if(id==='moonstep'&&p.traps){
      scene.x=.87;scene.z=-.42;scene.distance=12.4
      const mark=dummy(run,4.52,0)
      mark.maxHp=mark.hp=18*p.damage
      walker=dummy(run,-3.49,-2.29)
      walker.maxHp=walker.hp=p.trapDamage*.93
      Object.assign(run.input,{hasPointer:true,tx:mark.x,tz:mark.z})
      run.cooldowns[id]=.46
      resetAt=3.13
    }else if(id==='moon_crown'&&p.orders){
      scene.x=2.88;scene.z=-1.98
      scene.distance=12.61
      const first=dummy(run,1.1,-1.1)
      const second=dummy(run,3.54,-2.36)
      second.maxHp=second.hp=3.1*p.ram
      dummy(run,5.75,-1.85)
      dummy(run,4.35,-3.6)
      const guard=dummy(run,6.12,-4.58)
      raiseWard(guard,Math.round(p.damage*p.breaker*2.35))
      Object.assign(run.input,{hasPointer:true,tx:first.x,tz:first.z})
      run.cooldowns[id]=.46
      resetAt=3.18
    }else if(id==='wave'&&p.returning){
      const d=p.range*.5
      scene.x=x*d;scene.z=z*d
      scene.distance=p.range*1.81
      // Both flanks sit outside the outward arc, inside the return paths.
      const flank=Math.min(p.radius*2.39,p.range*.406)
      for(const s of [-1,0,1])dummy(run,scene.x+s*z*flank,scene.z-s*x*flank)
      Object.assign(run.input,{hasPointer:true,tx:x*p.range,tz:z*p.range})
      run.cooldowns[id]=.46
      resetAt=Math.max(2.84,.85+2.21*p.range/p.speed)
    }else if(id==='shield_parry'){
      scene.distance=12.4
      if(choice.field==='repair'){
        // Start near the end of a real recharge. Let the recovered shell
        // catch the next projectile before looping the showcase.
        run.shieldHits=0
        run.shieldCd=p.cooldown*.17
        syncShield(run)
      }else if(choice.field==='repulse'){
        run.shieldHits-=p.integrity-1
        syncShield(run)
        const d=p.radius+.81
        for(const a of [-1.04,1.04,2.14])dummy(run,Math.sin(a)*d,Math.cos(a)*d)
      }else if(choice.field==='reprisal'){
        dummy(run,x*4.14,z*4.14)
      }else if(p.cycle)dummy(run,1.98,-1.34)
      run.aimAngle=Math.PI/4
      resetAt=4.1
    }else{
      const area=id==='aura'||id==='orbit'
      const d=area?p.range*.91:Math.min(p.range*.7,id==='slash'?3:4.2)
      if(!area){scene.x=x*d*.44;scene.z=z*d*.44}
      scene.distance=Math.max(11,d*3.1,(p.blast||p.radius||0)*2.6)
      const n=area||id==='moon_crown'||id==='needles'||id==='lightning'||id==='amber'||id==='furrows'?5:3
      for(let i=0;i<n;i++){
        const delta=Math.ceil(i/2)*(i%2===1?1:-1)
        const a=targetAngle+delta*(area?Math.PI*.4:id==='slash'?.46:id==='moon_crown'?.248:.39)
        const r=d+(area?0:.32*Math.abs(delta))
        const actor=dummy(run,Math.sin(a)*r,Math.cos(a)*r)
        if(id==='moon_crown'&&i===0)raiseWard(actor,Math.round(p.damage*p.breaker*2.35))
      }
      run.cooldowns[id]=.46
      resetAt=Math.max(2.5,Math.min(4.2,p.cooldown*2+.58))
    }
  }

  function step(dt){
    if(age>=resetAt)reset()
    age+=dt
    if(run.gift){
      const tint=PASSIVES[id]?.accent||'#ffd15c'
      const beat=.5+.5*Math.cos(age*5.4)
      mist?.emitLight(0,.71,0,2.4,tint,.85+beat*.66)
      mist?.emitField(0,0,1.98,id==='soul_magnet'?-1.35:.4*beat,.75,.19)
    }
    if(!fired&&age>=(id==='dash'?.86:choice.field==='repair'?1.66:.33)){
      fired=true
      if(id==='dash')releaseDash(run)
      if(id==='ultimate'&&triggerUltimate(run))resetAt=age+run.cast.duration+.52
      if(id==='shield_parry'){
        shootEnemy(run,{x:x*5.4,z:z*5.4,name:'Oracle',isElite:true},targetAngle-Math.PI,4.7,.31,choice.field!=='reprisal'&&choice.field!=='repair')
      }
    }
    if(walker&&walker.hp>0&&age>.94)walker.x+=dt*2.35
    simulate(run,dt)
  }
  reset()
  return scene
}
