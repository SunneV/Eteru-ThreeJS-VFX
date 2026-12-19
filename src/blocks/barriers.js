import {defineBlock} from '../core/blocks.js'
import {contactPattern,planeRotation} from './contactPlane.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,clamp,
  createTracker,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from './shared.js'

const HEX_GLSL=`
  float hexDist(vec2 p){
    p = abs(p);
    return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
  }
  vec3 hexCell(vec2 uv){
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(uv, r) - h;
    vec2 b = mod(uv - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float d = 0.5 - hexDist(gv);
    vec2 id = uv - gv;
    return vec3(d, id);
  }
`

// One instanced draw for thirteen separate sheets of bevelled glass. The grid has
// no backing cylinder: every opening remains transparent from oblique cameras.
function makePanels(ctx,params){
  const T=ctx.T
  const count=params.shape==='single'?1:13
  const cell=params.radius*(count===1?1:0.25)
  const path=new T.Shape()
  for(let i=0;i<6;i++){
    const ang=Math.PI/6+i*Math.PI/3
    const x=0.953*Math.cos(ang),y=0.953*Math.sin(ang)
    if(i===0)path.moveTo(x,y)
    else path.lineTo(x,y)
  }
  path.closePath()
  const tile=new T.ExtrudeGeometry(path,{depth:0.02,bevelThickness:0.015,bevelSize:0.025,bevelSegments:1})
  tile.translate(0,0,-0.01)
  const centres=new Float32Array(count*2)
  for(let i=1;i<count;i++){
    const angle=(i-1)*Math.PI/3+(i>6?Math.PI/6:0)
    const radius=cell*(i>6?3:Math.sqrt(3))
    centres[i*2]=Math.cos(angle)*radius
    centres[i*2+1]=Math.sin(angle)*radius
  }
  const geo=ctx.geo.instancedFrom(tile,count,{
    aCentre:[centres,2],aContact:[new Float32Array(count*3),3,true]
  })
  tile.dispose()
  const hits=contactPattern(params)
  const contact=geo.attributes.aContact
  function update(p){
    for(let i=0;i<count;i++){
      let pulse=0,x=0,y=0
      for(const hit of hits){
        const dx=(hit.x-centres[i*2])/cell,dy=(hit.y-centres[i*2+1])/cell
        const distance=Math.hypot(dx,dy)
        const age=p-hit.at-Math.max(0,distance-0.98)*0.018
        if(age<0)continue
        const weight=Math.exp(-18*age-1.6*Math.max(0,distance-0.7))
        if(weight>pulse){pulse=weight;x=dx;y=dy}
      }
      contact.setXYZ(i,x,y,pulse)
    }
    contact.needsUpdate=true
  }
  return {geo,cell,update}
}

