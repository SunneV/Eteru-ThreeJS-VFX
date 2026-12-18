import {defineBlock} from '../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,
  createTracker,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from './shared.js'

const TAU=Math.PI*2

function evalHomingPoint(sIdx,total,u,span,loopAmp,seed4,out){
  const baseA=(sIdx/total)*TAU+seed4[0]*0.7
  const turns=1.1+seed4[1]*0.75
  const env=Math.sin(u*Math.PI)
  const radScale=0.45+0.55*seed4[2]
  const ang=baseA+u*turns*TAU
  out[0]=Math.cos(ang)*loopAmp*env*radScale
  out[1]=1.35+Math.sin(ang*1.15+seed4[3]*Math.PI)*loopAmp*0.68*env+env*0.55
  out[2]=(u-0.45)*span
  return out
}

// 35. blk-homing-ribbons
defineBlock({
  ...blockMeta('blk-homing-ribbons'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const strands=Math.max(2,Math.min(14,Math.round((params.strandCount??6)*ctx.lodFactor)))
    const steps=Math.max(18,Math.round(56*ctx.lodFactor))
    const span=params.span??8.5
    const loopAmp=params.loopAmp??2.2
    const halfW=(params.width??0.14)*0.5
    const rng=ctx.jumpRng(351)

    const strandSeeds=Array.from({length:strands},()=>[rng(),rng(),rng(),rng()])
    const pos=[],uv=[],edge=[],strandAttr=[],indices=[]
    let vOff=0
    const p0=[0,0,0],p1=[0,0,0],tan=[0,0,1],up=[0,1,0],side=[1,0,0],ortho=[0,1,0]

    for(let s=0;s<strands;s++){
      const ss=strandSeeds[s]
      const strandFrac=s/Math.max(1,strands-1)
      // Build 2 crossed ribbon planes along the same curve for volumetric visibility
      for(let plane=0;plane<2;plane++){
        for(let i=0;i<=steps;i++){
          const u=i/steps
          evalHomingPoint(s,strands,u,span,loopAmp,ss,p0)
          evalHomingPoint(s,strands,Math.min(1,u+0.015),span,loopAmp,ss,p1)
          tan[0]=p1[0]-p0[0];tan[1]=p1[1]-p0[1];tan[2]=p1[2]-p0[2]
          const tLen=Math.hypot(tan[0],tan[1],tan[2])||1
          tan[0]/=tLen;tan[1]/=tLen;tan[2]/=tLen
          // side = normalize(cross(tan, up))
          let sx=tan[1]*up[2]-tan[2]*up[1]
          let sy=tan[2]*up[0]-tan[0]*up[2]
          let sz=tan[0]*up[1]-tan[1]*up[0]
          const sLen=Math.hypot(sx,sy,sz)
          if(sLen>1e-4){sx/=sLen;sy/=sLen;sz/=sLen}
          else{sx=1;sy=0;sz=0}
          // ortho = cross(side, tan)
          ortho[0]=sy*tan[2]-sz*tan[1]
          ortho[1]=sz*tan[0]-sx*tan[2]
          ortho[2]=sx*tan[1]-sy*tan[0]

          const nx=plane===0?sx:ortho[0]
          const ny=plane===0?sy:ortho[1]
          const nz=plane===0?sz:ortho[2]
          const w=halfW*(0.45+0.85*Math.sin(u*Math.PI))*(1-0.25*u)

          pos.push(p0[0]-nx*w,p0[1]-ny*w,p0[2]-nz*w,p0[0]+nx*w,p0[1]+ny*w,p0[2]+nz*w)
          uv.push(u,0,u,1)
          edge.push(0,1)
          strandAttr.push(strandFrac,strandFrac)
        }
        indices.push(...ctx.geo.stripIndices(steps,vOff))
        vOff+=(steps+1)*2
      }
    }

    const uniforms={
      ...paletteUniforms(ctx),
      uHeadU:{value:0},
      uYaw:{value:(params.yaw??0)*DEG}
    }
    uniforms.uIntensity.value=params.intensity??2.0

    const holder=new T.Group()
    holder.rotation.y=(params.yaw??0)*DEG
    tracker.add(holder)

    const ribGeo=ctx.geo.buildGeometry({
      position:[pos,3],
      uv:[uv,2],
      aEdge:[edge,1],
      aStrand:[strandAttr,1]
    },indices)
    const ribMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        attribute float aEdge, aStrand;
        varying vec2 vUv;
        varying float vEdge, vStrand;
        void main(){
          vUv = uv;
          vEdge = aEdge;
          vStrand = aStrand;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uHeadU;
        varying vec2 vUv;
        varying float vEdge, vStrand;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float u = vUv.x;
          float head = clamp(uHeadU - vStrand * 0.08, 0.0, 1.06);
          if(u > head) discard;
          float trail = smoothstep(max(-0.1, head - 0.52), head, u);
          float headHot = exp(-pow((u - head) * 18.0, 2.0));
          float across = 1.0 - abs(vEdge - 0.5) * 2.0;
          float spine = pow(sat(across), 1.8);
          float core = exp(-pow((vEdge - 0.5) * 4.5, 2.0));
          float shimmer = 0.78 + 0.22 * sin(u * 30.0 - uTime * 16.0 + vStrand * 9.0);
          vec3 wakeCol = rampPalette(sat(trail * 0.65 + core * 0.35), uShadow, uMid, uHigh);
          vec3 col = mix(wakeCol, vec3(1.0, 0.98, 0.88) * 1.65, sat(headHot * 0.88 + core * 0.4));
          float alpha = sat((trail * spine * 0.85 + headHot * core * 1.1) * shimmer * uEnv);
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `
    })
    tracker.mesh('homing-ribbons',ribGeo,ribMat,5,holder)

    // Moving luminous ribbon heads
    const headPosAttr=ctx.geo.dynamicAttribute(strands,4)
    const headSeeds=ctx.geo.seededArray(strands,4,ctx.jumpRng(353))
    const headGeo=ctx.geo.instancedPlane({count:strands,attributes:{aHead:headPosAttr,aSeed:[headSeeds,4]}})
    const headMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase;
        attribute vec4 aHead, aSeed;
        varying vec2 vUv;
        varying float vAct;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          vAct = aHead.w;
          float sz = (0.34 + 0.14 * aSeed.x) * vAct;
          gl_Position = projectionMatrix * billboardMV(aHead.xyz, position.xy * sz);
        }
      `,
      fragment:`
        uniform vec3 uMid, uHigh;
        uniform float uTime, uEnv, uIntensity;
        varying vec2 vUv;
        varying float vAct;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float r = length(d);
          float a = atan(d.y, d.x) + uTime * 4.0;
          float rays = pow(abs(cos(a * 2.0)), 10.0) * exp(-r * 3.0);
          float core = exp(-r * r * 7.5);
          vec3 col = mix(uHigh, vec3(1.0, 0.99, 0.92) * 1.8, sat(core * 0.85 + rays * 0.4));
          gl_FragColor = vec4(col * uIntensity, sat((core + rays * 0.7) * vAct * uEnv));
        }
      `
    })
    tracker.mesh('homing-heads',headGeo,headMat,6,holder)

    // Cascading bouncing golden + icy-blue sparks along the ribbon arcs
    const sparkCount=Math.max(8,Math.round((params.sparkCount??96)*ctx.lodFactor))
    const spRng=ctx.jumpRng(359)
    const spSeeds=new Float32Array(sparkCount*4)
    const spBase=new Float32Array(sparkCount*3)
    const spVel=new Float32Array(sparkCount*3)
    const tmpP=[0,0,0]
    for(let i=0;i<sparkCount;i++){
      const sIdx=i%strands
      const uBirth=0.08+0.84*spRng()
      evalHomingPoint(sIdx,strands,uBirth,span,loopAmp,strandSeeds[sIdx],tmpP)
      spBase[i*3]=tmpP[0];spBase[i*3+1]=tmpP[1];spBase[i*3+2]=tmpP[2]
      spVel[i*3]=(spRng()-0.5)*2.4
      spVel[i*3+1]=0.8+spRng()*2.2
      spVel[i*3+2]=(spRng()-0.5)*2.4
      spSeeds[i*4]=uBirth
      spSeeds[i*4+1]=sIdx/Math.max(1,strands-1)
      spSeeds[i*4+2]=0.4+0.6*spRng()
      spSeeds[i*4+3]=spRng()
    }
    const spGeo=ctx.geo.instancedPlane({
      count:sparkCount,
      attributes:{aSeed:[spSeeds,4],aBase:[spBase,3],aVel:[spVel,3]}
    })
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uHeadU;
        attribute vec4 aSeed;
        attribute vec3 aBase, aVel;
        varying vec2 vUv;
        varying float vHeat, vTint;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          vTint = aSeed.w;
          float birth = aSeed.x + aSeed.y * 0.08;
          float age = max(0.0, uHeadU - birth) * 2.2;
          float alive = step(birth, uHeadU);
          vec3 p = aBase + aVel * age + vec3(0.0, -4.4 * age * age, 0.0);
          vec3 vel = aVel + vec3(0.0, -8.8 * age, 0.0);
          if(p.y < 0.04){
            p.y = 0.04 + abs(0.04 - p.y) * 0.42;
            vel.y = abs(vel.y) * 0.48;
          }
          vHeat = alive * smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.55, 1.35, age));
          float sz = (0.06 + 0.06 * aSeed.z) * alive;
          gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.55, sz * 3.8);
        }
      `,
      fragment:`
        uniform vec3 uMid, uHigh;
        uniform float uEnv, uIntensity;
        varying vec2 vUv;
        varying float vHeat, vTint;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.8);
          vec3 goldCol = mix(uMid, vec3(1.0, 0.96, 0.72) * 1.4, vHeat);
          vec3 iceCol = vec3(0.52, 0.88, 1.0) * 1.35;
          vec3 col = mix(goldCol, iceCol, step(0.62, vTint));
          gl_FragColor = vec4(col * uIntensity, sat(m * vHeat * uEnv));
        }
      `
    })
    tracker.mesh('homing-sparks',spGeo,spMat,6,holder)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const headPt=[0,0,0]
    const vLight=new T.Vector3()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const headU=smoothstep(0.0,0.88,st.p)
        uniforms.uHeadU.value=headU

        const arr=headPosAttr.array
        let avgX=0,avgY=0,avgZ=0
        for(let s=0;s<strands;s++){
          const uLocal=clamp(headU-(s/Math.max(1,strands-1))*0.08,0,1)
          evalHomingPoint(s,strands,uLocal,span,loopAmp,strandSeeds[s],headPt)
          const act=smoothstep(0.02,0.12,st.p)*(1-smoothstep(0.84,1.0,st.p))
          arr[s*4]=headPt[0];arr[s*4+1]=headPt[1];arr[s*4+2]=headPt[2];arr[s*4+3]=act
          avgX+=headPt[0];avgY+=headPt[1];avgZ+=headPt[2]
        }
        headPosAttr.needsUpdate=true

        if(st.env>0.02){
          vLight.set(avgX/strands,avgY/strands,avgZ/strands).applyAxisAngle(new T.Vector3(0,1,0),(params.yaw??0)*DEG)
          if(ctx.group?.parent){
            ctx.group.updateWorldMatrix(true,false)
            ctx.group.localToWorld(vLight)
          }
          ctx.emitLight({color:lightHex,position:[vLight.x,vLight.y,vLight.z],intensity:6.0*st.env,distance:12})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 36. blk-inferno-plume
defineBlock({
  ...blockMeta('blk-inferno-plume'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const reach=params.plumeReach??6.5
    const rad=params.radius??2.2
    const sheets=Math.max(3,Math.min(12,Math.round((params.flameSheets??7)*ctx.lodFactor)))
    const segX=Math.max(12,Math.round(28*ctx.lodFactor))
    const segZ=Math.max(8,Math.round(16*ctx.lodFactor))

    const uniforms={
      ...paletteUniforms(ctx),
      uReach:{value:reach},
      uRadius:{value:rad}
    }
    uniforms.uIntensity.value=params.intensity??2.1

    const holder=new T.Group()
    const yaw=(params.yaw??0)*DEG,pitch=(params.pitch??-28)*DEG
    const dir=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize()
    holder.position.set(0,1.6,0).addScaledVector(dir,-reach*0.25)
    holder.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir)
    tracker.add(holder)

    // White-gold furnace core
    const coreGeo=new T.CylinderGeometry(0.14,0.62,1,segX,segZ,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uReach, uRadius;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float z = position.z;
          float surge = smoothstep(0.0, 0.24, uPhase) * (1.0 - smoothstep(0.84, 1.0, uPhase));
          float rScale = uRadius * 0.42 * (0.6 + 0.65 * z) * (1.0 + 0.14 * sin(z * 16.0 - uTime * 15.0)) * surge;
          vec3 p = vec3(position.x * rScale, position.y * rScale, z * uReach * smoothstep(0.0, 0.22, uPhase));
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uSeed;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          float ndv = abs(dot(normalize(vNorm), normalize(vView)));
          float z = vUv.y;
          float n = fbm(vec2(vUv.x * 5.0, z * 7.0 - uTime * 9.5) + uSeed);
          float core = pow(sat(ndv), 0.7) * (1.0 - z * 0.45);
          float fade = smoothstep(0.0, 0.12, z) * (1.0 - smoothstep(0.75, 1.0, z));
          vec3 furnace = mix(uMid, vec3(1.0, 0.82, 0.42), sat(core * 0.68 + n * 0.18));
          gl_FragColor = vec4(furnace * uIntensity, sat((core * 0.62 + n * 0.22) * fade * uEnv));
        }
      `
    })
    tracker.mesh('inferno-furnace-core',coreGeo,coreMat,5,holder)

    // Twisted sinusoidal animated combustion ribbon shells
    const shellGeo=new T.CylinderGeometry(1.0,0.22,1,segX,segZ,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    for(let i=0;i<sheets;i++){
      const layerFrac=i/Math.max(1,sheets-1)
      const radMult=0.48+layerFrac*0.62
      const twistDir=i%2===0?1:-1
      const sMat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uTime, uPhase, uReach, uRadius, uSeed;
          varying vec2 vUv;
          varying vec3 vNorm, vView;
          void main(){
            vUv = uv;
            float z = position.z;
            float grow = smoothstep(0.0, 0.26, uPhase);
            float twist = z * ${(3.8*twistDir).toFixed(2)} - uTime * ${(5.4*twistDir).toFixed(2)} + ${(i*1.1).toFixed(2)};
            float c = cos(twist), s = sin(twist);
            float ripple = 1.0 + 0.22 * sin(uv.x * 18.8495 + z * 8.0 - uTime * 11.0);
            float r = uRadius * ${radMult.toFixed(3)} * ripple * grow;
            vec2 xy = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * r;
            vec3 p = vec3(xy.x, xy.y, z * uReach * grow);
            vNorm = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uTime, uEnv, uIntensity, uLook, uSeed;
          varying vec2 vUv;
          varying vec3 vNorm, vView;
          ${PALETTE_COLOR_FRAG}
          void main(){
            float z = vUv.y;
            float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
            float n = fbm(vec2(vUv.x * 6.0 + uTime * 1.6, z * 6.5 - uTime * 8.5) + uSeed + ${(i*2.3).toFixed(1)});
            float tongue = smoothstep(0.26, 0.88, n + (1.0 - z) * 0.32 + fres * 0.25);
            float fade = smoothstep(0.0, 0.14, z) * (1.0 - smoothstep(0.68, 1.0, z));
            float heat = sat((1.0 - z * 0.76) * 0.62 + n * 0.34);
            vec3 col = rampPalette(heat, uShadow, uMid, uHigh);
            gl_FragColor = vec4(col * uIntensity, sat(tongue * fade * 0.42 * uEnv));
          }
        `
      })
      tracker.mesh('inferno-shell-'+i,shellGeo,sMat,4+i,holder)
    }

    // Billowing dark soot smoke puffs illuminated by internal ember rim light
    const puffCount=Math.max(6,Math.round((params.smokePuffs??28)*ctx.lodFactor))
    const pSeeds=ctx.geo.seededArray(puffCount,4,ctx.jumpRng(367))
    const puffGeo=ctx.geo.instancedPlane({count:puffCount,attributes:{aSeed:[pSeeds,4]}})
    const puffMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        uniform float uTime, uPhase, uReach, uRadius;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vLife;
        varying vec4 vSeed;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          vSeed = aSeed;
          float stagger = aSeed.x * 0.32;
          float life = sat((uPhase - stagger) / max(0.2, 1.0 - stagger));
          vLife = life;
          float z = (0.2 + 0.85 * aSeed.y) * uReach * smoothstep(0.0, 0.85, life);
          float ang = aSeed.z * 6.2831853 + life * 1.4;
          float r = uRadius * (0.45 + 0.65 * aSeed.w) * (0.35 + 0.85 * life);
          vec3 p = vec3(cos(ang) * r, sin(ang) * r, z);
          float sz = uRadius * (0.28 + 0.32 * aSeed.w) * (0.5 + 0.9 * life);
          gl_Position = projectionMatrix * billboardMV(p, position.xy * sz);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uSeed;
        varying vec2 vUv;
        varying float vLife;
        varying vec4 vSeed;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float r = length(d);
          if(r > 1.0) discard;
          float n = fbm(vUv * 4.5 + vSeed.xy * 9.0 + uSeed);
          float puff = smoothstep(0.95, 0.2, r + (n - 0.5) * 0.38);
          float rim = pow(sat(r), 1.7) * (1.0 - vLife * 0.5);
          vec3 soot = vec3(0.05, 0.035, 0.045);
          vec3 col = mix(soot, uMid * 0.95, rim * 0.72) + uHigh * pow(sat(1.0 - r), 2.5) * 0.28 * (1.0 - vLife);
          float alpha = puff * 0.76 * smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.68, 1.0, vLife)) * uEnv;
          gl_FragColor = vec4(col, sat(alpha));
        }
      `
    })
    tracker.mesh('inferno-smoke-puffs',puffGeo,puffMat,8,holder)

    const lightHex='#'+new T.Color(ctx.palette[1]).getHexString()
    const vLight=new T.Vector3()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        if(st.env>0.02){
          vLight.copy(holder.position).addScaledVector(dir,reach*0.48)
          if(ctx.group?.parent){
            ctx.group.updateWorldMatrix(true,false)
            ctx.group.localToWorld(vLight)
          }
          ctx.emitLight({color:lightHex,position:[vLight.x,Math.max(0.5,vLight.y),vLight.z],intensity:6.8*st.env,distance:13})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 37. blk-water-serpent
defineBlock({
  ...blockMeta('blk-water-serpent'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const rad=params.radius??2.4
    const coilH=params.coilHeight??3.2
    const turns=params.turns??2.2
    const steps=Math.max(24,Math.round(88*ctx.lodFactor))

    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:rad},
      uCoilH:{value:coilH}
    }
    uniforms.uIntensity.value=params.intensity??1.75

    const holder=new T.Group()
    holder.rotation.y=(params.yaw??0)*DEG
    tracker.add(holder)

    // Base caustic wave ring on floor
    const ringGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)
    const ringMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uRadius * (0.45 + 0.85 * smoothstep(0.0, 0.38, uPhase));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, 0.04, position.z * r, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if(r > 1.0) discard;
          float a = atan(p.y, p.x);
          float c1 = fbm(p * 4.0 + vec2(uTime * 1.4, -uTime * 1.1) + uSeed);
          float c2 = fbm(p * 4.5 - vec2(uTime * 1.2, uTime * 1.5));
          float caustic = pow(sat(1.0 - abs(c1 - c2) * 3.8), 2.4);
          float waveRing = exp(-pow((r - 0.82) * 10.0, 2.0)) + exp(-pow((r - 0.56) * 12.0, 2.0)) * 0.65;
          float foam = smoothstep(0.35, 0.9, waveRing + caustic * 0.5 + 0.15 * sin(a * 10.0 - uTime * 5.0));
          vec3 col = rampPalette(sat(caustic * 0.6 + foam * 0.55), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((waveRing * 0.8 + caustic * 0.45) * (1.0 - smoothstep(0.86, 1.0, r)) * uEnv));
        }
      `
    })
    tracker.mesh('water-serpent-ring',ringGeo,ringMat,3,holder)

    // Towering coiled tidal serpent ribbon (double-crossed ribbon body + crest foam)
    const serpentPoint=(u,out)=>{
      const a=u*turns*TAU
      const arch=u>0.78?(u-0.78)/0.22:0
      const r=rad*(0.92-0.46*u+0.35*arch*arch)
      const y=0.08+Math.pow(u,0.85)*coilH*(1-0.18*arch*arch)
      out[0]=Math.cos(a)*r
      out[1]=y
      out[2]=Math.sin(a)*r
      return out
    }
    const pos=[],uv=[],edge=[],idx=[]
    let vOff=0
    const p0=[0,0,0],p1=[0,0,0]
    for(let layer=0;layer<2;layer++){
      for(let i=0;i<=steps;i++){
        const u=i/steps
        serpentPoint(u,p0)
        serpentPoint(Math.min(1,u+0.01),p1)
        const tx=p1[0]-p0[0],ty=p1[1]-p0[1],tz=p1[2]-p0[2]
        const radOutX=p0[0],radOutZ=p0[2]
        const rLen=Math.hypot(radOutX,radOutZ)||1
        const rx=radOutX/rLen,rz=radOutZ/rLen
        const w=rad*0.26*Math.sin(u*Math.PI*0.92+0.1)*(1-0.32*Math.pow(u,3))
        if(layer===0){
          // Vertical wave wall normal-ish ribbon
          pos.push(p0[0]-rx*w*0.35,p0[1]-w*0.85,p0[2]-rz*w*0.35,p0[0]+rx*w*0.35,p0[1]+w*0.85,p0[2]+rz*w*0.35)
        }else{
          // Horizontal sweeping wave ribbon
          const sx=-tz,sz=tx
          const sLen=Math.hypot(sx,sz)||1
          pos.push(p0[0]-(sx/sLen)*w*0.75,p0[1],p0[2]-(sz/sLen)*w*0.75,p0[0]+(sx/sLen)*w*0.75,p0[1],p0[2]+(sz/sLen)*w*0.75)
        }
        uv.push(u,0,u,1)
        edge.push(0,1)
      }
      idx.push(...ctx.geo.stripIndices(steps,vOff))
      vOff+=(steps+1)*2
    }
    const serpGeo=ctx.geo.buildGeometry({position:[pos,3],uv:[uv,2],aEdge:[edge,1]},idx)
    const serpMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase;
        attribute float aEdge;
        varying vec2 vUv;
        varying float vEdge;
        void main(){
          vUv = uv;
          vEdge = aEdge;
          float ripple = sin(uv.x * 24.0 - uTime * 9.0) * 0.08 * sin(uv.x * 3.14159265);
          vec3 p = position + normalize(vec3(position.x, 0.25, position.z)) * ripple;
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
          float u = vUv.x;
          float surgeHead = smoothstep(0.0, 0.56, uPhase) * 1.12;
          float tailStart = smoothstep(0.55, 1.0, uPhase) * 0.85;
          if(u > surgeHead || u < tailStart) discard;
          float c1 = fbm(vec2(u * 10.0 - uTime * 2.8, vEdge * 4.0) + uSeed);
          float c2 = fbm(vec2(u * 11.0 - uTime * 3.4, vEdge * 4.4 + 3.1));
          float caustic = pow(sat(1.0 - abs(c1 - c2) * 3.4), 2.2);
          float crest = smoothstep(0.68, 0.98, abs(vEdge - 0.5) * 2.0);
          float headGlow = exp(-pow((u - surgeHead) * 12.0, 2.0));
          vec3 emerald = mix(uShadow, uMid, sat(0.45 + caustic * 0.55));
          vec3 col = mix(emerald, vec3(0.92, 0.99, 1.0) * 1.35, sat(crest * 0.78 + headGlow * 0.65 + caustic * 0.35));
          float bodyMask = smoothstep(tailStart, tailStart + 0.14, u) * (1.0 - smoothstep(surgeHead - 0.08, surgeHead, u));
          float alpha = sat((0.42 + 0.52 * caustic + 0.65 * crest + 0.5 * headGlow) * bodyMask * uEnv);
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `
    })
    tracker.mesh('water-serpent-coil',serpGeo,serpMat,5,holder)

    // Swirling spray droplets along coil & crest
    const dropCount=Math.max(8,Math.round((params.dropletCount??84)*ctx.lodFactor))
    const dSeeds=ctx.geo.seededArray(dropCount,4,ctx.jumpRng(373))
    const dropGeo=ctx.geo.instancedPlane({count:dropCount,attributes:{aSeed:[dSeeds,4]}})
    const dropMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uRadius, uCoilH;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float u = fract(aSeed.x + uTime * (0.45 + 0.35 * aSeed.y));
          float a = u * ${(turns*TAU).toFixed(4)} + (aSeed.z - 0.5) * 1.1;
          float r = uRadius * (0.95 - 0.45 * u) * (0.85 + 0.35 * aSeed.w);
          float y = 0.12 + pow(u, 0.85) * uCoilH + (aSeed.w - 0.5) * 0.45;
          vec3 p = vec3(cos(a) * r, y, sin(a) * r);
          vec3 vel = vec3(-sin(a) * r, uCoilH * 0.5, cos(a) * r);
          vFade = sin(u * 3.14159265) * smoothstep(0.02, 0.18, uPhase);
          float sz = 0.055 + 0.06 * aSeed.y;
          gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.65, sz * 2.6);
        }
      `,
      fragment:`
        uniform vec3 uMid, uHigh;
        uniform float uEnv, uIntensity;
        varying vec2 vUv;
        varying float vFade;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.8);
          vec3 col = mix(uMid, vec3(0.95, 0.99, 1.0) * 1.3, m * 0.7);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('water-serpent-droplets',dropGeo,dropMat,6,holder)

    const lightHex='#'+new T.Color(ctx.palette[1]).getHexString()
    const vLight=new T.Vector3()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        if(st.env>0.02){
          vLight.set(0,coilH*0.55,0)
          if(ctx.group?.parent){
            ctx.group.updateWorldMatrix(true,false)
            ctx.group.localToWorld(vLight)
          }
          ctx.emitLight({color:lightHex,position:[vLight.x,vLight.y,vLight.z],intensity:5.2*st.env,distance:11})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 38. blk-twin-vortex
defineBlock({
  ...blockMeta('blk-twin-vortex'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const sep=params.separation??3.6
    const vRad=params.vortexRadius??1.85
    const vDepth=params.vortexDepth??3.4
    const leftHex=params.leftColor||'#3888ff'
    const rightHex=params.rightColor||'#36f0b0'
    const segX=Math.max(12,Math.round(32*ctx.lodFactor))
    const segY=Math.max(6,Math.round(14*ctx.lodFactor))

    const uniforms={
      ...paletteUniforms(ctx),
      uSep:{value:sep},
      uVRad:{value:vRad},
      uVDepth:{value:vDepth},
      uLeftColor:{value:new T.Color(leftHex)},
      uRightColor:{value:new T.Color(rightHex)}
    }
    uniforms.uIntensity.value=params.intensity??1.9

    const holder=new T.Group()
    holder.rotation.y=(params.yaw??0)*DEG
    tracker.add(holder)

    const outerGeo=new T.CylinderGeometry(1.0,0.22,1.0,segX,segY,true).translate(0,0.5,0)
    const innerGeo=new T.CylinderGeometry(0.56,0.10,1.0,segX,segY,true).translate(0,0.5,0)
    const discGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)

    for(const side of [-1,1]){
      const spinSign=side<0?1:-1
      const xOff=side*sep*0.5
      const colExpr=side<0?'uLeftColor':'uRightColor'
      const tag=side<0?'left':'right'

      const outerMat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uTime, uPhase, uVRad, uVDepth;
          varying vec2 vUv;
          varying vec3 vNorm, vView;
          void main(){
            vUv = uv;
            float rise = smoothstep(0.0, 0.24, uPhase);
            float spin = uTime * ${(5.2*spinSign).toFixed(2)} + uv.y * ${(5.5*spinSign).toFixed(2)};
            float c = cos(spin), s = sin(spin);
            float rib = 1.0 + 0.14 * sin(uv.x * 37.699 + uv.y * 8.0 - uTime * 9.0);
            float r = uVRad * rib * (0.75 + 0.25 * rise);
            vec2 xz = vec2(position.x * c - position.z * s, position.x * s + position.z * c) * r;
            vec3 p = vec3(${xOff.toFixed(3)} + xz.x, position.y * uVDepth * rise, xz.y);
            vNorm = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragment:`
          uniform vec3 uLeftColor, uRightColor, uHigh;
          uniform float uTime, uEnv, uIntensity, uSeed;
          varying vec2 vUv;
          varying vec3 vNorm, vView;
          void main(){
            float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
            float spiral = smoothstep(0.25, 0.92, sin(vUv.x * 25.1327 + vUv.y * 12.0 * ${spinSign.toFixed(1)} - uTime * 11.0) * 0.5 + 0.5);
            float n = fbm(vec2(vUv.x * 6.0, vUv.y * 5.0 - uTime * 4.5) + uSeed);
            float vFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
            vec3 base = ${colExpr};
            vec3 col = mix(base, vec3(0.95, 0.99, 1.0) * 1.45, sat(spiral * 0.6 + fres * 0.45));
            gl_FragColor = vec4(col * uIntensity, sat((spiral * 0.72 + n * 0.35 + fres * 0.4) * vFade * uEnv));
          }
        `
      })
      tracker.mesh(`twin-vortex-outer-${tag}`,outerGeo,outerMat,4,holder)

      const innerMat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uTime, uPhase, uVRad, uVDepth;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            float rise = smoothstep(0.0, 0.2, uPhase);
            float spin = uTime * ${(8.4*spinSign).toFixed(2)} + uv.y * ${(7.5*spinSign).toFixed(2)};
            float c = cos(spin), s = sin(spin);
            float r = uVRad * (0.85 + 0.15 * sin(uv.y * 14.0 - uTime * 14.0));
            vec2 xz = vec2(position.x * c - position.z * s, position.x * s + position.z * c) * r;
            vec3 p = vec3(${xOff.toFixed(3)} + xz.x, position.y * uVDepth * 0.95 * rise, xz.y);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragment:`
          uniform vec3 uLeftColor, uRightColor;
          uniform float uTime, uEnv, uIntensity;
          varying vec2 vUv;
          void main(){
            float streak = pow(0.5 + 0.5 * sin(vUv.x * 18.8495 + vUv.y * 16.0 - uTime * 15.0), 2.5);
            float vFade = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
            vec3 col = mix(${colExpr}, vec3(1.0, 0.99, 1.0) * 1.5, streak * 0.72);
            gl_FragColor = vec4(col * uIntensity, sat(streak * 0.78 * vFade * uEnv));
          }
        `
      })
      tracker.mesh(`twin-vortex-inner-${tag}`,innerGeo,innerMat,5,holder)

      const ringMat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uPhase, uVRad;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            float r = uVRad * (0.65 + 0.55 * smoothstep(0.0, 0.3, uPhase));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(${xOff.toFixed(3)} + position.x * r, 0.04, position.z * r, 1.0);
          }
        `,
        fragment:`
          uniform vec3 uLeftColor, uRightColor;
          uniform float uTime, uEnv, uIntensity;
          varying vec2 vUv;
          void main(){
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            if(r > 1.0) discard;
            float a = atan(p.y, p.x) + r * 6.0 * ${spinSign.toFixed(1)} - uTime * 6.0 * ${spinSign.toFixed(1)};
            float ring = exp(-pow((r - 0.65) * 8.0, 2.0)) * (0.6 + 0.4 * sin(a * 4.0));
            vec3 col = mix(${colExpr}, vec3(1.0), ring * 0.45);
            gl_FragColor = vec4(col * uIntensity, sat(ring * uEnv));
          }
        `
      })
      tracker.mesh(`twin-vortex-base-${tag}`,discGeo,ringMat,3,holder)
    }

    // Flying debris-streak wisps around both cyclones
    const wispCount=Math.max(8,Math.round(56*ctx.lodFactor))
    const wSeeds=ctx.geo.seededArray(wispCount,4,ctx.jumpRng(389))
    const wGeo=ctx.geo.instancedPlane({count:wispCount,attributes:{aSeed:[wSeeds,4]}})
    const wMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uSep, uVRad, uVDepth;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade, vSide;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          vSide = step(0.5, aSeed.w);
          float side = vSide > 0.5 ? 1.0 : -1.0;
          float spinSign = -side;
          float h = fract(aSeed.x + uTime * (0.45 + 0.45 * aSeed.y));
          float a = aSeed.z * 6.2831853 + uTime * 6.5 * spinSign + h * 7.0 * spinSign;
          float r = uVRad * mix(0.28, 1.15, h) * (0.75 + 0.35 * aSeed.y);
          vec3 p = vec3(side * uSep * 0.5 + cos(a) * r, 0.1 + h * uVDepth, sin(a) * r);
          vec3 vel = vec3(-sin(a) * spinSign, 0.45, cos(a) * spinSign);
          vFade = sin(h * 3.14159265) * smoothstep(0.02, 0.18, uPhase);
          float sz = 0.055 + 0.065 * aSeed.y;
          gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.55, sz * 4.2);
        }
      `,
      fragment:`
        uniform vec3 uLeftColor, uRightColor;
        uniform float uEnv, uIntensity;
        varying vec2 vUv;
        varying float vFade, vSide;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.6);
          vec3 base = mix(uLeftColor, uRightColor, vSide);
          vec3 col = mix(base, vec3(0.98, 0.99, 1.0) * 1.4, m * 0.55);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('twin-vortex-wisps',wGeo,wMat,6,holder)

    const yAxis=new T.Vector3(0,1,0)
    const vLeft=new T.Vector3(),vRight=new T.Vector3()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const lHex=params.leftColor||leftHex
        const rHex=params.rightColor||rightHex
        uniforms.uLeftColor.value.set(lHex)
        uniforms.uRightColor.value.set(rHex)

        if(st.env>0.02){
          const yawRad=(params.yaw??0)*DEG
          vLeft.set(-sep*0.5,vDepth*0.48,0).applyAxisAngle(yAxis,yawRad)
          vRight.set(sep*0.5,vDepth*0.48,0).applyAxisAngle(yAxis,yawRad)
          if(ctx.group?.parent){
            ctx.group.updateWorldMatrix(true,false)
            ctx.group.localToWorld(vLeft)
            ctx.group.localToWorld(vRight)
          }
          ctx.emitLight({color:lHex,position:[vLeft.x,vLeft.y,vLeft.z],intensity:5.0*st.env,distance:10})
          ctx.emitLight({color:rHex,position:[vRight.x,vRight.y,vRight.z],intensity:5.0*st.env,distance:10})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
