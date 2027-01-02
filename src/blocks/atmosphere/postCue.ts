import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,
  paletteUniforms,smoothstep,timeState
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-post-cue'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const uniforms={
      ...paletteUniforms(ctx),
      uGlow:{value:params.markerGlow}
    }
    let marker=null
    if(params.markerGlow>0.01){
      const geo=new T.PlaneGeometry(2,2)
      const mat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uEnv;
          varying vec2 vUv;
          ${BILLBOARD_VERT_PREFIX}
          void main(){
            vUv = uv;
            float sz = 0.75 * (0.4 + 0.8 * uEnv);
            gl_Position = projectionMatrix * billboardMV(vec3(0.0, 1.2, 0.0), position.xy * sz);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uEnv, uGlow, uLook;
          varying vec2 vUv;
          ${PALETTE_COLOR_FRAG}
          void main(){
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float ring = exp(-pow((r - 0.6) * 8.0, 2.0)) + exp(-r * r * 7.0) * 0.6;
            vec3 col = rampPalette(ring, uShadow, uMid, uHigh);
            gl_FragColor = vec4(col, sat(ring * uGlow * uEnv));
          }
        `
      })
      marker=tracker.mesh('post-cue-marker',geo,mat,6)
    }

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        const peak=Math.max(0.05,Math.min(0.9,params.peakAt))
        const env=smoothstep(0,peak,st.p)*(1-smoothstep(peak,1,st.p))
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=env
        if(marker)marker.visible=env>0.005
        ctx.emitPost({
          whiteout:params.whiteout*env,
          bloomSpike:params.bloomSpike*env,
          exposureBoost:1+(params.exposureBoost-1)*env
        })
      },
      dispose:()=>tracker.dispose()
    }
  }
})
