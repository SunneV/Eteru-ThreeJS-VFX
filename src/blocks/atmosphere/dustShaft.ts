import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,createTracker,
  makeBlockMaterial,paletteUniforms,timeState
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-dust-shaft'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(12,Math.round(28*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uHeight:{value:params.height}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.rotation.z=params.tilt*DEG
    tracker.add(holder)

    const coneGeo=new T.CylinderGeometry(0.45,1.25,1,segX,4,true).translate(0,0.5,0)
    const coneMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uRadius, uHeight;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          vec3 p = vec3(position.x * uRadius, position.y * uHeight, position.z * uRadius);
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
          float softEdge = pow(abs(dot(normalize(vNorm), normalize(vView))), 1.45);
          float rays = 0.65 + 0.35 * sin(vUv.x * 25.1327 + uTime * 0.4 + uSeed);
          float vFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
          vec3 col = rampPalette(sat(vUv.y * 0.5 + 0.4), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(softEdge * rays * vFade * 0.42 * uEnv));
        }
      `
    })
    tracker.mesh('dust-shaft-cone',coneGeo,coneMat,3,holder)

    const moteCount=Math.max(4,Math.round(params.moteCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(moteCount,4,ctx.jumpRng(251))
    const moteGeo=ctx.geo.instancedPlane({count:moteCount,attributes:{aSeed:[seeds,4]}})
    const moteMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uRadius, uHeight;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vTwinkle;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float h = fract(aSeed.x + uTime * 0.06);
          float a = aSeed.y * 6.2831853 + sin(uTime * 0.4 + aSeed.z * 8.0) * 0.4;
          float r = uRadius * mix(1.1, 0.45, h) * (0.15 + 0.8 * aSeed.z);
          vec3 p = vec3(cos(a) * r, h * uHeight, sin(a) * r);
          vTwinkle = 0.45 + 0.55 * sin(uTime * 2.2 + aSeed.w * 20.0);
          float sz = 0.03 + 0.04 * aSeed.w;
          gl_Position = projectionMatrix * billboardMV(p, position.xy * sz);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying float vTwinkle;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 4.0);
          vec3 col = rampPalette(vTwinkle, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vTwinkle * 0.85 * uEnv));
        }
      `
    })
    tracker.mesh('dust-shaft-motes',moteGeo,moteMat,5,holder)

    return {
      update(t){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})
