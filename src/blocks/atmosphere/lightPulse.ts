import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,
  paletteUniforms,smoothstep,timeState
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-light-pulse'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const uniforms={
      ...paletteUniforms(ctx),
      uFlareSize:{value:params.flareSize}
    }
    let flareMesh=null
    if(params.flareSize>0.01){
      const geo=new T.PlaneGeometry(2,2)
      const mat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uFlareSize, uEnv;
          varying vec2 vUv;
          ${BILLBOARD_VERT_PREFIX}
          void main(){
            vUv = uv;
            float sz = uFlareSize * (0.5 + 0.8 * uEnv);
            gl_Position = projectionMatrix * billboardMV(vec3(0.0, ${params.height.toFixed(2)}, 0.0), position.xy * sz);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uEnv, uLook;
          varying vec2 vUv;
          ${PALETTE_COLOR_FRAG}
          void main(){
            vec2 d = (vUv - 0.5) * 2.0;
            float r = length(d);
            float m = exp(-r * r * 6.0);
            vec3 col = rampPalette(m, uShadow, uMid, uHigh);
            gl_FragColor = vec4(col * 1.4, sat(m * uEnv));
          }
        `
      })
      flareMesh=tracker.mesh('light-pulse-flare',geo,mat,6)
    }

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        const peak=Math.max(0.05,Math.min(0.9,params.peakAt))
        const rise=smoothstep(0,peak,st.p)
        const fall=1-smoothstep(peak,1,st.p)
        const flick=params.pulseHz>0?(0.72+0.28*Math.sin(st.t*params.pulseHz*Math.PI*2)):1
        const env=rise*fall*flick
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=env
        if(flareMesh)flareMesh.visible=env>0.005
        ctx.emitLight({
          color:lightHex,
          position:[0,params.height,0],
          intensity:params.intensity*env,
          distance:params.distance
        })
      },
      dispose:()=>tracker.dispose()
    }
  }
})
