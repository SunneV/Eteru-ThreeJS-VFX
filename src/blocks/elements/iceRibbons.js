import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,createShardBase,
  createTracker,makeBlockMaterial,paletteUniforms,timeState
} from '../shared.js'

defineBlock({
  ...blockMeta('blk-ice-ribbons'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const ribCount=Math.max(1,Math.round(params.ribbonCount*ctx.lodFactor))
    const segs=Math.max(12,Math.round(36*ctx.lodFactor))
    const uniforms={
      ...paletteUniforms(ctx),
      uLength:{value:params.length},
      uRadius:{value:params.radius}
    }
    uniforms.uIntensity.value=params.intensity

    // Faceted helical glacier ribbons
    const ribPos=[],ribNorm=[],ribUv=[]
    const idx=[]
    let vOff=0
    for(let r=0;r<ribCount;r++){
      const baseA=(r/ribCount)*Math.PI*2
      for(let i=0;i<=segs;i++){
        const u=i/segs
        const a=baseA+u*Math.PI*2.4
        const rad=params.radius*(0.35+0.65*Math.sin(u*Math.PI))
        const cx=Math.cos(a)*rad,cy=1.0+Math.sin(a)*rad*0.75,cz=-params.length*0.45+u*params.length
        const w=0.14*(1-0.45*u)+0.04
        const nx=-Math.sin(a),ny=Math.cos(a)
        ribPos.push(cx-nx*w,cy-ny*w,cz,cx+nx*w,cy+ny*w,cz)
        ribNorm.push(Math.cos(a),Math.sin(a),0.2,Math.cos(a),Math.sin(a),-0.2)
        ribUv.push(u,0,u,1)
      }
      idx.push(...ctx.geo.stripIndices(segs,vOff))
      vOff+=(segs+1)*2
    }
    const ribGeo=ctx.geo.buildGeometry({position:[ribPos,3],normal:[ribNorm,3],uv:[ribUv,2]},idx)
    const ribMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float grow = smoothstep(0.0, 0.45, uPhase);
          vec3 p = position;
          p.z = mix(-2.0, position.z, grow);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uPhase, uEnv, uIntensity, uLook;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
          float facet = abs(sin(vUv.x * 24.0)) * 0.35 + fres * 0.75;
          float reveal = step(vUv.x, smoothstep(0.0, 0.55, uPhase) * 1.05);
          vec3 col = rampPalette(sat(facet), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((0.45 + 0.55 * fres) * reveal * uEnv));
        }
      `
    })
    const holder=new T.Group()
    holder.rotation.order='YXZ'
    holder.rotation.y=(params.yaw??63)*DEG
    holder.rotation.x=(params.pitch??0)*DEG
    tracker.add(holder)
    tracker.mesh('ice-ribbons',ribGeo,ribMat,4,holder)

    // Crystalline frozen prism spears (extra sharp, bright white-tipped icy streaks)
    const spearCount=Math.max(2,Math.round(params.spearCount*ctx.lodFactor))
    const baseShard=createShardBase(ctx,3.6,191)
    const seeds=ctx.geo.seededArray(spearCount,4,ctx.jumpRng(193))
    const spearGeo=ctx.geo.instancedFromOwned(baseShard,spearCount,{aSeed:[seeds,4]})
    const spearMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`
        uniform float uPhase, uLength, uRadius;
        attribute vec4 aSeed;
        varying vec3 vNorm, vView;
        varying float vTip;
        void main(){
          float thrust = smoothstep(0.06 + aSeed.x * 0.16, 0.40 + aSeed.x * 0.18, uPhase);
          float a = aSeed.y * 6.2831853;
          float rad = uRadius * (0.25 + 0.8 * aSeed.z);
          vec3 base = vec3(cos(a) * rad, 1.0 + sin(a) * rad * 0.65, -uLength * 0.4 + thrust * uLength * (0.62 + 0.42 * aSeed.w));
          float sz = (0.12 + 0.15 * aSeed.w) * smoothstep(0.0, 0.25, thrust);
          vec3 local = vec3(position.x * sz * 0.72, position.z * sz * 0.72, position.y * sz * 2.1);
          vTip = sat(position.y * 0.4 + 0.5);
          vec3 wp = base + local;
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(wp, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec3 vNorm, vView;
        varying float vTip;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
          float spec = pow(sat(dot(normalize(vNorm), normalize(vec3(0.4, 0.8, 0.4)))), 6.0);
          float tipHot = pow(vTip, 2.2);
          vec3 col = rampPalette(sat(0.35 + fres * 0.45 + spec * 0.6 + tipHot * 0.35), uShadow, uMid, uHigh);
          col = mix(col, vec3(0.96, 0.99, 1.0) * 1.45, sat(tipHot * 0.78 + spec * 0.35));
          gl_FragColor = vec4(col * uIntensity, sat((0.84 + 0.16 * fres) * uEnv));
        }
      `
    })
    tracker.mesh('ice-spears',spearGeo,spearMat,5,holder)

    // Razor speed lines accompanying high-speed icy spears
    const lineCount=Math.max(4,Math.round(spearCount*2*ctx.lodFactor))
    const lineSeeds=ctx.geo.seededArray(lineCount,4,ctx.jumpRng(197))
    const lineGeo=ctx.geo.instancedPlane({count:lineCount,attributes:{aSeed:[lineSeeds,4]}})
    const lineMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uLength, uRadius;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float thrust = fract(aSeed.x + uPhase * (1.8 + 0.8 * aSeed.y));
          float a = aSeed.z * 6.2831853;
          float rad = uRadius * (0.2 + 0.95 * aSeed.w);
          vec3 p = vec3(cos(a) * rad, 1.0 + sin(a) * rad * 0.7, -uLength * 0.45 + thrust * uLength * 1.15);
          vFade = sin(thrust * 3.14159265) * smoothstep(0.05, 0.2, uPhase) * (1.0 - smoothstep(0.82, 1.0, uPhase));
          float sz = 0.04 + 0.04 * aSeed.y;
          gl_Position = projectionMatrix * streakMV(p, vec3(0.0, 0.0, 1.0), position.xy, sz * 0.45, sz * 9.5);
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
          float m = exp(-d.x * d.x * 8.0) * exp(-d.y * d.y * 2.2);
          vec3 col = mix(uMid, vec3(0.95, 0.99, 1.0) * 1.5, m);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('ice-speed-lines',lineGeo,lineMat,6,holder)

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})
