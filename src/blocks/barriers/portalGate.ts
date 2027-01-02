import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,paletteUniforms,
  timeState
} from '../shared.js'

const discShader={
  vertex:`
    uniform float uRadius, uAperture;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float r = uRadius * uAperture;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, 1.6 + position.y * r, 0.0, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uSwirl, uSeed;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      if(r > 1.0) discard;
      float a = atan(p.y, p.x);
      float swirlA = a + 3.8 / max(0.18, r + 0.12) - uTime * uSwirl * 2.4;
      float n = fbm(vec2(cos(swirlA) * r * 2.5, sin(swirlA) * r * 2.5) + uSeed);
      float rim = exp(-pow((r - 0.84) * 7.0, 2.0));
      float spiral = smoothstep(0.2, 0.9, sin(swirlA * 3.0) * 0.5 + 0.5) * smoothstep(0.18, 0.85, r);
      float voidCore = smoothstep(0.12, 0.52, r);
      vec3 col = mix(vec3(0.01, 0.005, 0.025), rampPalette(sat(rim + spiral * 0.55 + n * 0.2), uShadow, uMid, uHigh) * uIntensity, sat(voidCore * (0.45 + 0.75 * spiral) + rim));
      float alpha = sat((1.0 - smoothstep(0.88, 1.0, r)) * (0.85 * (1.0 - voidCore * 0.25) + rim)) * uEnv;
      gl_FragColor = vec4(col, alpha);
    }
  `
}

const torusShader={
  vertex:`
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      vNorm = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uSwirl;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 1.8);
      float rune = smoothstep(0.25, 0.85, sin(vUv.x * 62.83185 - uTime * uSwirl * 2.0) * cos(vUv.y * 12.566));
      vec3 col = rampPalette(sat(fres * 0.5 + rune * 0.6), uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, sat((0.35 + 0.65 * fres + 0.7 * rune) * uEnv));
    }
  `
}

const sparkShader={
  vertex:`
    uniform float uTime, uRadius, uSwirl;
    attribute vec4 aSeed;
    varying vec2 vUv;
    varying float vFade;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      float a = aSeed.x * 6.2831853 + uTime * uSwirl * (0.8 + 0.7 * aSeed.y);
      float r = uRadius * (0.88 + 0.24 * aSeed.z);
      vec3 p = vec3(cos(a) * r, 1.6 + sin(a) * r, (aSeed.w - 0.5) * 0.35);
      vec3 tanDir = vec3(-sin(a), cos(a), 0.0);
      vFade = 0.55 + 0.45 * sin(uTime * 4.0 + aSeed.x * 12.0);
      float sz = 0.05 + 0.05 * aSeed.y;
      gl_Position = projectionMatrix * streakMV(p, tanDir, position.xy, sz * 0.6, sz * 3.0);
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

// 12. blk-portal-gate
defineBlock({
  ...blockMeta('blk-portal-gate'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uSwirl:{value:params.swirlSpeed},
      uAperture:{value:params.aperture}
    }
    uniforms.uIntensity.value=params.intensity

    // Dimensional vortex disc (NormalBlending dark core + luminous spiral rim)
    const discGeo=new T.PlaneGeometry(2,2)
    const discMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      ...discShader
    })
    tracker.mesh('portal-disc',discGeo,discMat,3)

    // Carved outer rune torus
    const tSegs=Math.max(16,Math.round(48*ctx.lodFactor))
    const rSegs=Math.max(8,Math.round(14*ctx.lodFactor))
    const torusGeo=new T.TorusGeometry(params.radius,params.ringThickness,rSegs,tSegs).translate(0,1.6,0)
    const torusMat=makeBlockMaterial(ctx,{
      uniforms,
      ...torusShader
    })
    tracker.mesh('portal-torus',torusGeo,torusMat,4)

    const spCount=Math.max(6,Math.round(32*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(spCount,4,ctx.jumpRng(141))
    const spGeo=ctx.geo.instancedPlane({count:spCount,attributes:{aSeed:[seeds,4]}})
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      ...sparkShader
    })
    tracker.mesh('portal-sparks',spGeo,spMat,5)

    return {
      update(t){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})
