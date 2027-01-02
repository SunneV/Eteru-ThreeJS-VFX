import {statusFx} from './enemies/statusFx.js'
import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {stream,sat} from '../combat/math.js'
import {sparks} from '../combat/surfaces.js'
import {createLightning} from '../combat/lightning.js'
import {volume} from '../combat/volume.js'
import {elements} from '../combat/plan.js'

interface SparkMotion {
  x?:number
  y?:number
  z?:number
  color?:import('three').Color
  vx?:number
  vz?:number
  vy?:number
  size?:number
}

interface BlastState {
  x?:number
  z?:number
  r?:number
  electric?:boolean
  seed?:number
}

interface BoltTiming {
  launch?:number
  contact?:number
  radius?:number
  seed?:number
}


const palette=colors=>colors.map(c=>new T.Color(c))
export const frost=palette(elements.ice.colors)
const flame=palette(elements.fire.colors)
const up=new T.Vector3(0,1,0)
const maxBolts=16

export function createImpactFx(parent){
  const root=new T.Group()
  parent.add(root)
  const point=new T.Vector3(),dir=new T.Vector3(),caster=new T.Vector3()
  const ailments=statusFx(root)
  const particles=sparks(root,720),rng=stream(128,87)
  const motes=Array.from({length:500},():{age:number,life:number} & SparkMotion=>({age:1,life:0}))
  const lightning=createLightning(root,frost,particles.emit,true)
  const timing={ready:0,release:0,power:1}
  const bolts=[],cache=Array.from({length:maxBolts},():{variant:string,origin:import('three').Vector3,end:import('three').Vector3,hold:number} & BoltTiming=>({
    variant:'thunder',origin:new T.Vector3(),end:new T.Vector3(),hold:0.215
  }))
  const ringGeo=new T.RingGeometry(0.963,1,72).rotateX(-Math.PI/2)
  const rings=Array.from({length:12},()=>{
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    const mesh=new T.Mesh(ringGeo,mat)
    root.add(mesh)
    mesh.visible=false
    const result={mesh,age:1}
    return result as typeof result & {radius?:number}
  })
  const blasts=Array.from({length:6},():{fire:ReturnType<typeof volume>,ice:ReturnType<typeof volume>,age:number} & BlastState=>({
    fire:volume(root,flame,0,true),ice:volume(root,frost,1,true),age:1
  }))
  let seed=0,nextRing=0,nextMote=0,nextBlast=0,detail=2

  function ring(x,z,radius,color){
    const r=rings[nextRing++%rings.length]
    r.mesh.position.set(x,0.065,z)
    r.mesh.material.color.set(color).multiplyScalar(1.6)
    r.age=0
    r.radius=radius
  }
  function burst(x,y,z,power,color,count){
    const total=Math.ceil(count*(0.36+0.32*detail))
    for(let i=0;i<total;i++){
      const m=motes[nextMote++%motes.length]
      const a=rng()*Math.PI*2,speed=power*(0.9+rng()*3.4)
      m.age=0;m.life=0.16+rng()*0.32
      m.x=x;m.y=y;m.z=z;m.color=color
      m.vx=Math.cos(a)*speed;m.vz=Math.sin(a)*speed
      m.vy=(rng()*3.6+0.35)*Math.sqrt(power)
      m.size=(0.012+0.017*rng())*Math.sqrt(power)
    }
  }
  function blast(x,z,radius,electric=false){
    const b=blasts[nextBlast++%blasts.length]
    b.x=x;b.z=z;b.r=radius;b.electric=electric;b.age=0;b.seed=seed++
    burst(x,0.56,z,radius*0.88,electric?frost[2]:flame[2],28)
  }
  function bolt(time,x,z,fromX,fromZ){
    if(!cache.length)return
    const b=cache.pop()
    b.origin.set(fromX??x+0.48,fromX==null?9.5:0.96,fromZ??z-0.58)
    b.end.set(x,0.78,z)
    b.launch=time-0.035
    b.contact=time
    b.radius=fromX==null?1.08:0.53
    b.seed=seed++
    bolts.push(b)
  }
  function debris(dt){
    for(const m of motes){
      if(m.age>=m.life)continue
      m.age+=dt
      const t=m.age,f=1-sat(t/m.life)
      point.set(m.x+m.vx*t,m.y+m.vy*t-7.5*t*t,m.z+m.vz*t)
      if(point.y<0.03)continue
      dir.set(m.vx,m.vy-t*15,m.vz)
      particles.emit(point,dir,m.size*f,m.size*(1+5*f),m.color,2.1*f)
    }
  }
  function clouds(dt,t){
    for(let i=0;i<blasts.length;i++){
      const b=blasts[i]
      b.fire();b.ice()
      if(b.age>=1)continue
      b.age+=dt/(b.electric?0.34:0.58)
      const u=sat(b.age),r=b.r*(0.26+0.64*(1-(1-u)**3))
      if(i>=2+2*detail)continue
      point.set(b.x,0.32+u*0.76,b.z)
      const draw=b.electric?b.ice:b.fire
      draw(point,up,r,r,r*0.72,t,(1-u)**1.5*0.92,3,u,b.seed)
    }
    for(const r of rings){
      if(r.age>=1){r.mesh.visible=false;continue}
      r.age+=dt/0.43
      r.mesh.visible=true
      r.mesh.scale.setScalar(Math.max(0.001,r.radius*sat(r.age)*(2-sat(r.age))))
      r.mesh.material.opacity=(1-sat(r.age))**1.25
    }
  }
  function status(run){
    for(const e of run.enemies){
      if(e.hp<=0||!(e.burnTimer>0||e.slow>0))continue
      ailments.draw(e,run.elapsed,detail)
      const fire=e.burnTimer>0
      for(let i=0;i<2+detail;i++){
        const a=i*2.39+e.phase+run.elapsed*(fire?4.6:-1.85)
        const f=(i*0.59+e.phase+run.elapsed*(fire?1.65:0.8))%1
        point.set(e.x+Math.sin(a)*e.radius,0.12+f*e.radius*2.6,e.z+Math.cos(a)*e.radius)
        particles.emit(point,up,0.042,fire?0.145:0.06,fire?flame[2]:frost[2],1.45)
      }
    }
  }
  function sync(run,dt,lod){
    detail=lod
    particles.clear()
    debris(dt)
    clouds(dt,run.elapsed)
    status(run)
    ailments.flush()
    for(let i=bolts.length-1;i>=0;i--){
      if(run.elapsed-bolts[i].contact>0.34)cache.push(bolts.splice(i,1)[0])
    }
    caster.set(run.x,1.4,run.z)
    timing.ready=run.elapsed-1
    timing.release=run.elapsed-0.8
    lightning(run.elapsed,timing,caster,bolts)
    particles.flush()
  }
  function reset(){
    for(const r of rings){r.age=1;r.mesh.visible=false}
    for(const b of blasts){b.age=1;b.fire();b.ice()}
    for(const m of motes)m.life=0
    ailments.flush()
    cache.push(...bolts)
    bolts.length=0
    particles.clear()
    particles.flush()
  }
  return {sync,reset,bolt,blast,ring,burst,dispose:()=>disposeTree(root)}
}
