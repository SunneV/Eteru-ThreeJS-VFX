import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock,fieldProbe} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,
  paletteUniforms,timeState
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-ember-stream'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const count=Math.max(8,Math.round(params.count*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(count,4,ctx.jumpRng(161))
    const geo=ctx.geo.instancedPlane({count,attributes:{aSeed:[seeds,4]}})
    const uniforms={
      ...paletteUniforms(ctx),
      uRise:{value:params.riseSpeed},
      uRadius:{value:params.radius},
      uHeight:{value:params.height},
      uSwirl:{value:params.swirl},
      uSize:{value:params.emberSize},
      uWind:{value:new T.Vector2()}
    }
    uniforms.uIntensity.value=params.intensity

    const mat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uRise, uRadius, uHeight, uSwirl, uSize;
        uniform vec2 uWind;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vHeat;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float h = fract(aSeed.x + uTime * (uRise / max(0.5, uHeight)) * (0.75 + 0.5 * aSeed.y));
          float ang = aSeed.z * 6.2831853 + h * uSwirl * 4.5 + uTime * 0.9;
          float r = uRadius * (0.25 + 0.85 * aSeed.w) * (0.65 + 0.65 * h);
          vec3 p = vec3(
            cos(ang) * r + uWind.x * h * 0.75,
            0.08 + h * uHeight,
            sin(ang) * r + uWind.y * h * 0.75
          );
          vec3 vel = vec3(-sin(ang) * uSwirl + uWind.x, uRise, cos(ang) * uSwirl + uWind.y);
          vHeat = sin(h * 3.14159265) * (0.65 + 0.35 * sin(uTime * 8.0 + aSeed.z * 20.0));
          float sz = uSize * (0.6 + 0.8 * aSeed.y);
          gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.55, sz * 1.45);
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
          float m = exp(-dot(d, d) * 3.5);
          vec3 col = rampPalette(vHeat, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vHeat * uEnv));
        }
      `
    })
    tracker.mesh('ember-stream',geo,mat,5)
    const sample=fieldProbe(ctx,1.2)

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const f=sample()
        uniforms.uWind.value.set((f.wind?.[0]??0)+(extra.wx??0),(f.wind?.[1]??0)+(extra.wz??0))
      },
      dispose:()=>tracker.dispose()
    }
  }
})
