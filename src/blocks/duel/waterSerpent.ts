import {defineBlock} from '../../core/blocks.js'
import {tidalCrest} from '../tidalCrest.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,createTracker,createLocalLight,
  makeBlockMaterial,paletteUniforms,timeState
} from '../shared.js'

const TAU=Math.PI*2

const ringShader={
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
}

const dropShader=(turns)=>({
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
      ...ringShader
    })
    tracker.mesh('water-serpent-ring',ringGeo,ringMat,3,holder)

    tidalCrest(ctx,tracker,holder,uniforms,steps,turns)

    // Swirling spray droplets along coil & crest
    const dropCount=Math.max(8,Math.round((params.dropletCount??84)*ctx.lodFactor))
    const dSeeds=ctx.geo.seededArray(dropCount,4,ctx.jumpRng(373))
    const dropGeo=ctx.geo.instancedPlane({count:dropCount,attributes:{aSeed:[dSeeds,4]}})
    const dropMat=makeBlockMaterial(ctx,{
      uniforms,
      ...dropShader(turns)
    })
    tracker.mesh('water-serpent-droplets',dropGeo,dropMat,6,holder)

    const emitLight=createLocalLight(ctx,'#'+new T.Color(ctx.palette[1]).getHexString(),11)
    const vLight=new T.Vector3()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        if(st.env>0.02){
          vLight.set(0,coilH*0.55,0)
          emitLight(vLight,5.2*st.env)
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
