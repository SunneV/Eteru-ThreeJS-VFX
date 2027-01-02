import * as T from 'three'
import {flightRenderer} from '../../combat/flight.js'
import {sat,smooth} from '../../combat/math.js'
import {TAU} from '../arena.js'
import {seal,strip} from '../../combat/surfaces.js'
import {volume} from '../../combat/volume.js'
import {channel,paint,vortex} from './palettes.js'
import {BEAM_SOURCE_Y,BEAM_TARGET_Y} from './profile.js'

interface ShotTiming {
  variant?:string
  seed?:number
  contact?:number
  hold?:number
  radius?:number
  pulsePhase?:number
}


const up=new T.Vector3(0,1,0)

export function createRay(group,colors,emit,detailed){
  const c={type:'beam',variant:'channel',compact:true,fineBeam:true,seed:1024}
  const baseShot={
    launch:0,flight:0,slow:0,roll:0,curve:0,defense:'hit',
    origin:new T.Vector3(),end:new T.Vector3(),heading:new T.Vector3(),side:new T.Vector3()
  }
  const shot:typeof baseShot & ShotTiming=baseShot
  const {origin,end,heading,side}=shot
  const flight=detailed?flightRenderer(group,c,colors,2,emit):null
  const shell=strip(group,colors,2,48)
  const focus=detailed?seal(group,colors,1):null
  const tip=detailed?volume(group,colors,0,true):null
  const p=new T.Vector3(),offset=new T.Vector3()
  const front=new T.Vector3()
  shell.mesh.name='Beam core'

  function draw(b,lod,detail){
    if(Math.hypot(b.bx-b.ax,b.bz-b.az)<.01)return false
    const t=b.age,rank=b.level||1
    const mode=b.evolved?'vortex':rank>=3?'pulse':'channel'
    const pulse=mode==='pulse'
    paint(colors,b.evolved?vortex:channel)
    origin.set(b.ax,BEAM_SOURCE_Y,b.az)
    end.set(b.bx,BEAM_TARGET_Y,b.bz)
    heading.subVectors(end,origin).normalize()
    side.crossVectors(up,heading).normalize()
    // Collision is already active. The channel reaches its endpoint at
    // launch, sustains full strength, and decays during the last fifth.
    shot.variant=c.variant=mode
    shot.seed=b.id??c.seed
    shot.contact=.8*b.duration
    shot.hold=b.duration-shot.contact
    shot.radius=b.radius*(b.evolved?1.52:2.55)
    shot.roll=shot.seed*.139
    const gain=1-smooth((t-shot.contact)/shot.hold)
    const phase=rank>=3&&b.tick>0&&Number.isFinite(b.next)?
      b.next>b.tick?sat(1-(b.next-t)/b.tick):0:t*(1.9+rank*.12)%1
    shot.pulsePhase=phase
    if(detail){
      c.compact=lod<2
      flight.update(t,shot,null,origin)
      front.lerpVectors(origin,end,phase)
      focus(front,heading,b.radius*(1.17+.54*phase),gain*Math.sin(phase*Math.PI)*.78,t*4)
      const size=b.radius*(1.51+.33*Math.cos(t*23))
      tip(end,heading,size,size,size*.8,t,gain*.94,0,1,shot.seed)
      shell.mesh.visible=false
    }else{
      flight?.hide()
      focus?.(null,null,0,0,0)
      tip?.()
      // A single strip retains the entire damaging line at minimum detail.
      const power=pulse?.78+.22*Math.cos(phase*TAU):1
      shell.draw(t,gain,(u,a,z)=>{
        p.lerpVectors(origin,end,u)
        const spin=t*17+u*27
        if(b.evolved)p.y+=Math.sin(spin)*Math.sin(u*Math.PI)*b.radius*.33
        offset.copy(side).multiplyScalar(b.radius*power*(.81+.12*Math.sin(spin)))
        a.copy(p).sub(offset)
        z.copy(p).add(offset)
      })
    }
    // The thin travelling helix also keeps a narrow beam legible when
    // viewed along its own axis. It shares one spark buffer with all waves.
    const count=(b.evolved?22:8)+rank*2
    for(let i=0;i<count;i++){
      const u=(i/count+phase)%1
      const angle=u*(b.evolved?26:11)-t*12
      const r=b.radius*(b.evolved?.84:.39)*Math.sin(u*Math.PI)
      p.lerpVectors(origin,end,u).addScaledVector(side,r*Math.cos(angle))
      p.y+=r*Math.sin(angle)
      emit(p,heading,.045*b.radius,.13+b.radius*.44,colors[b.evolved&&i%2?5:3],gain*.96)
    }
    for(let i=0;i<(detail?13:5);i++){
      const a=i*2.4+t*2.2,u=(t*4+i*.618)%1
      offset.copy(side).multiplyScalar(Math.cos(a))
      offset.y=Math.sin(a)
      p.copy(end).addScaledVector(offset,b.radius*(.24+u*1.23))
      offset.addScaledVector(heading,-.57)
      emit(p,offset,b.radius*.056,b.radius*(.61-u*.47),colors[i%2?2:3],gain*1.85*(1-u))
    }
    return true
  }
  return draw
}
