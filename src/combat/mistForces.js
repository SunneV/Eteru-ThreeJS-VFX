import {Vector3} from 'three'
import {missilePoint} from './flight.js'
import {meteorPoint} from './meteor.js'
import {sat} from './plan.js'

// Width of the wake in metres, forward momentum, blast radius, impulse,
// signed rotation. These affect the air only, never the damage simulation.
const profiles={
  slash:[.54,2.4,1.28,1.6,1.35],wave:[.81,2.8,1.58,2.1,1.12],
  beam:[.56,1.05,1.5,1.35,.17],lightning:[.37,.73,1.77,2.6,-.82],
  orb:[.74,2.1,2.1,2.85,.71],volley:[.29,.89,.76,.93,-.33],
  bow:[.23,1.31,.84,1.21,.11],crossbow:[.28,1.62,1.01,1.48,-.17],
  meteor:[1.62,3.8,4.7,5.3,.52]
}

// Relative impulse at equal spell power. A sustained channel and a burst
// distribute their energy over different numbers of ticks.
const impulse={
  slash:{chain:1,rise:.87,plunge:1.55,drive:1.19},
  wave:{direct:1,sway:.9,spiral:1.27},
  beam:{channel:1,pulse:1.29,vortex:1.17,sweep:.79,pillar:1.65},
  lightning:{arc:1,chain:.73,thunder:1.55,cloud:1.23},
  orb:{direct:1,lob:1.25,spiral:1.12,detonate:1.52,supernova:1.94},
  volley:{crown:1,fan:.76,rain:1.34},
  bow:{direct:1,lob:1.18,spiral:1.08},
  crossbow:{direct:1,pierce:1.48,burst:.67},
  meteor:{fall:1,comet:1.24,cataclysm:1.73}
}