// 9. blk-hex-barrier
defineBlock({
  ...blockMeta('blk-hex-barrier'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(12,Math.round(32*ctx.lodFactor))
    const segY=Math.max(6,Math.round(16*ctx.lodFactor))
    const shape=params.shape||'dome'
    const isSingle=shape==='single'
    const panels=isSingle||shape==='wall'?makePanels(ctx,params):null
    let geo
    if(panels){
      geo=panels.geo
    }else if(shape==='prism'){
      geo=new T.CylinderGeometry(1,1,1.55,6,4,false).translate(0,0.775,0)
    }else{
      geo=new T.SphereGeometry(1,segX,segY,0,Math.PI*2,0,Math.PI*0.58)
    }
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uStress:{value:params.stress},
      uBreach:{value:params.breach?1:0},
      uBreachAt:{value:params.breachAt},
      uHex:{value:params.hexScale},
      uCell:{value:panels?.cell??0},
      uImpactAt:{value:params.impactAt},
      uSingle:{value:isSingle?1:0}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.quaternion.copy(planeRotation(T,params.yaw,params.pitch))
    tracker.add(holder)

    const mat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uRadius, uStress, uBreach, uBreachAt, uCell;
        ${panels?'attribute vec2 aCentre; attribute vec3 aContact;':''}
        varying vec2 vUv;
        varying vec3 vNorm, vView, vLocal, vContact;
        void main(){
          vUv = uv;
          vLocal = position;
          vContact = vec3(0.);
          float raise = smoothstep(0.0, 0.10, uPhase);
          float postBreach = uBreach > 0.5 ? smoothstep(uBreachAt, uBreachAt + 0.22, uPhase) : 0.0;
          vec3 p;
          ${panels?`
            vContact = aContact;
            p = position * uCell * (0.6 + 0.4*raise);
            p.xy += aCentre;
            p.z -= uCell * 0.065 * uStress * aContact.z;
          `:`
            float ripple = sin(length(position - vec3(0.0, 0.6, 0.7)) * 12.0 - uTime * 16.0) * 0.04 * uStress;
            p = position * uRadius * (0.85 + 0.15 * raise + ripple);
            p += normal * (postBreach * 0.9 * (0.4 + hash(uv * 17.0)));
            p.y *= raise;
          `}
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uLook, uStress, uBreach, uBreachAt, uHex, uSeed, uSingle, uCell, uImpactAt;
        varying vec2 vUv;
        varying vec3 vNorm, vView, vLocal, vContact;
        ${HEX_GLSL}
        ${PALETTE_COLOR_FRAG}
        void main(){
          if(uCell > 0.0){
            vec2 p = vLocal.xy;
            float r = length(p-vContact.xy);
            float hexR = hexDist(p);
            float rimLine = smoothstep(0.793, 0.84, hexR);
            float innerRim = smoothstep(0.73, 0.76, hexR) * (1.0 - smoothstep(0.76, 0.79, hexR)) * 0.45;
            float crackGrow = smoothstep(uImpactAt, max(uImpactAt + 0.02, uBreachAt), uPhase);
            float ang = atan(p.y, p.x);
            float ray1 = exp(-abs(sin(ang * 5.0 + 0.25 * sin(r * 16.0))) * (18.0 + 26.0 * r));
            float ray2 = exp(-abs(sin(ang * 8.0 + 1.1 - 0.3 * cos(r * 22.0))) * (24.0 + 30.0 * r));
            float webRing1 = exp(-pow((hexR - 0.26) * 42.0, 2.0)) * step(0.35, crackGrow);
            float webRing2 = exp(-pow((hexR - 0.52) * 38.0, 2.0)) * step(0.6, crackGrow);
            float cracks = (ray1 + 0.75 * ray2 + 0.65 * (webRing1 + webRing2)) * (1.0-smoothstep(0.,max(0.001,crackGrow),r)) * uStress * uSingle;
            float centerHit = (exp(-r*r*14.) + 0.15) * vContact.z;
            float breachFade = uBreach > 0.5 ? 1.0 - smoothstep(uBreachAt - 0.02, uBreachAt + 0.08, uPhase) : 1.0;
            vec3 baseCol = rampPalette(sat(0.45 + rimLine * 0.4 + cracks * 0.4), uShadow, uMid, uHigh);
            vec3 col = baseCol * clamp(uIntensity, 0.5, 1.45) + vec3(1.0, 0.96, 0.86) * (centerHit * 1.4 + cracks * 0.85 + rimLine * 0.55);
            float sheen = pow(1.0-sat(abs(dot(vNorm,vView))),2.0);
            float alpha = sat((0.068 + 0.12*sheen + rimLine * 0.63 + innerRim*0.48 + cracks * 0.85 + centerHit * 0.95 + vContact.z*0.24) * breachFade * uEnv);
            if(alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
          }else{
          float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 2.1);
          vec3 hc = hexCell(vUv * vec2(uHex * 2.0, uHex));
          float hexLine = 1.0 - smoothstep(0.010, 0.042, hc.x);
          float innerBevel = exp(-pow((hc.x - 0.06) * 30.0, 2.0)) * 0.35;
          float facetSeed = hash(hc.yz + uSeed);
          float shimmer = pow(0.5 + 0.5 * sin(uTime * 3.8 + facetSeed * 18.0 + fres * 4.0), 3.0) * 0.24;
          float impactDist = length(vLocal - vec3(0.0, 0.55, 0.78));
          float wave = exp(-pow((impactDist - fract(uTime * 1.4) * 1.8) * 7.5, 2.0)) * uStress;
          float crackNoise = fbm(vUv * 14.0 + uSeed);
          float crackEdge = smoothstep(0.66 - 0.28 * uStress, 0.72 - 0.28 * uStress, crackNoise) * uStress;
          float crackCore = smoothstep(0.72 - 0.28 * uStress, 0.76 - 0.28 * uStress, crackNoise) * uStress;
          float breachFade = uBreach > 0.5 ? 1.0 - smoothstep(uBreachAt, uBreachAt + 0.24, uPhase) : 1.0;
          float lattice = hexLine * 0.88 + innerBevel * 0.28;
          // Crisp translucent anime hex panels so the caster behind remains clearly legible!
          float shell = 0.03 + 0.22 * fres + lattice * 0.78 + shimmer * 0.12 + 0.28 * wave + 0.45 * crackEdge;
          vec3 col = rampPalette(sat(fres * 0.38 + lattice * 0.52 + wave * 0.35 + crackEdge * 0.38), uShadow, uMid, uHigh);
          col += vec3(1.0, 0.97, 0.90) * (hexLine * 0.24 + crackCore * 0.32);
          gl_FragColor = vec4(col * clamp(uIntensity, 0.4, 1.45), sat(shell * breachFade * uEnv));
          }
        }
      `
    })
    const barrierMesh=tracker.mesh('hex-barrier',geo,mat,4,holder)
    if(shape==='prism')barrierMesh.rotation.z=0.06

    // Planar shards start on the surface and scatter along its normal.
    if(params.breach){
      const shardCount=Math.max(16,Math.round((isSingle?42:64)*ctx.lodFactor))
      const sSeeds=ctx.geo.seededArray(shardCount,4,ctx.jumpRng(307))
      const shardGeo=ctx.geo.instancedPlane({count:shardCount,attributes:{aSeed:[sSeeds,4]}})
      const shardMat=makeBlockMaterial(ctx,{
        uniforms,
        vertex:`
          uniform float uTime, uPhase, uRadius, uBreachAt, uSingle, uCell;
          attribute vec4 aSeed;
          varying vec2 vUv;
          varying float vAlpha;
          ${BILLBOARD_VERT_PREFIX}
          void main(){
            vUv = uv;
            float dt = max(0.0, uPhase - uBreachAt);
            vAlpha = step(uBreachAt, uPhase) * (1.0 - smoothstep(0.0, uSingle > 0.5 ? 0.52 : 0.45, dt));
            float ang = aSeed.x * 6.283185;
            float rad0 = (0.12 + 0.72 * sqrt(aSeed.y)) * uRadius;
            vec3 pos;
            if(uCell > 0.0){
              vec2 dir = vec2(cos(ang), sin(ang));
              pos = vec3(dir * (rad0 + dt * (2.6 + 3.8 * aSeed.z)), dt * (3.2 + 4.8 * aSeed.w) - 0.8 * dt * dt);
            }else{
              pos = vec3(cos(ang) * (rad0 + dt * 2.2), (0.3 + 1.1 * aSeed.z) * uRadius - dt * dt * 3.4, sin(ang) * (rad0 + dt * 2.2));
            }
            float spin = aSeed.w * 6.28 + dt * (12.0 + 14.0 * aSeed.x);
            float cs = cos(spin), sn = sin(spin);
            vec2 shape = position.xy * vec2(0.18 + 0.57 * aSeed.x, 0.6 + aSeed.w);
            vec2 rotP = vec2(shape.x * cs - shape.y * sn, shape.x * sn + shape.y * cs);
            float sz = 0.085 * (0.55 + 0.85 * aSeed.z) * max(0.5, uRadius * 0.65);
            gl_Position = projectionMatrix * billboardMV(pos, rotP * sz);
          }
        `,
        fragment:`
          uniform vec3 uMid, uHigh;
          uniform float uEnv, uIntensity;
          varying vec2 vUv;
          varying float vAlpha;
          void main(){
            if(vAlpha < 0.01) discard;
            vec2 p = (vUv - 0.5) * 2.0;
            float tri = max(abs(p.x) * 0.866 + p.y * 0.5, -p.y);
            if(tri > 0.58) discard;
            float edge = smoothstep(0.36, 0.56, tri);
            vec3 col = mix(uMid, uHigh, 0.55 + 0.45 * edge) * clamp(uIntensity, 0.6, 1.55) + vec3(0.35) * edge;
            gl_FragColor = vec4(col, sat((0.32 + 0.51 * edge) * vAlpha * uEnv));
          }
        `
      })
      tracker.mesh('hex-breach-shards',shardGeo,shardMat,6,holder)
    }

    if(!panels){
      const ringGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)
    const ringMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uRadius;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uRadius * 1.12 * smoothstep(0.0, 0.15, uPhase);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, 0.04, position.z * r, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uPhase, uEnv, uIntensity, uLook, uBreach, uBreachAt;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ring = exp(-pow((r - 0.88) * 16.0, 2.0));
          float breachFade = uBreach > 0.5 ? 1.0 - smoothstep(uBreachAt, uBreachAt + 0.22, uPhase) : 1.0;
          vec3 col = rampPalette(ring, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(ring * breachFade * uEnv));
        }
      `
    })
      tracker.mesh('hex-barrier-ring',ringGeo,ringMat,3,holder)
    }

    return {
      update(t,extra={}){
        const st=timeState(t,ctx,params,'once')
        panels?.update(st.p)
        if(extra.mist){
          const raise=smoothstep(0,.1,st.p)*(1-smoothstep(.86,1,st.p))
          const breach=params.breach?smoothstep(params.breachAt,params.breachAt+.08,st.p):0
          extra.mist.shield(holder,params.radius,!!panels,raise*(1-breach))
        }
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 10. blk-runic-ring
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
        vertex:`
          uniform float uTime, uRadius, uSpin;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            float a = uTime * uSpin * ${speedMult.toFixed(3)};
            float c = cos(a), s = sin(a);
            float r = uRadius * ${radScale.toFixed(3)};
            vec2 xz = vec2(position.x * c - position.z * s, position.x * s + position.z * c) * r;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(xz.x, ${yOff.toFixed(3)}, xz.y, 1.0);
          }
        `,
        fragment:`
          uniform vec3 uShadow, uMid, uHigh;
          uniform float uTime, uEnv, uIntensity, uLook, uGlyphs;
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
            float polyR = 0.56 / max(0.35, cos(mod(a, 6.2831853 / ${starN.toFixed(1)}) - 3.14159265 / ${starN.toFixed(1)}));
            float poly = exp(-abs(r - polyR * 0.82) * 34.0) * step(r, 0.60);
            float glow = exp(-pow((r - 0.86) * 8.0, 2.0)) * 0.07;
            float alpha = sat((outerRing * 0.82 + innerRing * 0.72 + fineTicks * 0.82 + ticks * 0.78 + glyphBand * 0.68 + calligraphy * 0.68 + poly * 0.82 + glow) * uEnv);
            vec3 col = rampPalette(sat(outerRing * 0.62 + glyphBand * 0.4 + calligraphy * 0.48 + poly * 0.5), uShadow, uMid, uHigh);
            gl_FragColor = vec4(col * uIntensity, alpha);
          }
        `
      })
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
    })
    tracker.mesh('water-barrier-dome',domeGeo,domeMat,4)

    const dropCount=Math.max(4,Math.round(params.dropletCount*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(dropCount,4,ctx.jumpRng(121))
    const dropGeo=ctx.geo.instancedPlane({count:dropCount,attributes:{aSeed:[seeds,4]}})
    const dropMat=makeBlockMaterial(ctx,{
      uniforms,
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

// 12. blk-portal-gate
defineBlock({
  ...blockMeta('blk-portal-gate'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:params.radius},
      uSwirl:{value:params.swirlSpeed},
      uAperture:{value:params.aperture}
    }
    uniforms.uIntensity.value=params.intensity

    // Dimensional vortex disc (NormalBlending dark core + luminous spiral rim)
    const discGeo=new T.PlaneGeometry(2,2)
    const discMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        uniform float uRadius, uAperture;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float r = uRadius * uAperture;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, 1.6 + position.y * r, 0.0, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook, uSwirl, uSeed;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if(r > 1.0) discard;
          float a = atan(p.y, p.x);
          float swirlA = a + 3.8 / max(0.18, r + 0.12) - uTime * uSwirl * 2.4;
          float n = fbm(vec2(cos(swirlA) * r * 2.5, sin(swirlA) * r * 2.5) + uSeed);
          float rim = exp(-pow((r - 0.84) * 7.0, 2.0));
          float spiral = smoothstep(0.2, 0.9, sin(swirlA * 3.0) * 0.5 + 0.5) * smoothstep(0.18, 0.85, r);
          float voidCore = smoothstep(0.12, 0.52, r);
          vec3 col = mix(vec3(0.01, 0.005, 0.025), rampPalette(sat(rim + spiral * 0.55 + n * 0.2), uShadow, uMid, uHigh) * uIntensity, sat(voidCore * (0.45 + 0.75 * spiral) + rim));
          float alpha = sat((1.0 - smoothstep(0.88, 1.0, r)) * (0.85 * (1.0 - voidCore * 0.25) + rim)) * uEnv;
          gl_FragColor = vec4(col, alpha);
        }
      `
    })
    tracker.mesh('portal-disc',discGeo,discMat,3)

    // Carved outer rune torus
    const tSegs=Math.max(16,Math.round(48*ctx.lodFactor))
    const rSegs=Math.max(8,Math.round(14*ctx.lodFactor))
    const torusGeo=new T.TorusGeometry(params.radius,params.ringThickness,rSegs,tSegs).translate(0,1.6,0)
    const torusMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uEnv, uIntensity, uLook, uSwirl;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 1.8);
          float rune = smoothstep(0.25, 0.85, sin(vUv.x * 62.83185 - uTime * uSwirl * 2.0) * cos(vUv.y * 12.566));
          vec3 col = rampPalette(sat(fres * 0.5 + rune * 0.6), uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat((0.35 + 0.65 * fres + 0.7 * rune) * uEnv));
        }
      `
    })
    tracker.mesh('portal-torus',torusGeo,torusMat,4)

    const spCount=Math.max(6,Math.round(32*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(spCount,4,ctx.jumpRng(141))
    const spGeo=ctx.geo.instancedPlane({count:spCount,attributes:{aSeed:[seeds,4]}})
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uRadius, uSwirl;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vFade;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float a = aSeed.x * 6.2831853 + uTime * uSwirl * (0.8 + 0.7 * aSeed.y);
          float r = uRadius * (0.88 + 0.24 * aSeed.z);
          vec3 p = vec3(cos(a) * r, 1.6 + sin(a) * r, (aSeed.w - 0.5) * 0.35);
          vec3 tanDir = vec3(-sin(a), cos(a), 0.0);
          vFade = 0.55 + 0.45 * sin(uTime * 4.0 + aSeed.x * 12.0);
          float sz = 0.05 + 0.05 * aSeed.y;
          gl_Position = projectionMatrix * streakMV(p, tanDir, position.xy, sz * 0.6, sz * 3.0);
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
          vec3 col = rampPalette(vFade, uShadow, uMid, uHigh);
          gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
        }
      `
    })
    tracker.mesh('portal-sparks',spGeo,spMat,5)

    return {
      update(t){
        const st=timeState(t,ctx,params,'loop')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
      },
      dispose:()=>tracker.dispose()
    }
  }
})
