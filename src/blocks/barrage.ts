import type {BlockFrame} from '../core/frameTypes.js'
import {defineBlock} from '../core/blocks.js'
import {blockMeta,clamp,createTracker,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState} from './shared.js'
import {contactPattern,planeRotation} from './contactPlane.js'

function makeBolts(ctx,tracker,uniforms,count){
  const geo=ctx.geo.instancedPlane({count,attributes:{
    aTail:[new Float32Array(count*3),3,true],
    aHead:[new Float32Array(count*4),4,true]
  }})
  const mat=makeBlockMaterial(ctx,{
    uniforms,
    vertex:`
      uniform float uRadius;
      attribute vec3 aTail;
      attribute vec4 aHead;
      varying vec2 vUv;
      varying float vVisible;
      void main(){
        vUv = uv;
        vVisible = aHead.w;
        vec4 a = modelViewMatrix * vec4(aTail, 1.0);
        vec4 b = modelViewMatrix * vec4(aHead.xyz, 1.0);
        vec2 axis = b.xy - a.xy;
        vec2 lateral = length(axis) < 0.0001 ? vec2(0.,1.) : normalize(vec2(-axis.y,axis.x));
        vec4 pos = mix(a,b,uv.x);
        pos.xy += lateral * (position.y * 3.2 * uRadius);
        gl_Position = projectionMatrix * pos;
      }
    `,
    fragment:`
      uniform vec3 uMid,uHigh;
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vVisible;
      void main(){
        float x = vUv.x;
        float w = (0.10 + 0.90 * x) * sqrt(max(0.001,1.0-smoothstep(0.944,1.0,x)));
        float r = abs(2.0*vUv.y-1.0)/w;
        float core = 1.0-smoothstep(0.14,0.31,r);
        float halo = exp(-r*r*5.0);
        float wake = smoothstep(0.0,0.76,x);
        float nose = smoothstep(0.78,0.97,x);
        vec3 col = mix(uMid,uHigh,core*x) + nose*halo*vec3(0.46);
        gl_FragColor = vec4(col * uIntensity, sat(core+0.38*halo+nose*halo) * wake * vVisible);
      }
    `
  })
  tracker.mesh('barrage-bolts',geo,mat,5)
  return geo.attributes
}

