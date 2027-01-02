import type {BlockFrame} from '../core/frameTypes.js'
import {BILLBOARD_VERT_PREFIX,DEG,clamp,createTracker,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState} from './shared.js'
import {noiseVolume,volumeVertex} from '../core/volume.js'
import {plume,furnaceFragment} from './furnaceShaders.js'

function embers(ctx,tracker,holder,uniforms,count){
  const seeds=ctx.geo.seededArray(count,4,ctx.jumpRng(618))
  const geo=ctx.geo.instancedPlane({count,attributes:{aSeed:[seeds,4]}})
  const mat=makeBlockMaterial(ctx,{uniforms,
    vertex:`
      attribute vec4 aSeed;
      varying vec2 vUv;
      varying float vHeat;
      ${plume}
      ${BILLBOARD_VERT_PREFIX}
      void main(){
        float life=fract(uTime*(.59+.67*aSeed.y)+aSeed.x);
        float u=min(1.,life*(.83+.5*aSeed.y));
        float angle=aSeed.z*TAU+life*1.8;
        vec3 dir=vec3(cos(angle),sin(angle),0.);
        float fly=life*life;
        vec3 p=spine(u)+dir*breadth(u)*(.54+aSeed.w+.65*fly)+uRise*fly*uWidth*.72;
        vec3 vel=vec3(0.,0.,1.)+dir*(.2+.65*fly)+uRise*.5*fly;
        vHeat=sin(life*3.141593)*smoothstep(uCut-.1,uCut+.1,u);
        vUv=uv;
        float w=uWidth*(.002+.012*aSeed.w);
        gl_Position=projectionMatrix*streakMV(p,vel,position.xy,w,w*(2.+6.*aSeed.y));
      }`,
    fragment:`
      varying vec2 vUv;
      varying float vHeat;
      uniform float uEnv;
      uniform vec3 uHigh,uMid;
      void main(){
        float mask=1.-smoothstep(.14,1.,length((vUv-.5)*2.));
        gl_FragColor=vec4(mix(uMid,uHigh,vHeat)*3.,mask*uEnv*vHeat);
      }`
  })
  tracker.mesh('furnace-embers',geo,mat,9,holder)
}

// Approximate the leading cross sections of the water coil in the emitter
// frame. Their height and radius follow the same advancing front as the skin.
const sections=Array.from({length:28},(_,index)=>{
  const u=(index+1)/28,curl=smoothstep(.64,1,u)
  return {u,radial:.98-.48*u+.23*curl,height:Math.pow(u,.85)-.12*curl,size:.34+.42*Math.sin(Math.PI*u)}
})

function pressureSampler(ctx,params,{holder,inv,tmp}){
  const inverseWorld=new ctx.T.Matrix4()
  let source,name
  const matches=actor=>actor.as===name
  return function counterPressure({schedule,tDisplay,tScene}:import('../core/frameTypes.js').BlockFrame,length,width,center){
    center.set(0,0,0,0)
    if(source!==params.quenchSource){
      source=params.quenchSource
      const dot=source.indexOf('.')
      name=dot===-1?source:source.slice(0,dot)
    }
    const coil=schedule?.actors.find(matches)
    const shape=coil?.doc?.render?.params
    if(!shape||coil.muted||!Number.isFinite(shape.coilHeight)||!Number.isFinite(tDisplay))return 0
    const [a,b]=coil.at
    const phase=(tDisplay/schedule.duration-a)/Math.max(1e-6,b-a)*coil.speed
    if(phase<=0||phase>=1)return 0
    const origin=resolvePoint(ctx,coil.anchor,tScene,coil.position)
    if(!origin)return 0
    const {radius=2.4,coilHeight,turns=2.2,yaw=0}=shape
    const front=smoothstep(0,.56,phase)*1.12
    const time=phase*(coil.doc.duration??2.5)
    // All cross sections share one world-to-emitter transform. Sample it
    // after resolving the moving anchor so a seek always uses the new pose.
    ctx.group.updateWorldMatrix(true,false)
    inverseWorld.copy(ctx.group.matrixWorld).invert()
    let weight=0
    for(const section of sections){
      const u=section.u
      const crest=smoothstep(-.02,.16,front-u)
      if(crest<=0)break
      const angle=u*turns*Math.PI*2+Math.sin(7*u-time*2)*.18-yaw*DEG
      const r=radius*section.radial*coil.scale
      const y=(.11+coilHeight*section.height)*coil.scale
      const size=radius*coil.scale*section.size*crest
      tmp.set(origin[0]+r*Math.cos(angle),origin[1]+y,origin[2]+r*Math.sin(angle))
      tmp.applyMatrix4(inverseWorld).sub(holder.position).applyQuaternion(inv)
      const axial=clamp(tmp.z,0,length)
      const gap=Math.hypot(tmp.x,tmp.y,tmp.z-axial)-size-width*(.1+.77*axial/length)
      const w=crest*smoothstep(-.05,1.1,-gap)
      center.x+=tmp.x*w;center.y+=tmp.y*w;center.z+=tmp.z*w;center.w+=size*w
      weight+=w
    }
    if(weight>0)center.multiplyScalar(1/weight)
    return smoothstep(0,3.8,weight)*(1-smoothstep(.85,1,phase))
  }
}

