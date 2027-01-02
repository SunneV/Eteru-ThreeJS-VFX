import type {BlockFrame} from '../../core/frameTypes.js'
import {buildFurnace} from '../furnace.js'
import {defineBlock} from '../../core/blocks.js'
import {bindDrawUniforms} from '../../core/material.js'
import {contactField} from '../contactField.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,createTracker,
  createLocalLight,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState
} from '../shared.js'

const coreShader={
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
      float fade = 1.0 - smoothstep(0.90, 1.0, z);
      vec3 furnace = mix(uMid, vec3(1.0, 0.82, 0.42), sat(core * 0.68 + n * 0.18));
      gl_FragColor = vec4(furnace * uIntensity, sat((core * 0.62 + n * 0.22) * fade * uEnv));
    }
  `
}

const shellShader=(flow)=>({
  vertex:`
    uniform float uTime, uPhase, uReach, uRadius, uSeed;
    uniform vec4 uShell;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      float z = position.z;
      float grow = smoothstep(0.0, 0.26, uPhase);
      float twist = z * uShell.x - uTime * uShell.y + uShell.z;
      float c = cos(twist), s = sin(twist);
      float fringe = fbm(vec2(uv.x * 10.,z * 6. - uTime * 4.));
      float ripple = 0.7 + 0.68*fringe + 0.24 * sin(uv.x * 18.8495 + z * 8.0 - uTime * 11.0);
      // Apply the sheet scale last, as in the folded literal program.
      float r = uRadius * ripple * grow * uShell.w;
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
    uniform float uFlowOffset, uShellWeight;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float z = vUv.y;
      float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
      vec2 stream = vec2(vUv.x*6.0 + uTime*1.6, z*6.5-uTime*8.5) + uSeed + ${flow};
      float flow = fbm(stream);
      float n = fbm(stream*vec2(2.1,1.3)+vec2(flow*1.9,-flow*1.8))*.52+flow*.48;
      float tongue = smoothstep(0.48,0.75,n + (1.-z)*.19 + fres*.23);
      float fade = smoothstep(0.0, 0.08, z) * (1.0 - smoothstep(0.80, 1.0, z));
      float heat = sat((1.-z*.76)*.47 + n*.56 + .09*sin(28.*z-16.*uTime+n*8.));
      vec3 col = rampPalette(heat,uShadow,uMid,uHigh);
      col += uHigh * smoothstep(.66,.82,n)*1.5;
      gl_FragColor = vec4(col * uIntensity, sat(tongue * fade * uEnv * uShellWeight));
    }
  `
})

const puffShader={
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
      float z = (0.65 + 0.36 * aSeed.y) * uReach * smoothstep(0.0, 0.26, uPhase);
      float ang = aSeed.z * 6.2831853 + life * 1.4;
      float r = uRadius * (0.45 + 0.65 * aSeed.w) * (0.35 + 0.85 * life);
      vec3 p = vec3(cos(ang) * r, sin(ang) * r, z);
      float sz = uRadius * (0.42 + 0.46 * aSeed.w) * (0.42 + 0.9 * life);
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
      float puff = 1.-smoothstep(0.2, 0.95, r + (n - 0.5) * 0.38);
      float rim = pow(sat(r), 1.7) * (1.0 - vLife * 0.5);
      vec3 soot = vec3(0.06, 0.055, 0.065) + vec3(0.14) * n;
      vec3 col = mix(soot, uMid * 0.76, rim * 0.28) + uHigh * pow(sat(1.0 - r), 2.5) * 0.2 * (1.0 - vLife);
      float alpha = puff * 0.76 * smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.68, 1.0, vLife)) * uEnv;
      gl_FragColor = vec4(col, sat(alpha));
    }
  `
}

// 36. blk-inferno-plume
defineBlock({
  ...blockMeta('blk-inferno-plume'),
  build(ctx,params){
    if(params.breath)return buildFurnace(ctx,params)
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
    const coreGeo=new T.CylinderGeometry(0.82,0.095,1,segX,segZ,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      ...coreShader
    })
    tracker.mesh('inferno-furnace-core',coreGeo,coreMat,5,holder)

    // Keep the transparent shells in their authored order around the core.
    // ANGLE folds nonzero integer noise offsets differently from uniforms.
    // Retain those literals to avoid changing which cells receive the flame.
    const shellGeo=new T.CylinderGeometry(1.0,0.22,1,segX,segZ,true).rotateX(Math.PI*0.5).translate(0,0,0.5)
    const uShellWeight={value:+(2.4/sheets).toFixed(4)}
    for(let i=0;i<sheets;i++){
      const layerFrac=i/Math.max(1,sheets-1)
      const radMult=0.48+layerFrac*0.62
      const twistDir=i%2===0?1:-1
      const shell=new T.Vector4(3.8*twistDir,5.4*twistDir,+(i*1.1).toFixed(2),+radMult.toFixed(3))
      const offset=+(i*2.3).toFixed(1)
      const flow=offset!==0&&Number.isInteger(offset)?offset.toFixed(1):'uFlowOffset'
      const sMat=makeBlockMaterial(ctx,{
        uniforms,
        side:T.FrontSide,
        ...shellShader(flow)
      })
      bindDrawUniforms(sMat,{uShell:{value:shell},uFlowOffset:{value:offset},uShellWeight})
      tracker.mesh('inferno-shell-'+i,shellGeo,sMat,4+i,holder)
    }

    // Billowing dark soot smoke puffs illuminated by internal ember rim light
    const puffCount=Math.max(6,Math.round((params.smokePuffs??28)*ctx.lodFactor))
    const pSeeds=ctx.geo.seededArray(puffCount,4,ctx.jumpRng(367))
    const puffGeo=ctx.geo.instancedPlane({count:puffCount,attributes:{aSeed:[pSeeds,4]}})
    const puffMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      ...puffShader
    })
    tracker.mesh('inferno-smoke-puffs',puffGeo,puffMat,4+sheets,holder)

    const emitLight=createLocalLight(ctx,'#'+new T.Color(ctx.palette[1]).getHexString(),13,.5)
    const vLight=new T.Vector3(),vZ=new T.Vector3(0,0,1)
    const quench=params.quenchAt<1?contactField(ctx,tracker,holder,{
      left:uniforms.uMid,right:{value:new T.Color(params.quenchColor)},steam:true
    }):null
    const source=holder.position.clone(),fallbackDir=dir.clone(),target=new T.Vector3()

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const from=resolvePoint(ctx,params.from,extra.tScene??t)
        const to=resolvePoint(ctx,params.to,extra.tScene??t)
        if(from)ctx.group.worldToLocal(holder.position.fromArray(from))
        else holder.position.copy(source)
        if(to){
          ctx.group.worldToLocal(target.fromArray(to))
          dir.subVectors(target,holder.position)
          uniforms.uReach.value=dir.length()
          dir.normalize()
        }else{
          uniforms.uReach.value=reach
          dir.copy(fallbackDir)
        }
        holder.quaternion.setFromUnitVectors(vZ,dir)
        if(quench){
          const p=clamp((st.p-params.quenchAt)/(1-params.quenchAt),0,1)
          const front=smoothstep(.04,.79,p)
          uniforms.uReach.value*=1-.14*front
          const skin=quench(st.t,p,rad*(.44+.36*front),st.env)
          skin.position.z=uniforms.uReach.value-.3*rad
        }
        if(st.env>0.02){
          vLight.copy(holder.position).addScaledVector(dir,uniforms.uReach.value*0.48*smoothstep(0,0.26,st.p))
          emitLight(vLight,6.8*st.env)
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
