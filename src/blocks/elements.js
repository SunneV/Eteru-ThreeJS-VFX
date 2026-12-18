import {defineBlock} from '../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,
  createShardBase,createTracker,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from './shared.js'

// 13. blk-spark-burst
defineBlock({
  ...blockMeta('blk-spark-burst'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const count=Math.max(8,Math.round(params.count*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(count,4,ctx.jumpRng(151))
    const geo=ctx.geo.instancedPlane({count,attributes:{aSeed:[seeds,4]}})
    const uniforms={
      ...paletteUniforms(ctx),
      uSpeed:{value:params.speed},
      uSpread:{value:params.spread},
      uGravity:{value:params.gravity},
      uDrag:{value:params.drag},
      uSize:{value:params.sparkSize},
      uWind:{value:new T.Vector2()}
    }
    uniforms.uIntensity.value=params.intensity

    const mat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uSpeed, uSpread, uGravity, uDrag, uSize;
        uniform vec2 uWind;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vHeat;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float az = aSeed.x * 6.2831853;
          float polar = aSeed.y * uSpread;
          vec3 dir = vec3(sin(polar) * cos(az), cos(polar) * 0.85 + 0.25, sin(polar) * sin(az));
          dir = normalize(dir);
          float spd = uSpeed * (0.45 + 0.8 * aSeed.z);
          float age = uTime;
          float teff = uDrag > 0.01 ? (1.0 - exp(-uDrag * age)) / uDrag : age;
          vec3 vel = dir * spd * exp(-uDrag * age) + vec3(uWind.x, -uGravity * teff, uWind.y);
          vec3 p = vec3(0.0, 1.2, 0.0) + dir * spd * teff + vec3(0.5 * uWind.x * teff * teff, -0.5 * uGravity * teff * teff, 0.5 * uWind.y * teff * teff);
          if(p.y < 0.03){
            p.y = 0.03 + abs(0.03 - p.y) * 0.35;
            vel.y = abs(vel.y) * 0.4;
          }
          vHeat = (1.0 - smoothstep(0.25, 0.96, uPhase + aSeed.w * 0.2)) * smoothstep(0.0, 0.04, uPhase);
          float sz = uSize * (0.55 + 0.7 * aSeed.w);
          gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.22, sz * (0.8 + 0.18 * length(vel)));
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uIntensity, uLook;
        varying vec2 vUv;
        varying float vHeat;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 3.8);
          vec3 col = rampPalette(vHeat, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vHeat));
        }
      `
    })
    tracker.mesh('spark-burst',geo,mat,6)

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const f=ctx.fields([0,1.2,0])
        uniforms.uWind.value.set((f.wind?.[0]??0)+(extra.wx??0),(f.wind?.[1]??0)+(extra.wz??0))
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 14. blk-ember-stream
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

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const f=ctx.fields([0,1.2,0])
        uniforms.uWind.value.set((f.wind?.[0]??0)+(extra.wx??0),(f.wind?.[1]??0)+(extra.wz??0))
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 15. blk-fire-stream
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

// 16. blk-volume-plume
defineBlock({
  ...blockMeta('blk-volume-plume'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const count=Math.max(4,Math.round(params.puffCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(count,4,ctx.jumpRng(171))
    const geo=ctx.geo.instancedPlane({count,attributes:{aSeed:[seeds,4]}})
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uRise:{value:params.rise},
      uRim:{value:params.rimGlow},
      uDensity:{value:params.density}
    }

    const mat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        uniform float uTime, uPhase, uRadius, uRise;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vLife;
        varying vec4 vSeed;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          vSeed = aSeed;
          float stagger = aSeed.x * 0.35;
          float life = sat((uPhase - stagger) / max(0.2, 1.0 - stagger));
          vLife = life;
          float a = aSeed.y * 6.2831853 + life * 0.8;
          float lat = uRadius * (0.25 + 0.75 * aSeed.z) * (0.4 + 0.9 * life);
          vec3 p = vec3(cos(a) * lat, 0.25 + life * uRise * (0.65 + 0.5 * aSeed.w), sin(a) * lat);
          float sz = uRadius * (0.35 + 0.45 * aSeed.w) * (0.55 + 0.85 * life);
          gl_Position = projectionMatrix * billboardMV(p, position.xy * sz);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uLook, uRim, uDensity, uSeed;
        varying vec2 vUv;
        varying float vLife;
        varying vec4 vSeed;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float r = length(d);
          if(r > 1.0) discard;
          float n = fbm(vUv * 4.5 + vSeed.xy * 11.0 + uSeed);
          float puff = smoothstep(0.96, 0.22, r + (n - 0.5) * 0.35);
          float lit = sat(0.45 + 0.55 * (-d.y * 0.6 + d.x * 0.35) + n * 0.25);
          float rim = pow(sat(r), 1.8) * uRim * (1.0 - vLife * 0.65);
          vec3 soot = uShadow * 0.38;
          vec3 litCol = mix(soot, uMid * 0.85, lit * 0.65) + uHigh * rim * 0.55;
          float alpha = puff * uDensity * 0.68 * smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.68, 1.0, vLife)) * uEnv;
          gl_FragColor = vec4(litCol, sat(alpha));
        }
      `
    })
    tracker.mesh('volume-plume',geo,mat,3)

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 17. blk-water-splash
defineBlock({
  ...blockMeta('blk-water-splash'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(16,Math.round(44*ctx.lodFactor))
    const segY=Math.max(4,Math.round(10*ctx.lodFactor))
    const crownGeo=new T.CylinderGeometry(1,0.55,1,segX,segY,true).translate(0,0.5,0)
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uHeight:{value:params.height},
      uLobes:{value:params.crownLobes}
    }
    uniforms.uIntensity.value=params.intensity

    const crownMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius, uHeight, uLobes;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float a = uv.x * 6.2831853;
          float rise = sin(sat(uPhase) * 3.14159265);
          float lobe = 0.72 + 0.38 * pow(abs(cos(a * uLobes * 0.5)), 2.0);
          float rad = uRadius * (0.35 + 0.75 * smoothstep(0.0, 0.75, uPhase)) * mix(0.6, 1.15, uv.y);
          vec3 p = vec3(position.x * rad, position.y * uHeight * rise * lobe, position.z * rad);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
          float n = fbm(vec2(vUv.x * 8.0, vUv.y * 4.0 - uTime * 3.0) + uSeed);
          float foam = smoothstep(0.45, 0.92, vUv.y * 0.7 + n * 0.5);
          vec3 col = rampPalette(sat(fres * 0.5 + foam * 0.6), uShadow, uMid, uHigh);
          float alpha = sat((0.3 + 0.55 * fres + 0.5 * foam) * (1.0 - smoothstep(0.75, 1.0, uPhase)) * uEnv);
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `
    })
    tracker.mesh('splash-crown',crownGeo,crownMat,4)

    // Surface ripple foam
    const foamGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)
    const foamMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uRadius * (0.5 + 1.1 * smoothstep(0.0, 0.85, uPhase));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, 0.04, position.z * r, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uSeed;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if(r > 1.0) discard;
          float ring = exp(-pow((r - 0.72) * 8.0, 2.0)) + exp(-pow((r - 0.44) * 10.0, 2.0)) * 0.6;
          float n = fbm(p * 4.5 - uTime * 2.0 + uSeed);
          vec3 col = rampPalette(sat(ring + n * 0.3), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((ring + n * 0.25 * (1.0 - r)) * uEnv));
        }
      `
    })
    tracker.mesh('splash-foam',foamGeo,foamMat,3)

    // Ballistic spray droplets
    const dropCount=Math.max(8,Math.round(params.dropletCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(dropCount,4,ctx.jumpRng(181))
    const dropGeo=ctx.geo.instancedPlane({count:dropCount,attributes:{aSeed:[seeds,4]}})
    const dropMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius, uHeight;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float a = aSeed.x * 6.2831853;
          float t = sat(uPhase * (0.9 + 0.4 * aSeed.y));
          float vRad = uRadius * (0.6 + 0.9 * aSeed.z);
          float vUp = uHeight * (1.4 + 0.9 * aSeed.w);
          vec3 p = vec3(cos(a) * vRad * t, max(0.03, vUp * t - 4.9 * t * t * 0.65), sin(a) * vRad * t);
          vec3 vel = vec3(cos(a) * vRad, vUp - 9.8 * t * 0.65, sin(a) * vRad);
          vFade = (1.0 - smoothstep(0.65, 1.0, t)) * smoothstep(0.0, 0.06, t);
          float sz = 0.05 + 0.06 * aSeed.z;
          gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.65, sz * 1.9);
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
          vec3 col = rampPalette(0.45 + 0.55 * vFade, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('splash-spray',dropGeo,dropMat,6)

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 18. blk-ice-ribbons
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
    tracker.trackGeo(baseShard)
    const seeds=ctx.geo.seededArray(spearCount,4,ctx.jumpRng(193))
    const spearGeo=ctx.geo.instancedFrom(baseShard,spearCount,{aSeed:[seeds,4]})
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
