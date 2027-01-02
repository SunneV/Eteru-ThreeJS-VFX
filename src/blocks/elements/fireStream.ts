import {defineBlock} from '../../core/blocks.js'
import {
  DEG,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,
  paletteUniforms,timeState
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-fire-stream'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const sheets=Math.max(2,Math.min(8,Math.round(params.sheetCount*ctx.lodFactor+0.4)))
    const segZ=Math.max(8,Math.round(24*ctx.lodFactor))
    const tanCone=Math.tan(params.coneAngle*DEG)
    const uniforms={
      ...paletteUniforms(ctx),
      uLength:{value:params.length},
      uCone:{value:tanCone},
      uTurb:{value:params.turbulence}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.rotation.y=Math.PI*0.38
    tracker.add(holder)
    const basePlane=new T.PlaneGeometry(1,1,1,segZ).rotateX(Math.PI*0.5).translate(0,0,0.5)
    for(let i=0;i<sheets;i++){
      const roll=(i/sheets)*Math.PI
      const mat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uTime, uPhase, uLength, uCone, uTurb, uSeed;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            float z = position.z;
            float reach = smoothstep(0.0, 0.25, uPhase);
            float spread = 0.18 + z * uLength * uCone;
            float sway = sin(z * 7.0 - uTime * 9.5 + ${(i*1.7).toFixed(2)} + uSeed) * 0.22 * uTurb * z;
            vec3 local = vec3(position.x * spread * 2.0 + sway, sin(z * 5.0 - uTime * 7.0 + ${(i*2.1).toFixed(2)}) * 0.15 * uTurb * z, z * uLength * reach);
            float c = cos(${roll.toFixed(3)}), s = sin(${roll.toFixed(3)});
            vec3 rotP = vec3(local.x * c - local.y * s, local.x * s + local.y * c, local.z);
            rotP += vec3(0.0, 1.2, -uLength * 0.38);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(rotP, 1.0);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uTime, uPhase, uEnv, uIntensity, uLook, uTurb, uSeed;
          varying vec2 vUv;
          ${PALETTE_COLOR_FRAG}
          void main(){
            float z = vUv.y;
            float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
            float n = fbm(vec2(vUv.x * 4.0, z * 5.5 - uTime * 6.5) + uSeed + ${(i*3.1).toFixed(1)});
            float flame = smoothstep(0.18, 0.85, across * (0.65 + 0.55 * n) - z * 0.25);
            float fadeEnds = smoothstep(0.0, 0.12, z) * (1.0 - smoothstep(0.7, 1.0, z));
            float heat = sat((1.0 - z * 0.72) * across + n * 0.2);
            vec3 col = rampPalette(heat, uShadow, uMid, uHigh);
            gl_FragColor = vec4(col * uIntensity, sat(flame * fadeEnds * uEnv * 0.85));
          }
        `
      })
      tracker.mesh('fire-sheet-'+i,basePlane,mat,4+i,holder)
    }

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})
