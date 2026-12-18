import {defineBlock} from '../core/blocks.js'
import {flightAura} from './flightAura.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,createDynamicRibbon,createRibbonSpace,
  createTracker,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState,writeRibbonPoints
} from './shared.js'

function fallbackArcPoint(p,radius,width,tiltRad,outA,outB){
  const ang=(p-0.5)*Math.PI*1.35
  const cosT=Math.cos(tiltRad),sinT=Math.sin(tiltRad)
  const rInner=Math.max(0.2,radius-width*1.35),rOuter=radius
  const cx=Math.sin(ang),cz=Math.cos(ang)-0.25
  const cy=Math.sin(ang*0.85)*sinT*0.95
  const yTilt=cz*sinT*0.48
  outA[0]=cx*rInner;outA[1]=1.25+cy-yTilt*0.35;outA[2]=cz*rInner*cosT
  outB[0]=cx*rOuter;outB[1]=1.25+cy+yTilt*0.35;outB[2]=cz*rOuter*cosT
}

// 1. blk-ribbon-slash
defineBlock({
  ...blockMeta('blk-ribbon-slash'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const steps=Math.max(10,Math.round(48*ctx.lodFactor))
    const ribbon=createDynamicRibbon(ctx,steps)
    const space=createRibbonSpace(ctx)
    const uniforms={
      ...paletteUniforms(ctx),
      uWidth:{value:params.width},
      uArc:{value:params.arcAngle*DEG}
    }
    uniforms.uIntensity.value=params.intensity
    const mat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        attribute float aEdge;
        varying vec2 vUv;
        varying float vEdge;
        void main(){
          vUv = uv;
          vEdge = aEdge;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        varying float vEdge;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float u = vUv.x;
          float v = vEdge;
          float headFade = smoothstep(0.0, 0.72, u);
          float tipFade = 1.0 - smoothstep(0.92, 1.0, u);
          float n = fbm(vec2(u * 6.0 - uTime * 3.2, v * 4.5 + uSeed));
          float bladeCore = smoothstep(0.28, 0.96, v);
          float razor = pow(sat(v), 5.0) * smoothstep(0.35, 0.98, u);
          float wisp = smoothstep(0.18, 0.85, n + v * 0.55 - (1.0 - u) * 0.45);
          float alpha = sat((bladeCore * 0.75 + wisp * 0.65) * headFade * tipFade) * uEnv;
          vec3 col = rampPalette(u * 0.45 + v * 0.55 + n * 0.15, uShadow, uMid, uHigh);
          col = mix(col, uHigh * 1.45 + vec3(0.25), razor * 0.85);
          gl_FragColor = vec4(col * uIntensity, sat(alpha));
        }
      `
    })
    tracker.mesh('ribbon-slash',ribbon.geometry,mat,4)

    const sparkCount=Math.max(0,Math.round(params.sparkCount*ctx.lodFactor))
    let sparkPosAttr=null
    if(sparkCount>0){
      const rng=ctx.jumpRng(11)
      const seeds=ctx.geo.seededArray(sparkCount,4,rng)
      sparkPosAttr=ctx.geo.dynamicAttribute(sparkCount,4)
      const sparkGeo=ctx.geo.instancedPlane({count:sparkCount,attributes:{aSeed:[seeds,4],aPos:sparkPosAttr}})
      const sparkMat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uTime, uPhase;
          attribute vec4 aSeed, aPos;
          varying vec2 vUv;
          varying float vHeat;
          ${BILLBOARD_VERT_PREFIX}
          void main(){
            vUv = uv;
            vHeat = aPos.w;
            float sz = (0.04 + 0.08 * aSeed.z) * vHeat;
            vec3 vel = vec3(aSeed.x - 0.5, 0.4 + aSeed.y * 0.6, aSeed.w - 0.5);
            gl_Position = projectionMatrix * streakMV(aPos.xyz, vel, position.xy, sz * 0.6, sz * 3.2);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uEnv, uIntensity, uLook;
          varying vec2 vUv;
          varying float vHeat;
          ${PALETTE_COLOR_FRAG}
          void main(){
            vec2 d = (vUv - 0.5) * 2.0;
            float m = exp(-dot(d, d) * 3.8);
            vec3 col = rampPalette(vHeat, uShadow, uMid, uHigh);
            gl_FragColor = vec4(col * uIntensity * 1.4, sat(m * vHeat * uEnv));
          }
        `
      })
      tracker.mesh('ribbon-sparks',sparkGeo,sparkMat,5)
    }

    const fromPts=Array.from({length:steps+1},()=>[0,0,0])
    const toPts=Array.from({length:steps+1},()=>[0,0,0])
    const tiltRad=params.tilt*DEG
    const rngSp=ctx.jumpRng(23)
    const sparkSeeds=Array.from({length:sparkCount},()=>[rngSp(),rngSp(),rngSp()])

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const tRef=extra.tScene??st.t
        const span=Math.max(0.02,params.trailSpan)
        const dur=st.dur
        const arcSpan=params.arcAngle/180
        if(params.from&&params.to)space.refresh()
        for(let i=0;i<=steps;i++){
          const frac=i/steps
          const ts=Math.max(0,tRef-(1-frac)*span)
          const fPt=resolvePoint(ctx,params.from,ts,null)
          const tPt=resolvePoint(ctx,params.to,ts,null)
          if(fPt&&tPt){
            space.write(fromPts[i],fPt)
            space.write(toPts[i],tPt)
          }else{
            const pSample=clamp(st.p-((1-frac)*span)/dur,0,1)
            const sweepU=smoothstep(0.08,0.88,pSample)*arcSpan+(0.5-arcSpan*0.5)
            fallbackArcPoint(sweepU,params.radius,params.width,tiltRad,fromPts[i],toPts[i])
          }
        }
        writeRibbonPoints(ribbon,fromPts,toPts)
        if(sparkPosAttr){
          const arr=sparkPosAttr.array
          for(let i=0;i<sparkCount;i++){
            const s=sparkSeeds[i]
            const idx=Math.min(steps,Math.floor(s[0]*steps))
            const b=toPts[idx],a=fromPts[idx]
            const mixR=0.55+0.45*s[1]
            const drift=(1-idx/steps)*0.45
            arr[i*4]=a[0]+(b[0]-a[0])*mixR+(s[2]-0.5)*drift
            arr[i*4+1]=a[1]+(b[1]-a[1])*mixR+drift*(0.2+s[1]*0.5)
            arr[i*4+2]=a[2]+(b[2]-a[2])*mixR+(s[0]-0.5)*drift
            arr[i*4+3]=smoothstep(0.04,0.3,idx/steps)*smoothstep(0.05,0.25,st.p)*(1-smoothstep(0.85,1,st.p))
          }
          sparkPosAttr.needsUpdate=true
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 2. blk-crescent-wave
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
      update(t,extra={}){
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

// 3. blk-motion-trail
defineBlock({
  ...blockMeta('blk-motion-trail'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    if(params.aura)return flightAura(ctx,params,tracker)
    const steps=Math.max(12,Math.round(Math.min(44,Math.ceil(params.trailSpan*60))*ctx.lodFactor))
    const count=Math.max(1,Math.min(5,Math.round(params.ribbonCount*(ctx.lod>=3?0.5:1))))
    const uniforms={...paletteUniforms(ctx)}
    uniforms.uIntensity.value=params.intensity

    const mat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        attribute float aEdge;
        varying vec2 vUv;
        varying float vEdge;
        void main(){
          vUv = uv;
          vEdge = aEdge;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        varying float vEdge;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float u = vUv.x;
          float center = 1.0 - abs(vEdge * 2.0 - 1.0);
          float streak = fbm(vec2(u * 5.0 - uTime * 3.8, vEdge * 2.5 + uSeed));
          float alpha = sat(pow(u, 1.35) * (1.0 - smoothstep(0.92, 1.0, u)) * pow(center, 0.7) * (0.55 + 0.65 * streak)) * uEnv;
          vec3 col = rampPalette(u * 0.65 + center * 0.35, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `
    })

    const space=createRibbonSpace(ctx)
    const ribbons=[]
    for(let r=0;r<count;r++){
      const rib=createDynamicRibbon(ctx,steps)
      tracker.mesh('motion-ribbon-'+r,rib.geometry,mat,3+r)
      const fromPts=Array.from({length:steps+1},()=>[0,0,0])
      const toPts=Array.from({length:steps+1},()=>[0,0,0])
      ribbons.push({rib,fromPts,toPts,phase:r*2.094,sign:r%2===0?1:-1})
    }

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const tRef=extra.tScene??st.t
        const span=Math.max(0.04,params.trailSpan)
        if(params.from)space.refresh()
        // All ribbons share one pose sample at each history time.
        for(let i=0;i<=steps;i++){
          const frac=i/steps
          const ts=Math.max(0,tRef-(1-frac)*span)
          const fPt=resolvePoint(ctx,params.from,ts,null)
          const tPt=resolvePoint(ctx,params.to,ts,null)
          for(let r=0;r<ribbons.length;r++){
            const {fromPts,toPts,phase,sign}=ribbons[r]
            const ringR=r===0?0:params.spread*(0.5+0.4*(r/count))
            if(fPt&&tPt){
              const ox=Math.cos(ts*5.0+phase)*ringR
              const oy=Math.sin(ts*4.0+phase)*ringR*0.6
              space.write(fromPts[i],fPt,ox,oy)
              space.write(toPts[i],tPt,ox,oy)
            }else if(fPt){
              const w=params.width*(0.5+0.5*frac)
              const oy=Math.sin(ts*4.2+phase)*ringR
              space.write(fromPts[i],fPt,-w*.5,oy)
              space.write(toPts[i],fPt,w*.5,oy)
            }else{
              const ang=ts*3.6+phase*0.25
              const cx=Math.sin(ang)*1.7,cy=1.25+Math.sin(ang*2.0)*0.42+sign*ringR*0.5,cz=Math.cos(ang)*1.25
              const w=params.width*(0.35+0.65*frac)
              fromPts[i][0]=cx;fromPts[i][1]=cy-w*0.5;fromPts[i][2]=cz
              toPts[i][0]=cx;toPts[i][1]=cy+w*0.5;toPts[i][2]=cz
            }
          }
        }
        for(const {rib,fromPts,toPts} of ribbons)writeRibbonPoints(rib,fromPts,toPts)
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 4. blk-impact-flash
defineBlock({
  ...blockMeta('blk-impact-flash'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const uniforms={
      ...paletteUniforms(ctx),
      uRays:{value:params.rays},
      uFlash:{value:params.flashPower},
      uSize:{value:params.size}
    }
    uniforms.uIntensity.value=params.flashPower

    const flareGeo=new ctx.T.PlaneGeometry(2,2)
    const flareMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uSize;
        varying vec2 vUv;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float pop = smoothstep(0.0, 0.08, uPhase) * (1.0 - smoothstep(0.18, 0.85, uPhase));
          float s = uSize * (0.65 + 1.45 * pop);
          gl_Position = projectionMatrix * billboardMV(vec3(0.0, 1.2, 0.0), position.xy * s);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uPhase, uRays, uFlash, uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float a = atan(p.y, p.x);
          float cross = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 2.6) + exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.6);
          float star = pow(abs(cos(a * uRays * 0.5)), 12.0) * exp(-r * 3.8);
          float core = exp(-r * r * 14.0);
          float ring = exp(-pow((r - (0.25 + 0.55 * uPhase)) * 10.0, 2.0)) * 0.7;
          float fade = smoothstep(0.0, 0.06, uPhase) * (1.0 - smoothstep(0.22, 0.92, uPhase));
          float val = (core * 1.3 + cross * 0.95 + star * 0.9 + ring) * fade;
          vec3 col = rampPalette(sat(core + star * 0.5), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uFlash, sat(val));
        }
      `
    })
    tracker.mesh('impact-flare',flareGeo,flareMat,6)

    const shellSegs=Math.max(10,Math.round(24*ctx.lodFactor))
    const shellGeo=new ctx.T.SphereGeometry(1,shellSegs,Math.max(8,Math.round(shellSegs*0.7)))
    const shellMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uSize;
        varying vec3 vNorm, vView;
        void main(){
          vNorm = normalize(normalMatrix * normal);
          float rad = uSize * (0.25 + 1.45 * (1.0 - pow(1.0 - sat(uPhase), 3.0)));
          vec3 wp = position * rad + vec3(0.0, 1.2, 0.0);
          vec4 mv = modelViewMatrix * vec4(wp, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uPhase, uFlash, uLook;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 2.6);
          float fade = (1.0 - smoothstep(0.08, 0.7, uPhase)) * smoothstep(0.0, 0.04, uPhase);
          vec3 col = rampPalette(fres, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uFlash, sat(fres * fade * 0.85));
        }
      `
    })
    tracker.mesh('impact-shell',shellGeo,shellMat,5)

    const spCount=Math.max(4,Math.round(params.sparkCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(spCount,4,ctx.jumpRng(55))
    const spGeo=ctx.geo.instancedPlane({count:spCount,attributes:{aSeed:[seeds,4]}})
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uSize;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vHeat;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float theta = aSeed.x * 6.2831853;
          float phi = acos(2.0 * aSeed.y - 1.0);
          vec3 dir = vec3(sin(phi) * cos(theta), cos(phi), sin(phi) * sin(theta));
          float speed = (1.6 + 2.6 * aSeed.z) * uSize;
          float t = sat(uPhase);
          vec3 p = vec3(0.0, 1.2, 0.0) + dir * speed * (1.0 - pow(1.0 - t, 2.2));
          vHeat = (1.0 - smoothstep(0.25, 0.95, t)) * smoothstep(0.0, 0.05, t);
          float sz = (0.04 + 0.05 * aSeed.w) * uSize;
          gl_Position = projectionMatrix * streakMV(p, dir, position.xy, sz * 0.6, sz * 4.5);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uFlash, uLook;
        varying vec2 vUv;
        varying float vHeat;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.8);
          vec3 col = rampPalette(vHeat, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uFlash, sat(m * vHeat));
        }
      `
    })
    tracker.mesh('impact-sparks',spGeo,spMat,7)

    const lightHex='#'+new ctx.T.Color(ctx.palette[2]).getHexString()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const pulse=smoothstep(0,0.06,st.p)*(1-smoothstep(0.12,0.75,st.p))
        if(params.lightIntensity>0&&pulse>0.005){
          ctx.emitLight({
            color:lightHex,
            position:[0,1.2,0],
            intensity:params.lightIntensity*pulse,
            distance:8*params.size
          })
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
