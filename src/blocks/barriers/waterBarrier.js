import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,paletteUniforms,
  timeState
} from '../shared.js'

const domeShader={
  vertex:`
    uniform float uTime, uRadius, uFlow;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      float wave = sin(uv.x * 18.0 + uTime * uFlow * 2.5) * cos(uv.y * 12.0 - uTime * uFlow * 2.0) * 0.04;
      vec3 p = position * uRadius * (1.0 + wave);
      vNorm = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uFlow, uCaustic, uSeed;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 2.2);
      float c1 = fbm(vUv * vec2(uCaustic * 2.0, uCaustic) + vec2(uTime * uFlow * 0.45, -uTime * uFlow * 0.3));
      float c2 = fbm(vUv * vec2(uCaustic * 2.2, uCaustic * 1.1) - vec2(uTime * uFlow * 0.35, uTime * uFlow * 0.5) + uSeed);
      float caustic = pow(sat(1.0 - abs(c1 - c2) * 3.8), 2.5);
      float runeBand = exp(-pow((vUv.y - 0.35) * 18.0, 2.0)) * (0.4 + 0.6 * sin(vUv.x * 48.0 - uTime * 3.5));
      float alpha = sat((0.18 + 0.72 * fres + 0.65 * caustic + 0.5 * runeBand) * uEnv);
      vec3 col = rampPalette(sat(fres * 0.5 + caustic * 0.7), uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, alpha);
    }
  `
}

const dropShader={
  vertex:`
    uniform float uTime, uRadius, uFlow;
    attribute vec4 aSeed;
    varying vec2 vUv;
    varying float vSheen;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      float a = aSeed.x * 6.2831853 + uTime * uFlow * (0.6 + 0.6 * aSeed.y);
      float el = 0.15 + 0.95 * aSeed.z;
      float r = uRadius * (1.03 + 0.12 * sin(uTime * 3.0 + aSeed.w * 6.28));
      vec3 p = vec3(cos(a) * cos(el) * r, sin(el) * r, sin(a) * cos(el) * r);
      vSheen = 0.5 + 0.5 * sin(uTime * 5.0 + aSeed.w * 12.0);
      float sz = 0.05 + 0.06 * aSeed.w;
      gl_Position = projectionMatrix * billboardMV(p, position.xy * sz);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uEnv, uIntensity, uLook;
    varying vec2 vUv;
    varying float vSheen;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 d = (vUv - 0.5) * 2.0;
      float m = exp(-dot(d, d) * 4.0);
      vec3 col = rampPalette(0.55 + 0.45 * vSheen, uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, sat(m * (0.5 + 0.5 * vSheen) * uEnv));
    }
  `
}

// 11. blk-water-barrier
defineBlock({
  ...blockMeta('blk-water-barrier'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(14,Math.round(32*ctx.lodFactor))
    const segY=Math.max(8,Math.round(18*ctx.lodFactor))
    const domeGeo=new T.SphereGeometry(1,segX,segY,0,Math.PI*2,0,Math.PI*0.58)
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uFlow:{value:params.flowSpeed},
      uCaustic:{value:params.causticScale}
    }
    uniforms.uIntensity.value=params.intensity

    const domeMat=makeBlockMaterial(ctx,{
      uniforms,
      ...domeShader
    })
    tracker.mesh('water-barrier-dome',domeGeo,domeMat,4)

    const dropCount=Math.max(4,Math.round(params.dropletCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(dropCount,4,ctx.jumpRng(121))
    const dropGeo=ctx.geo.instancedPlane({count:dropCount,attributes:{aSeed:[seeds,4]}})
    const dropMat=makeBlockMaterial(ctx,{
      uniforms,
      ...dropShader
    })
    tracker.mesh('water-barrier-droplets',dropGeo,dropMat,5)

    return {
      update(t){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})
