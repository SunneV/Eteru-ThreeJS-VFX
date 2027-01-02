import {defineBlock} from '../../core/blocks.js'
import {bindDrawUniforms} from '../../core/material.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,paletteUniforms,
  smoothstep,timeState
} from '../shared.js'

const coreShader={
  vertex:`
    uniform float uTime, uPhase, uRadius, uPower;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      float grow = pow(smoothstep(0.0, 0.88, uPhase), 1.12);
      float pulse = 1.0 + 0.08 * sin(uTime * 16.0);
      float rad = uRadius * (0.055 + 1.025 * grow) * pulse;
      vec3 p = position * rad + vec3(0.0, 1.3, 0.0);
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
      float ndv = abs(dot(normalize(vNorm), normalize(vView)));
      float fres = 1.0 - ndv;
      float n = fbm(vUv * 5.0 + vec2(uTime * 2.5, -uTime * 1.9 + uSeed));
      vec3 col = rampPalette(sat(ndv * 0.75 + n * 0.3), uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, sat((0.55 + 0.45 * fres + ndv * 0.3) * uEnv));
    }
  `
}

const filamentShader={
  vertex:`
    uniform float uTime, uPhase, uRadius;
    attribute vec4 aSeed;
    varying vec2 vUv;
    varying float vFade;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      float life = fract(aSeed.x + uTime * (0.9 + 0.7 * aSeed.y));
      float r = mix(uRadius * 4.2, uRadius * 0.3, life);
      float a = aSeed.z * 6.2831853 + life * 4.5;
      float phi = (aSeed.w - 0.5) * 2.4;
      vec3 dir = vec3(cos(a) * cos(phi), sin(phi), sin(a) * cos(phi));
      vec3 p = vec3(0.0, 1.3, 0.0) + dir * r;
      vFade = sin(life * 3.14159265);
      float sz = (0.05 + 0.05 * aSeed.y) * uRadius;
      gl_Position = projectionMatrix * streakMV(p, -dir, position.xy, sz * 0.6, sz * 4.2);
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
      float m = exp(-dot(d, d) * 3.6);
      vec3 col = rampPalette(vFade, uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
    }
  `
}

const ringShader={
  vertex:`
    uniform float uTime, uPhase, uRadius;
    uniform vec4 uRing;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float s = uRadius * (1.5 + uRing.x * 0.65) * (.21 + .82*smoothstep(.02,.58,uPhase) - .32*smoothstep(.7,1.,uPhase));
      float a = uTime * uRing.y + uRing.z;
      float c = cos(a), si = sin(a);
      vec2 q = vec2(position.x * c - position.y * si, position.x * si + position.y * c) * s;
      vec3 p = vec3(q.x, 1.3 + q.y*.065 + uRadius*uRing.w, q.y*.997);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uEnv, uIntensity, uLook, uGlyphCount;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      float a = atan(p.y, p.x);
      float band = exp(-pow((r - 0.78) * 18.0, 2.0)) + exp(-pow((r - 0.64) * 22.0, 2.0)) * 0.5;
      float glyphs = smoothstep(0.25, 0.9, cos(a * uGlyphCount)) * exp(-pow((r - 0.71) * 16.0, 2.0));
      vec3 col = rampPalette(sat(band + glyphs * 0.4), uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, sat((band + glyphs) * uEnv));
    }
  `
}

// 8. blk-charge-orb
defineBlock({
  ...blockMeta('blk-charge-orb'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segs=Math.max(10,Math.round(26*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uPower:{value:params.condensePower}
    }
    uniforms.uIntensity.value=params.intensity

    const coreGeo=new T.SphereGeometry(1,segs,Math.max(8,Math.round(segs*0.75)))
    const coreMat=makeBlockMaterial(ctx,{
      uniforms,
      ...coreShader
    })
    tracker.mesh('charge-core',coreGeo,coreMat,5)

    // Spiraling intake filaments
    const filCount=Math.max(4,Math.round(params.filamentCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(filCount,4,ctx.jumpRng(97))
    const filGeo=ctx.geo.instancedPlane({count:filCount,attributes:{aSeed:[seeds,4]}})
    const filMat=makeBlockMaterial(ctx,{
      uniforms,
      ...filamentShader
    })
    tracker.mesh('charge-filaments',filGeo,filMat,6)

    // Triple concentric condensation rune rings
    const ringCount=Math.max(1,Math.min(4,params.ringCount|0))
    const ringGeo=new T.PlaneGeometry(2,2)
    for(let i=0;i<ringCount;i++){
      const ring=new T.Vector4(i,i%2===0?1.3:-1.6,+(i*.9).toFixed(2),+(i*.36-.55).toFixed(2))
      const rMat=makeBlockMaterial(ctx,{
        uniforms,
        ...ringShader
      })
      bindDrawUniforms(rMat,{uRing:{value:ring},uGlyphCount:{value:8+i*4}})
      tracker.mesh('charge-ring-'+i,ringGeo,rMat,4+i)
    }

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const charge=smoothstep(0.05,0.88,st.p)*(1-smoothstep(0.9,1,st.p))
        if(charge>0.01&&params.lightIntensity>0){
          ctx.emitLight({color:lightHex,position:[0,1.3,0],intensity:params.lightIntensity*charge,distance:8})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
