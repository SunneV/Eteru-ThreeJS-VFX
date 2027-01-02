import * as T from 'three'
import {sat,smooth,stream} from './math.js'
import {strip} from './surfaces.js'

const up=new T.Vector3(0,1,0)

// Sample the baked weapon path, not the last rendered frame. Each spark
// inherits the tip tangent at birth and subsequently falls in world space.
export function bladeEmbers(emit,colors){
  const pos=new T.Vector3(),velocity=new T.Vector3()
  return (time,beat)=>{
    const span=beat.cutEnd-beat.cutStart,path=beat.path
    if(time<beat.cutStart||time>beat.cutEnd+.32)return
    const dt=span/(path.length-1)
    for(let i=1;i<path.length;i++){
      const age=time-(beat.cutStart+i*dt)
      if(age<=0||age>=.32)continue
      const a=path[i-1],b=path[i]
      velocity.subVectors(b.tip,a.tip).divideScalar(dt)
      const speed=T.MathUtils.smoothstep(velocity.length(),2,14)
      if(speed===0)continue
      const phase=i*2.399963+beat.i,sin=Math.sin(phase),cos=Math.cos(phase)
      const life=.22+.095*sin
      if(age>=life)continue
      const alpha=speed*smooth(age/.025)*(1-smooth(age/life))
      pos.lerpVectors(b.tip,b.base,.18+.15*cos)
      velocity.multiplyScalar(.13+.055*cos)
      velocity.x+=cos*.68
      velocity.y+=.74+.86*sin
      velocity.z+=sin*.62
      pos.addScaledVector(velocity,age)
      pos.y-=4.905*age*age
      velocity.y-=9.81*age
      if(pos.y>0)emit(pos,velocity,.009*alpha,.017+.024*velocity.length(),colors[i%3?2:3],1.7*alpha)
    }
  }
}

export function bladeWake(group,colors,flavor,emit,compact=false){
  const ribbons=(compact?[24]:[48,36]).map(segments=>({
    surface:strip(group,colors,flavor,segments),
    tapers:Float64Array.from({length:segments+1},(_,i)=>Math.sin(i/segments*Math.PI)**.45)
  }))
  const embers=bladeEmbers(emit,colors)
  const base=new T.Vector3(),tip=new T.Vector3()
  return (t,b,hero)=>{
    embers(t,b)
    const span=b.cutEnd-b.cutStart
    const age=t-b.cutStart
    const fade=smooth(age/.046)*(1-smooth((age-span)/(.22*b.power)))
    const end=sat(age/span)
    const begin=sat((age-.175*b.power)/span)
    for(let index=0;index<ribbons.length;index++){
      const {surface,tapers}=ribbons[index]
      surface.draw(t,fade*(index?.52:1),(u,a,z,j)=>{
        const v=Math.max(0,begin+(end-begin)*u-.045*index)*(b.path.length-1)
        const i=Math.min(Math.floor(v),b.path.length-2)
        const x=b.path[i],y=b.path[i+1]
        base.lerpVectors(x.base,y.base,v-i)
        tip.lerpVectors(x.tip,y.tip,v-i)
        if(u===1&&!index&&end<1){
          base.setFromMatrixPosition(hero.rig.sockets.weapon_base.matrixWorld)
          tip.setFromMatrixPosition(hero.rig.sockets.weapon_tip.matrixWorld)
        }
        const speed=x.tip.distanceTo(y.tip)*(b.path.length-1)/span
        const taper=tapers[j]*(.3+.7*T.MathUtils.smoothstep(speed,1,11))
        const reach=index?1.08+.05*taper:1
        z.lerpVectors(base,tip,reach)
        a.lerpVectors(base,tip,reach-taper*(index?.077:.82))
      })
    }
  }
}

// Each pair of ribbons shares a sweep plane. Only the leading layer
// touches the ground, so the secondary strip can reuse its local frame.
export function waveRenderer(c,colors,emit,{strips,body,crossing,point,dir,lateral,segments,project=undefined as ((...args:unknown[])=>void)|undefined}){
  const normal=new T.Vector3(),v=new T.Vector3(),seam=new T.Vector3(),spray=new T.Vector3(),arc=new T.Vector3()
  const shape=c.wave,rift=shape==='rift'
  const tapers=Float64Array.from({length:segments+1},(_,i)=>{
    const x=i/segments*2-1
    return Math.max(0,1-x*x)**.63
  })
  const ripple=new Float64Array(segments+1)
  return function wave(t,e,b,size,gain,u){
    const radius=size*(rift?1.86:1.55)*(.42+.58*smooth(u/.25))
    for(let i=0;i<strips.length;i++){
      const secondary=i%2
      if(!secondary){
        const crossTilt=b?.crossTilt??.83
        const tilt=(e.variant==='spiral'?u*Math.PI*2:0)+(rift?Math.PI*.5:shape==='cross'?(i<2?crossTilt:-crossTilt):b.tilt)+e.roll*.7
        lateral.copy(e.side).multiplyScalar(Math.cos(tilt)).addScaledVector(up,Math.sin(tilt)).normalize()
        normal.crossVectors(lateral,e.heading).normalize()
        const cloud=i===0?body:crossing
        v.copy(point).addScaledVector(dir,-.48*radius)
        cloud(v,dir,radius*1.08,radius*(rift?.59:.43),radius*.81,t,gain*.87,1,u,e.seed,lateral)
        // Trace the lower edge against the stage. A high or horizontal
        // cut has no ground sparks. Slow time stretches their origin too.
        if(Math.abs(lateral.y)*radius>point.y&&t>e.launch&&t<e.contact){
          let x=-point.y/(radius*lateral.y)
          const bend=rift?.48:.73
          x+=dir.y*bend*x*x/lateral.y
          seam.copy(point).addScaledVector(lateral,x*radius).addScaledVector(dir,-radius*bend*x*x)
          project?.(x,0,0,null,seam)
          seam.y=.035
          const random=stream(e.seed,71+i)
          for(let j=0;j<(c.compact?16:52);j++){
            const life=(t*4.3+random())%1
            spray.copy(dir).multiplyScalar(-.5-random()).addScaledVector(e.side,(random()-.5)*.88)
            spray.y=.15+random()*.78
            v.copy(seam).addScaledVector(spray,life*size)
            v.y=Math.max(.034,v.y-.72*life*life)
            spray.y-=life
            emit(v,spray,.012*size,.086*size*(1-life),colors[j%2?2:4],2*gain*(1-life))
          }
        }
      }
      strips[i].draw(t+e.roll,gain*(secondary?.66:1),(f,a,z,j)=>{
        const x=f*2-1,taper=tapers[j]
        if(!secondary)ripple[j]=.09*Math.sin(x*4+t*8)*taper
        const curve=radius*((rift?.48:.73)*x*x+secondary*.18)
        arc.copy(point).addScaledVector(lateral,x*radius).addScaledVector(dir,-curve)
        arc.addScaledVector(normal,radius*(ripple[j]+secondary*.12))
        z.copy(arc)
        a.copy(arc).addScaledVector(dir,-radius*taper*(secondary?.13:rift?1.02:.68))
        // Live arenas can project the moving edge and ground contact onto
        // their exact damage sector while preserving the original 3D sweep.
        project?.(x,taper,secondary,a,z)
      })
    }
  }
}
