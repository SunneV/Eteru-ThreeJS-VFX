import {defineBlock} from '../../core/blocks.js'
import {bindDrawUniforms} from '../../core/material.js'
import {
  DEG,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,paletteUniforms,
  timeState
} from '../shared.js'

const sigilShader={
  vertex:`
    uniform float uTime, uRadius, uSpin;
    uniform vec4 uRing;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float a = uTime * uSpin * uRing.x;
      float c = cos(a), s = sin(a);
      float r = uRadius * uRing.y;
      vec2 xz = vec2(position.x * c - position.z * s, position.x * s + position.z * c) * r;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(xz.x, uRing.z, xz.y, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook, uGlyphs;
    uniform vec4 uRing;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      if(r > 1.0) discard;
      float a = atan(p.y, p.x);
      float outerBorder = exp(-pow((r - 0.95) * 32.0, 2.0)) + exp(-pow((r - 0.90) * 34.0, 2.0)) * 0.9;
      float outerRing = outerBorder + exp(-pow((r - 0.79) * 26.0, 2.0)) * 0.85;
      float innerRing = exp(-pow((r - 0.58) * 26.0, 2.0)) + exp(-pow((r - 0.44) * 28.0, 2.0)) * 0.75 + exp(-pow((r - 0.30) * 28.0, 2.0)) * 0.65;
      float fineTicks = smoothstep(0.55, 0.95, cos(a * uGlyphs * 4.0)) * smoothstep(0.89, 0.91, r) * (1.0 - smoothstep(0.94, 0.96, r));
      float ticks = smoothstep(0.45, 0.92, cos(a * uGlyphs * 2.0)) * smoothstep(0.79, 0.83, r) * (1.0 - smoothstep(0.87, 0.90, r));
      float glyphBand = smoothstep(0.15, 0.85, sin(a * uGlyphs) * cos(r * 46.0)) * smoothstep(0.60, 0.65, r) * (1.0 - smoothstep(0.75, 0.79, r));
      float calligraphy = smoothstep(0.35, 0.9, sin(a * uGlyphs * 1.5 + sin(r * 30.0))) * smoothstep(0.45, 0.49, r) * (1.0 - smoothstep(0.55, 0.58, r));
      float polyR = 0.56 / max(0.35, cos(mod(a, 6.2831853 / uRing.w) - 3.14159265 / uRing.w));
      float poly = exp(-abs(r - polyR * 0.82) * 34.0) * step(r, 0.60);
      float glow = exp(-pow((r - 0.86) * 8.0, 2.0)) * 0.07;
      float alpha = sat((outerRing * 0.82 + innerRing * 0.72 + fineTicks * 0.82 + ticks * 0.78 + glyphBand * 0.68 + calligraphy * 0.68 + poly * 0.82 + glow) * uEnv);
      vec3 col = rampPalette(sat(outerRing * 0.62 + glyphBand * 0.4 + calligraphy * 0.48 + poly * 0.5), uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, alpha);
    }
  `
}

// 10. blk-runic-ring
// Each ring remains an editable draw. Bind the fixed dimensions at compile
// time so they stay separate from the public, animated block uniforms.
function bindRingDraw(material,dimensions){
  bindDrawUniforms(material,{uRing:{value:dimensions}})
}

defineBlock({
  ...blockMeta('blk-runic-ring'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const count=Math.max(1,Math.min(6,params.stackCount|0))
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uGlyphs:{value:params.glyphDensity},
      uSpin:{value:params.spinSpeed}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.rotation.set((params.tiltX??0)*DEG,(params.tiltY??0)*DEG,(params.tiltZ??0)*DEG,'YXZ')
    tracker.add(holder)

    const quadGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)
    for(let i=0;i<count;i++){
      const dir=i%2===0?1:-1
      const speedMult=dir*(1+0.28*i)
      const radScale=1-i*0.14
      const yOff=0.05+i*params.stackSpacing
      const starN=Math.max(4,Math.min(8,4+i))
      const mat=makeBlockMaterial(ctx,{
        uniforms,
        ...sigilShader
      })
      bindRingDraw(mat,new T.Vector4(+speedMult.toFixed(3),+radScale.toFixed(3),+yOff.toFixed(3),starN))
      tracker.mesh('runic-ring-'+i,quadGeo,mat,3+i,holder)
    }

    return {
      update(t){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})
