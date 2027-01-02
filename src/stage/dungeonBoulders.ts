import {smooth} from './stageProgress.js'
import * as T from 'three'
import {movingBatch} from './cathedralBatches.js'

const defaultCenter=[0,2.2,0]

// All motion is a function of scene time. Cache only the fixed launch
// conditions, so a cut or a reverse seek never depends on a previous pose.
export function createBoulders(group,params,{S,R,rng,rubble,materials,count=40,grow=1,from=undefined}){
  const g=4.9*S
  const {boulderMat}=materials
  // 40 ceiling shatter boulders (for ceilingShatterAt & gravityPullAt..gravityReleaseAt)
  const boulders=[]
  const boulderGroup=new T.Group()
  boulderGroup.name='ceiling_boulders'
  group.add(boulderGroup)
  for(let b=0;b<count;b++){
    const big=(0.18+rng()*0.28)*(grow>1&&b%7===0?grow:1),rad=big*R*(params.gravityField ? .39 : 1)*(grow>1?1.15:1)
    const mesh=new T.Object3D()
    mesh.scale.setScalar(rad)
    mesh.castShadow=true
    mesh.visible=false
    boulders.push({
      mesh,
      launch:new T.Vector3(),velocity:new T.Vector3(),land:0,speed:0,
      groundY:rad*0.72,
      start:from?around(from,(8.4+rng()*.7)*S):[(rng()-0.5)*7.8*S,(8.4+rng()*1.1)*S,(rng()-0.5)*11.5*S],
      fallVel:[(rng()-0.5)*1.2*S,-(1.2+rng()*2.6)*S,(rng()-0.5)*1.2*S],
      rotSpeed:[(rng()-0.5)*5,(rng()-0.5)*5,(rng()-0.5)*5],
      orbitBaseAngle:(b/count)*Math.PI*2+rng()*0.4,
      orbitSpeed:(b%2===0?1:-1)*(1.6+rng()*1.4),
      orbitRadius:(1.6+rng()*3.4)*(0.78*S),
      orbitHeightOffset:(rng()-0.5)*1.9*R,
      blastSpeed:(6.5+rng()*5.5)*(0.75*S),
      seed:rng()*6.28
    })
  }

  // Pieces of a hole start inside it: from=[x,z,radius].
  function around([x,z,radius],y){
    const a=rng()*Math.PI*2,r=Math.sqrt(rng())*radius
    return [x+Math.cos(a)*r,y,z+Math.sin(a)*r]
  }

  const syncBoulders=movingBatch(boulderGroup,rubble,boulderMat,boulders)

  const fall=new T.Vector3(),velocity=new T.Vector3(),orbit=new T.Vector3()
  function ballistic(b,dt,position){
    const vx=b.fallVel[0],vy0=b.fallVel[1],vz=b.fallVel[2]
    const rawY=b.start[1]+vy0*dt-g*dt*dt
    const landed=rawY<=b.groundY
    position.set(b.start[0]+vx*dt,landed?b.groundY:rawY,b.start[2]+vz*dt)
    if(landed)velocity.set(vx*.2,0,vz*.2)
    else velocity.set(vx,vy0-2*g*dt,vz)
  }

  function orbitPosition(b,dt,u,center,out){
    const ang=b.orbitBaseAngle+dt*b.orbitSpeed*(1+.4*u)
    if(params.gravityField){
      // A slanted accretion disc keeps the near side away from the caster.
      const radius=(1.87+.155*b.orbitRadius)*(1-.19*u)
      const tilt=Math.sin(ang)*radius
      out.set(
        center[0]+Math.cos(ang)*radius,
        Math.max(b.groundY+.35,center[1]+tilt*.85+b.orbitHeightOffset*.14),
        center[2]+tilt*.36+b.orbitHeightOffset*.37-.21
      )
    }else{
      const r=b.orbitRadius*(1-.38*u)
      const y=center[1]+b.orbitHeightOffset*(1-.3*u)+Math.sin(ang*2+b.seed)*.32
      out.set(center[0]+Math.cos(ang)*r,Math.max(b.groundY+.35,y),center[2]+Math.sin(ang)*r)
    }
  }

  function rotate(b,spin){
    b.mesh.rotation.set(b.rotSpeed[0]*spin,b.rotSpeed[1]*spin,b.rotSpeed[2]*spin)
  }

  function pull(dt,span,fallTime,center){
    const u=smooth(dt/span),blend=smooth(dt/.65)
    const decel=dt*Math.exp(-dt*3.2)*.4
    for(const b of boulders){
      ballistic(b,fallTime,fall)
      orbitPosition(b,dt,u,center,orbit)
      const sx=fall.x+velocity.x*decel
      const sy=Math.max(b.groundY,fall.y+velocity.y*decel)
      const sz=fall.z+velocity.z*decel
      b.mesh.position.set(sx+(orbit.x-sx)*blend,sy+(orbit.y-sy)*blend,sz+(orbit.z-sz)*blend)
      rotate(b,dt*.65)
    }
  }

  const lastCenter=new T.Vector3()
  let lastDuration,lastField,settledAt,resting=false
  function prepareBlast(duration,span,center){
    if(lastDuration===duration&&lastField===params.gravityField&&
      lastCenter.x===center[0]&&lastCenter.y===center[1]&&lastCenter.z===center[2])return
    lastDuration=duration
    lastField=params.gravityField
    lastCenter.fromArray(center)
    resting=false
    settledAt=0
    const u=smooth(duration/span)
    for(const b of boulders){
      orbitPosition(b,duration,u,center,b.launch)
      const dx=b.launch.x-center[0],dy=b.launch.y-center[1]+.45*S,dz=b.launch.z-center[2]
      const len=Math.hypot(dx,dy,dz)||1
      b.velocity.set((dx/len)*b.blastSpeed,(dy/len)*b.blastSpeed,(dz/len)*b.blastSpeed)
      const vy=b.velocity.y
      b.speed=Math.sqrt(vy*vy+4*g*(b.launch.y-b.groundY))
      b.land=(vy+b.speed)/(2*g)
      settledAt=Math.max(settledAt,b.land+.2*b.speed/g)
    }
  }

  function blast(age,duration){
    for(const b of boulders){
      const {launch,velocity,land,speed}=b
      const bounce=Math.min(Math.max(0,age-land),.2*speed/g)
      const slide=Math.min(land,age)+.34*bounce
      const y=age<land?launch.y+velocity.y*age-g*age*age:b.groundY+bounce*(.2*speed-g*bounce)
      b.mesh.position.set(launch.x+velocity.x*slide,y,launch.z+velocity.z*slide)
      rotate(b,duration*.65+slide*1.6)
    }
  }

  let visible
  function update(t,shatterAt,ageShatter,gravity){
    const active=ageShatter>=0
    if(visible!==active){
      visible=active
      resting=false
      for(const b of boulders)b.mesh.visible=active
      if(!active)syncBoulders()
    }
    if(!active)return
    const pullAt=gravity?.pullAt??params.gravityPullAt??null
    if(pullAt==null||t<pullAt){
      resting=false
      for(const b of boulders){
        ballistic(b,ageShatter,b.mesh.position)
        rotate(b,ageShatter)
      }
    }else{
      const releaseAt=gravity?.releaseAt??params.gravityReleaseAt??null
      const center=gravity?.center??(Array.isArray(params.gravityCenter)?params.gravityCenter:defaultCenter)
      const span=Math.max(.1,(releaseAt??(pullAt+2.5))-pullAt)
      if(releaseAt==null||t<releaseAt){
        resting=false
        pull(t-pullAt,span,Math.max(0,pullAt-shatterAt),center)
      }else{
        const duration=releaseAt-pullAt
        prepareBlast(duration,span,center)
        const age=t-releaseAt
        if(resting&&age>settledAt)return
        blast(age,duration)
        resting=age>settledAt
      }
    }
    syncBoulders()
  }
  return {group:boulderGroup,update}
}