export function buildFurnace(ctx,params){
  const {T}=ctx,tracker=createTracker(ctx)
  const holder=tracker.add(new T.Group())
  const noise=noiseVolume(ctx)
  const uniforms={
    ...paletteUniforms(ctx),uReach:{value:1},uWidth:{value:1},uCut:{value:0},
    uWake:{value:new T.Vector3()},uRise:{value:new T.Vector3()},uPressure:{value:0},
    uEddies:{value:noise},uHalf:{value:new T.Vector3()},uCoolant:{value:new T.Vector4()}
  }
  uniforms.uIntensity.value=params.intensity
  const material=makeBlockMaterial(ctx,{
    uniforms,side:T.BackSide,blending:T.NormalBlending,
    vertex:volumeVertex,fragment:furnaceFragment(ctx.lod)
  })
  const box=tracker.mesh('furnace-breath',new T.BoxGeometry(2,2,2),material,6,holder)
  embers(ctx,tracker,holder,uniforms,Math.max(20,Math.round(220*ctx.lodFactor)))
  const z=new T.Vector3(0,0,1),dir=new T.Vector3(),target=new T.Vector3()
  const yaw=params.yaw*DEG,pitch=params.pitch*DEG
  const aim=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  const inv=new T.Quaternion(),light=new T.Vector3()
  const counterPressure=pressureSampler(ctx,params,{holder,inv,tmp:light})
  return {
    update(t,extra:BlockFrame={}){
      const st=timeState(t,ctx,params),p=st.p,ts=extra.tScene??t
      const from=resolvePoint(ctx,params.from,ts)
      const to=resolvePoint(ctx,params.to,ts)
      if(from)ctx.group.worldToLocal(holder.position.fromArray(from))
      else holder.position.set(0,1.6,0).addScaledVector(aim,-params.plumeReach*.38)
      if(to)ctx.group.worldToLocal(target.fromArray(to))
      else target.copy(holder.position).addScaledVector(aim,params.plumeReach)
      dir.subVectors(target,holder.position)
      const distance=dir.length()
      if(distance>.001)dir.normalize()
      else dir.copy(aim)
      holder.quaternion.setFromUnitVectors(z,dir)
      inv.copy(holder.quaternion).invert()
      const launch=smoothstep(.06,.52,p)
      const length=Math.max(.08,distance*(.012+.988*launch))
      const width=params.radius*(.04+.96*smoothstep(.02,.4,p))*(1+.055*Math.sin(t*12)+.047*Math.sin(t*19.1))*Math.min(1,.54+length*.073)
      const pressure=params.quenchSource?
        counterPressure(extra,length,width,uniforms.uCoolant.value):
        params.quenchAt<1?smoothstep(params.quenchAt,params.quenchAt+.13,p):0
      const reach=length*(1-.22*pressure)
      const wake=uniforms.uWake.value
      const old=from&&resolvePoint(ctx,params.from,Math.max(0,ts-.34))
      if(old){
        ctx.group.worldToLocal(wake.fromArray(old)).sub(holder.position).applyQuaternion(inv)
        wake.z=0
        wake.clampLength(0,Math.min(width*.85,reach*.38))
      }else wake.set(0,0,0)
      uniforms.uRise.value.set(0,1,0).applyQuaternion(inv)
      uniforms.uReach.value=reach
      uniforms.uWidth.value=width*(1-.31*pressure)
      uniforms.uPressure.value=pressure
      uniforms.uTime.value=t
      uniforms.uCut.value=-.1+1.24*smoothstep(.835,1,p)
      uniforms.uEnv.value=st.env
      box.scale.set(3.2*width,3.2*width,reach*.5+2.2*width)
      box.position.z=reach*.5
      uniforms.uHalf.value.copy(box.scale)
      if(st.env>.001){
        light.copy(holder.position).addScaledVector(dir,reach*.63)
        ctx.group.localToWorld(light)
        ctx.emitLight({position:light.toArray(),color:ctx.palette[1],intensity:st.env*width*16,distance:11+width*2})
      }
    },
    dispose:()=>tracker.dispose()
  }
}
