import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,
  createTracker,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-crescent-wave'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const steps=Math.max(12,Math.round(36*ctx.lodFactor))
    const pos=[],uv=[],edge=[]
    for(let i=0;i<=steps;i++){
      const u=i/steps
      const a=(u-0.5)*Math.PI*0.95
      const horn=Math.sin(u*Math.PI)
      const rOuter=params.radius
      const rInner=Math.max(0.05,params.radius-params.thickness*1.45*Math.pow(horn,0.6))
      const xO=Math.sin(a)*rOuter,yO=Math.cos(a)*rOuter*0.65
      const zO=Math.cos(a)*rOuter*0.45
      const xI=Math.sin(a)*rInner,yI=Math.cos(a)*rInner*0.65
      const zI=Math.cos(a)*rInner*0.45-params.thickness*0.65*horn
      pos.push(xI,yI,zI,xO,yO,zO)
      uv.push(u,0,u,1)
      edge.push(0,1)
    }
    const geo=ctx.geo.buildGeometry({position:[pos,3],uv:[uv,2],aEdge:[edge,1]},ctx.geo.stripIndices(steps))
    const uniforms={...paletteUniforms(ctx)}
    uniforms.uIntensity.value=params.intensity
    const mat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase;
        attribute float aEdge;
        varying vec2 vUv;
        varying float vEdge;
        void main(){
          vUv = uv;
          vEdge = aEdge;
          vec3 p = position;
          p *= 0.85 + 0.35 * smoothstep(0.0, 0.35, uPhase);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        varying float vEdge;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float horn = sin(vUv.x * 3.14159265);
          float n = fbm(vec2(vUv.x * 7.0, vEdge * 4.0 - uTime * 4.5 + uSeed));
          float front = pow(sat(vEdge), 3.6) * horn;
          float wake = smoothstep(0.1, 0.85, n * 0.55 + vEdge * 0.65) * horn;
          vec3 col = rampPalette(vEdge * 0.75 + n * 0.2, uShadow, uMid, uHigh);
          col = mix(col, uHigh * 1.6, front * 0.75);
          float alpha = sat((wake * 0.85 + front) * uEnv);
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `
    })
    const holder=new ctx.T.Group()
    tracker.add(holder)
    tracker.mesh('crescent-blade',geo,mat,4,holder)

    const emberCount=Math.max(6,Math.round(28*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(emberCount,4,ctx.jumpRng(41))
    const emberGeo=ctx.geo.instancedPlane({count:emberCount,attributes:{aSeed:[seeds,4]}})
    const emberMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float ang = (aSeed.x - 0.5) * 2.6;
          float r = ${params.radius.toFixed(2)} * (0.7 + 0.3 * aSeed.y);
          float lag = fract(aSeed.z + uPhase * 2.2);
          vec3 p = vec3(sin(ang) * r, cos(ang) * r * 0.36, cos(ang) * r * 0.7 - lag * 1.35);
          vFade = (1.0 - lag) * sin(aSeed.x * 3.14159);
          float sz = 0.05 + 0.07 * aSeed.w;
          gl_Position = projectionMatrix * streakMV(p, vec3(0.0, 0.0, 1.0), position.xy, sz * 0.7, sz * 2.6);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying float vFade;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.5);
          vec3 col = rampPalette(vFade, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('crescent-wake',emberGeo,emberMat,5,holder)
    const source=new ctx.T.Vector3(),target=new ctx.T.Vector3()
    const forward=new ctx.T.Vector3(0,0,1)
    const impactAt=blockMeta('blk-crescent-wave').events.find(e=>e.type==='impact').at
    return {
      update(t,extra:{actor?:{at:number[]},schedule?:{duration:number,displayToSim:(time:number)=>number}}={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        if(params.from&&params.to){
          const {actor,schedule}=extra
          const at=u=>actor&&schedule?schedule.displayToSim((actor.at[0]+u*(actor.at[1]-actor.at[0]))*schedule.duration):u*st.dur
          const a=resolvePoint(ctx,params.from,at(0)),b=resolvePoint(ctx,params.to,at(Math.max(impactAt,st.p)))
          if(a&&b){
            ctx.group.worldToLocal(source.fromArray(a))
            ctx.group.worldToLocal(target.fromArray(b))
            holder.position.lerpVectors(source,target,Math.min(1,st.p/impactAt))
            holder.quaternion.setFromUnitVectors(forward,target.sub(source).normalize())
            holder.rotateZ(params.tilt*DEG)
            uniforms.uEnv.value*=1-smoothstep(impactAt,1,st.p)
            return
          }
        }
        const travelP=clamp(st.p*params.speed,0,1.2)
        const dist=-params.travel*0.4+params.travel*travelP
        holder.position.set(dist*0.75,1.25,dist*0.45)
        holder.rotation.set(0,Math.PI*0.32,params.tilt*DEG)
      },
      dispose:()=>tracker.dispose()
    }
  }
})