export function mistForces(plan,cast,emit){
  const c=plan.config
  const [width,drive,radius,blast,swirl]=profiles[c.type]
  const blade=c.type==='slash'||c.type==='wave'
  const ray=c.type==='beam'||c.type==='lightning'
  const meteor=c.type==='meteor'
  const vertical=meteor||['thunder','cloud','pillar'].includes(c.variant)
  const spin=c.variant==='vortex'?2.8:c.variant==='spiral'?1.9:swirl
  const actors=[cast.hero,...cast.opponents]
  const previous=actors.map(()=>new Vector3())
  const tip=new Vector3(),from=new Vector3(),to=new Vector3(),direction=new Vector3()
  const at=(e,t,out)=>meteor?meteorPoint(e,t,out):missilePoint(e,c.type,t,out)
  const force=Math.sqrt(c.force/100)*impulse[c.type][c.variant]
  const gust=new Vector3(),source=new Vector3()
  // The travelling lip sweeps a broad fan in the shot direction. Every
  // launch gets a recoil gust, even if the projectile never makes contact.
  function wave(center,axis,age,size,energy,bias,turn,seed){
    const life=.35+.072*size
    if(age<0||age>=life)return
    const u=age/life
    const r=.34+size*(1-(1-u)**1.54)
    const strength=Math.sqrt(energy)*(1-u*u)
    const band=.36+Math.min(.49,size*.085)+.21*u
    gust.copy(axis).setY(0).normalize().multiplyScalar(2.4*bias*strength)
    emit(center,center,r,gust,4.2*strength,turn*strength,.86*strength,.94*strength,4.8,band,bias,seed,age)
  }
  function release(e,beat,t,power){
    if(e.secondary)return
    const age=t-e.launch
    if(age>.82)return
    source.copy(e.origin)
    if(vertical||c.type==='volley'||c.type==='slash')source.fromArray(beat.stance)
    direction.set(Math.sin(beat.yaw),0,Math.cos(beat.yaw))
    if(!vertical&&c.type!=='slash')direction.copy(e.heading)
    direction.negate()
    const spread=c.type==='volley'||c.variant==='burst'?.48:1
    wave(source,direction,age,Math.min(5.5,(2.3+width)*Math.sqrt(power))*spread,
      power*.61*spread,.8,-spin*beat.lane,e.id+2.34)
  }
  function remember(){
    actors.forEach((unit,i)=>previous[i].copy(unit.rig.group.position))
    tip.setFromMatrixPosition(cast.hero.rig.sockets.weapon_tip.matrixWorld)
  }
  function body(unit,i,dt){
    const actor=unit.rig.group
    if(!actor.visible||actor.scale.x<.3)return
    const a=previous[i],b=actor.position
    if(a.distanceToSquared(b)>4)a.copy(b) // A teleport has no path through the air.
    direction.subVectors(b,a)
    const speed=direction.length()/dt
    const down=Math.max(0,-direction.y/dt)
    const run=sat(speed/8)
    direction.setY(0).normalize().multiplyScalar(Math.min(5.7,speed*.55))
    emit(a,b,.66+.8*run,direction,.54+1.35*run+Math.min(2,down*.29),0,.92,.19*run,1.38)
  }
  function attack(e,t,dt){
    if(t<e.launch||t>e.contact+e.hold+1.17)return
    if(e.groupWard?.primary===false)return
    if(meteor&&!e.groupWard&&e.index!==0)return
    const beat=plan.beats[e.beat],power=beat.power*force
    const age=t-e.contact
    release(e,beat,t,power)
    if(c.type!=='slash'&&!e.secondary&&age<=Math.max(e.hold,dt)){
      if(ray){
        from.copy(e.origin)
        if(c.variant==='sweep'){
          from.setFromMatrixPosition(cast.hero.rig.sockets.staff_orb.matrixWorld)
          to.copy(cast.sweepAim)
        }else to.lerpVectors(from,e.end,sat((t-e.launch)/Math.max(.001,e.contact-e.launch)))
      }else{
        at(e,Math.max(e.launch,t-dt),from)
        at(e,Math.min(e.contact,t),to)
      }
      direction.subVectors(to,from).setY(0).normalize().multiplyScalar(drive*power)
      emit(from,to,width*1.52*Math.sqrt(beat.power),direction,drive*1.15*power,spin*power,.52*power,.4*power,meteor?3.2:1.75)
    }
    if(age<0||(!meteor&&e.defense==='evade'))return
    const broken=e.barrier?.breaks||e.groupWard?.breaks
    const defended=!broken&&(e.defense==='ward'||e.defense==='guard'||!!e.groupWard)
    const response=broken?1.38:defended?.58:e.secondary?.45:1
    const pulse=c.variant==='pulse'?.72+.28*Math.cos(age*26):1
    const gain=(1-sat(age/(.44+e.hold)))**2*power*response*pulse
    const reach=(e.blastRadius??radius)*Math.sqrt(e.radius*force)*(.41+.76*sat(age/.29))
    const center=meteor?e.landing:e.end
    // A descending impact displaces a column. A direct hit pushes a cone
    // along the incoming tangent. A shield sends part of it back.
    direction.copy(e.heading)
    if(!vertical&&!ray&&c.type!=='slash'&&!e.secondary){
      at(e,Math.max(e.launch,e.contact-dt),from)
      direction.subVectors(center,from).normalize()
    }
    const forward=c.variant==='comet'?1.32:vertical?.18:c.impact==='push'?1.18:.88
    direction.setY(0)
    if(defended)direction.negate()
    const size=Math.min(10,(2.1+1.91*(e.blastRadius??radius))*Math.sqrt(power*response))
    const bias=vertical&&c.variant!=='comet'?0:defended?.68:.92
    const energy=power*response*Math.sqrt(blast)
    wave(center,direction,age,size,energy,bias,spin*beat.lane,e.id)
    if(ray&&e.hold>.24)wave(center,direction,age-.23,size*.81,energy*.57,bias,-spin,e.id+4)
    if(gain<=0)return
    direction.multiplyScalar((defended?.61:1)*gain*blast*forward)
    const push=blast*gain*(vertical?1.42:.86)
    emit(center,center,reach,direction,push,spin*gain*beat.lane,.74*gain,.32*gain,vertical?3.3:2.1)
  }
  return {
    reset(t){cast.update(t);remember()},
    step(t,dt){
      const {b,visibility}=cast.update(t)
      actors.forEach((unit,i)=>body(unit,i,dt))
      if(blade&&t>=b.cutStart&&t<=b.cutEnd+dt&&visibility>.5){
        to.setFromMatrixPosition(cast.hero.rig.sockets.weapon_tip.matrixWorld)
        direction.subVectors(to,tip).setY(0).normalize().multiplyScalar(drive*b.power)
        emit(tip,to,width*1.92*b.power,direction,2.4*b.power,swirl*b.lane,.82,.59*b.power,2.65)
      }
      for(const e of plan.events)attack(e,t,dt)
      remember()
    }
  }
}