function makeSparks(ctx,tracker,uniforms,count){
  const perHit=Math.max(9,Math.round(32*ctx.lodFactor))
  const n=count*perHit
  const hits=new ctx.T.InstancedBufferAttribute(new Float32Array(count*4),4,false,perHit)
  hits.setUsage(ctx.T.DynamicDrawUsage)
  const geo=ctx.geo.instancedPlane({count:n,attributes:{
    aHit:hits,aSeed:[ctx.geo.seededArray(n,4,ctx.jumpRng(418)),4]
  }})
  const mat=makeBlockMaterial(ctx,{
    uniforms,
    vertex:`
      uniform vec3 uRight,uUp,uNormal;
      uniform float uRadius;
      attribute vec4 aHit,aSeed;
      varying vec2 vUv;
      varying float vFlash,vAlpha;
      void main(){
        vUv = uv;
        float age = max(0.,aHit.w);
        float life = age / (0.18+0.28*aSeed.z);
        vAlpha = step(0.,aHit.w) * (1.-smoothstep(0.10,1.,life));
        vFlash = step(aSeed.w,0.09);
        float angle = aSeed.x * 6.2831853;
        vec3 lateral = uRight*cos(angle)+uUp*sin(angle);
        vec3 velocity = (lateral*(0.6+0.4*aSeed.w)+uNormal*(0.08+1.15*aSeed.y))*(2.5+4.1*aSeed.z);
        vec4 mv = modelViewMatrix*vec4(aHit.xyz+velocity*age*(1.-vFlash),1.);
        vec2 arrow = (modelViewMatrix * vec4(velocity,0.)).xy;
        vec2 dir = length(arrow)>0.0001 ? normalize(arrow) : vec2(0.,1.);
        float sz = max(0.025,uRadius);
        vec2 extent = mix(vec2(0.16+0.24*aSeed.w,1.3+1.85*aSeed.z),vec2(4.5),vFlash);
        mv.xy += (dir*position.y*extent.y+vec2(dir.y,-dir.x)*position.x*extent.x)*sz*(1.-sat(life));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragment:`
      uniform vec3 uMid,uHigh;
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vAlpha,vFlash;
      void main(){
        vec2 q = 2.*vUv-1.;
        float m = mix(1.-smoothstep(0.24,1.,abs(q.x)+abs(q.y)),exp(-dot(q,q)*4.),vFlash);
        gl_FragColor = vec4(mix(uHigh,uMid,0.58*vFlash)*uIntensity,vAlpha*m);
      }
    `
  })
  tracker.mesh('barrage-impact',geo,mat,6)
  return hits
}

function makeFurrow(ctx,tracker,uniforms){
  const uA={value:new ctx.T.Vector3()},uB={value:new ctx.T.Vector3()}
  const floor={...uniforms,uA,uB,uLead:{value:0}}
  const groundAxes=`
    uniform vec3 uA,uB;
    uniform float uLead;
    vec3 sideAxis(){
      vec2 d = uB.xz - uA.xz;
      return length(d)>0.001 ? normalize(vec3(-d.y,0.,d.x)) : vec3(1.,0.,0.);
    }
  `
  const gouge=makeBlockMaterial(ctx,{
    uniforms:floor,blending:ctx.T.NormalBlending,
    vertex:`
      ${groundAxes}
      varying vec2 vUv;
      void main(){
        vUv = uv;
        vec3 p = mix(uA,uB,uv.x) + sideAxis()*position.y*0.68;
        gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragment:`
      uniform float uLead,uPhase,uSeed;
      varying vec2 vUv;
      void main(){
        float grit = fbm(vUv*vec2(180.,7.)+uSeed);
        float edge = abs(vUv.y*2.-1.)+grit*0.46;
        float fade = smoothstep(0.,0.04,uLead-vUv.x)*(1.-smoothstep(0.82,1.,uPhase));
        vec3 soil = mix(vec3(0.018,0.011,0.008),vec3(0.125,0.085,0.04),grit);
        gl_FragColor = vec4(soil,(1.-smoothstep(0.66,0.96,edge))*fade);
      }
    `
  })
  tracker.mesh('barrage-furrow',new ctx.T.PlaneGeometry(2,2),gouge,2)
  const count=Math.max(16,Math.round(148*ctx.lodFactor))
  const geo=ctx.geo.instancedPlane({count,attributes:{aSeed:[ctx.geo.seededArray(count,4,ctx.jumpRng(493)),4]}})
  const debris=makeBlockMaterial(ctx,{
    uniforms:floor,blending:ctx.T.NormalBlending,
    vertex:`
      ${groundAxes}
      attribute vec4 aSeed;
      varying vec2 vUv;
      varying float vLife,vDust;
      void main(){
        vUv = uv;
        vDust = step(0.64,aSeed.w);
        float age = (uLead-aSeed.x)*(2.0+1.6*aSeed.y);
        float t = sat(age);
        vLife = step(0.,age)*(1.-smoothstep(0.38,1.,t));
        vec3 p = mix(uA,uB,aSeed.x) + sideAxis()*(aSeed.z-0.5)*(0.66+t*2.35);
        p.y += t*(1.9+aSeed.y*1.6)*(1.-t)+0.05;
        vec4 mv = viewMatrix*vec4(p,1.);
        float a = t*6.28+aSeed.z*9.;
        vec2 s = mix(vec2(0.016,0.064),vec2(0.3+t*0.38),vDust);
        mv.xy += mat2(cos(a),sin(a),-sin(a),cos(a))*(s*position.xy);
        gl_Position = projectionMatrix*mv;
      }
    `,
    fragment:`
      varying vec2 vUv;
      varying float vLife,vDust;
      void main(){
        float r = length(vUv*2.-1.);
        float opacity = mix(1.-smoothstep(0.65,0.95,r),0.32*exp(-r*r*4.),vDust);
        gl_FragColor=vec4(mix(vec3(0.13,0.21,0.028),vec3(0.28,0.22,0.16),vDust),opacity*vLife);
      }
    `
  })
  tracker.mesh('barrage-sod',geo,debris,3)
  return (a,b,flight)=>{
    uA.value.set(a.x,0.018,a.z)
    uB.value.set(b.x,0.018,b.z)
    floor.uLead.value=flight
  }
}

// A detached bolt retains its launch pose even when the caster starts another gesture.
// A scene actor window can be shorter than its source effect and run under time warp.
function sampleTime(extra,st){
  const scene=extra.schedule
  const spec=extra.actor
  if(scene&&spec){
    const [a,b]=spec.at
    return phase=>scene.displayToSim((a+(b-a)*phase/Math.max(1e-5,spec.speed??1))*scene.duration)
  }
  return phase=>(extra.tScene??st.t)+(phase-st.p)*st.dur
}

// Compare the values actually sent to the GPU. Anchors can move even while
// the playhead is paused, and stopped bolt heads can outlive their tails.
function writePoint(attribute,index,point,weight,dirty){
  if(!dirty){
    const data=attribute.array,offset=index*attribute.itemSize
    dirty=data[offset]!==Math.fround(point.x)||data[offset+1]!==Math.fround(point.y)||
      data[offset+2]!==Math.fround(point.z)||
      (attribute.itemSize===4&&data[offset+3]!==Math.fround(weight))
  }
  if(attribute.itemSize===4)attribute.setXYZW(index,point.x,point.y,point.z,weight)
  else attribute.setXYZ(index,point.x,point.y,point.z)
  return dirty
}

defineBlock({
  ...blockMeta('blk-zoltraak-barrage'),
  build(ctx,params){
    const T=ctx.T,tracker=createTracker(ctx)
    const rotation=planeRotation(T,params.yaw,params.pitch)
    const right=new T.Vector3(1,0,0).applyQuaternion(rotation)
    const up=new T.Vector3(0,1,0).applyQuaternion(rotation)
    const normal=new T.Vector3(0,0,1).applyQuaternion(rotation)
    const uniforms={...paletteUniforms(ctx),uRadius:{value:params.radius},
      uRight:{value:new T.Vector3()},uUp:{value:new T.Vector3()},uNormal:{value:new T.Vector3()}}
    uniforms.uIntensity.value=params.intensity
    const contacts=contactPattern(params)
    const {aTail,aHead}=makeBolts(ctx,tracker,uniforms,contacts.length)
    const hits=params.shieldSplash?makeSparks(ctx,tracker,uniforms,contacts.length):null
    const furrow=params.groundFurrow?makeFurrow(ctx,tracker,uniforms):null
    const inverse=new T.Matrix4(),start=new T.Vector3(),end=new T.Vector3(),point=new T.Vector3()
    const defaultFrom=normal.clone().multiplyScalar(4).add(new T.Vector3(0,1.2,0)).toArray()
    const defaultTo=normal.clone().multiplyScalar(-4).add(new T.Vector3(0,1.2,0)).toArray()
    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params),at=sampleTime(extra,st)
        ctx.group.updateWorldMatrix(true,false)
        inverse.copy(ctx.group.matrixWorld).invert()
        uniforms.uRight.value.copy(right).transformDirection(inverse)
        uniforms.uUp.value.copy(up).transformDirection(inverse)
        uniforms.uNormal.value.copy(normal).transformDirection(inverse)
        uniforms.uTime.value=t
        uniforms.uPhase.value=st.p
        let tailDirty=false,headDirty=false,hitDirty=false
        for(let i=0;i<contacts.length;i++){
          const hit=contacts[i],release=hit.at-params.impactAt
          const flight=(st.p-release)/params.impactAt
          const age=(st.p-hit.at)*st.dur
          const muzzle=resolvePoint(ctx,params.from,at(release))
          // Once a shield intercepts a bolt, its fading head and deflection
          // sparks stay on the advancing plane instead of trailing inside it.
          const targetTime=params.shieldSplash?Math.max(hit.at,st.p):hit.at
          const target=resolvePoint(ctx,params.to,at(targetTime))
          start.fromArray(muzzle??defaultFrom)
          end.fromArray(target??defaultTo)
          if(!muzzle)start.applyMatrix4(ctx.group.matrixWorld)
          if(!target)end.applyMatrix4(ctx.group.matrixWorld)
          end.addScaledVector(right,hit.x).addScaledVector(up,hit.y)
          if(i===0&&furrow)furrow(start,end,flight)
          const tailSpan=params.trailLength/Math.max(0.001,start.distanceTo(end))
          const visibility=smoothstep(0,0.03,flight)*(1-smoothstep(0,0.09,age))
          if(extra.mist&&flight>0){
            if(age<0)extra.mist.trail(start,end,.38+params.radius*2,.88*visibility,clamp(flight-tailSpan,0,1),flight)
            else if(age<.42){
              const shock=smoothstep(0,.42,age)
              const recoil=tailSpan*(1-smoothstep(0,.1,age))+.085*shock
              extra.mist.trail(end,start,.38+params.radius*2+shock,.88*(1-shock),0,Math.min(1,recoil))
            }
          }
          start.applyMatrix4(inverse)
          end.applyMatrix4(inverse)
          if(hits)hitDirty=writePoint(hits,i,end,age,hitDirty)
          point.lerpVectors(start,end,clamp(flight-tailSpan,0,1))
          tailDirty=writePoint(aTail,i,point,0,tailDirty)
          point.lerpVectors(start,end,clamp(flight,0,1))
          headDirty=writePoint(aHead,i,point,visibility,headDirty)
        }
        if(tailDirty)aTail.needsUpdate=true
        if(headDirty)aHead.needsUpdate=true
        if(hitDirty)hits.needsUpdate=true
      },
      dispose:()=>tracker.dispose()
    }
  }
})
