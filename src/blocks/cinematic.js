import {defineBlock} from '../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,clamp,
  createTracker,lerp,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from './shared.js'

const TAU=Math.PI*2

function cubicBezierPt(p0,p1,p2,p3,u,out){
  const inv=1-u
  const b0=inv*inv*inv,b1=3*inv*inv*u,b2=3*inv*u*u,b3=u*u*u
  out[0]=p0[0]*b0+p1[0]*b1+p2[0]*b2+p3[0]*b3
  out[1]=p0[1]*b0+p1[1]*b1+p2[1]*b2+p3[1]*b3
  out[2]=p0[2]*b0+p1[2]*b1+p2[2]*b2+p3[2]*b3
  return out
}

// 39. blk-cloud-parting-blast
defineBlock({
  ...blockMeta('blk-cloud-parting-blast'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const domeR=params.domeRadius??18.0
    const cloudR=params.cloudRadius??56.0
    const cloudY=params.cloudAltitude??16.0
    const partR=params.partRadius??32.0
    const peakAt=params.peakAt??0.38
    const whiteoutPeak=params.whiteoutPeak??0.72
    const seg=Math.max(16,Math.round(36*ctx.lodFactor))

    const uniforms={
      ...paletteUniforms(ctx),
      uDomeR:{value:domeR},
      uCloudR:{value:cloudR},
      uCloudY:{value:cloudY},
      uPartR:{value:partR},
      uPeakAt:{value:peakAt}
    }
    uniforms.uIntensity.value=params.intensity??2.2

    // 1. Incandescent nuclear sun-dome hemisphere
    const domeGeo=new T.SphereGeometry(1,seg,Math.max(10,Math.round(seg*0.7)),0,TAU,0,Math.PI*0.56)
    const domeMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uDomeR, uPeakAt;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float grow = smoothstep(0.0, max(0.22, uPeakAt * 0.95), uPhase);
          float collapse = 1.0 - smoothstep(uPeakAt + 0.14, 0.85, uPhase) * 0.35;
          float r = uDomeR * (0.14 + 0.96 * pow(grow, 0.62)) * collapse;
          float pulse = 1.0 + 0.04 * sin(position.y * 12.0 - uTime * 8.0);
          vec3 p = position * r * pulse;
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uPeakAt, uSeed, uLook;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndv = abs(dot(normalize(vNorm), normalize(vView)));
          float n = fbm(vUv * vec2(7.0, 4.5) - vec2(0.0, uTime * 2.4) + uSeed);
          float blaze = 1.0 - smoothstep(uPeakAt + 0.06, 0.78, uPhase);
          float rim = pow(sat(1.0 - ndv), 1.8);
          float hotCore = pow(sat(ndv), 1.35) * 0.8 + n * 0.25;
          vec3 palCol = rampPalette(sat(hotCore), uShadow, uMid, uHigh);
          vec3 col = mix(palCol, vec3(1.0, 0.92, 0.72) * 1.35, sat(hotCore * 0.45 + blaze * 0.25));
          float alpha = sat((0.42 + 0.48 * blaze) * (0.5 + 0.4 * ndv + rim * 0.3) * (1.0 - smoothstep(uPeakAt + 0.22, 0.88, uPhase)) * uEnv);
          gl_FragColor = vec4(col * clamp(uIntensity, 0.5, 1.35), alpha);
        }
      `
    })
    tracker.mesh('blast-sun-dome',domeGeo,domeMat,5)

    // 1b. Crackling violet-blue lightning arcs around stratospheric plasma dome
    const arcGeo=new T.SphereGeometry(1.04,Math.max(14,Math.round(seg*0.7)),Math.max(10,Math.round(seg*0.55)),0,TAU,0,Math.PI*0.6)
    const arcMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uDomeR, uPeakAt;
        varying vec2 vUv;
        void main(){
          vUv = uv;
          float grow = smoothstep(uPeakAt * 0.35, uPeakAt + 0.14, uPhase);
          float r = uDomeR * (0.35 + 0.75 * grow);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position * r, 1.0);
        }
      `,
      fragment:`
        uniform float uTime, uPhase, uEnv, uPeakAt, uSeed;
        varying vec2 vUv;
        void main(){
          float act = smoothstep(uPeakAt * 0.4, uPeakAt + 0.05, uPhase) * (1.0 - smoothstep(uPeakAt + 0.36, 0.88, uPhase));
          float stepT = floor(uTime * 14.0);
          float n1 = fbm(vec2(vUv.x * 14.0 + stepT * 1.7, vUv.y * 8.0 - stepT * 0.9) + uSeed);
          float arc = exp(-pow(abs(n1 - 0.5) * 28.0, 2.0));
          vec3 arcCol = mix(vec3(0.45, 0.52, 1.0), vec3(0.88, 0.72, 1.0), arc) * 1.55;
          gl_FragColor = vec4(arcCol, sat(arc * act * uEnv));
        }
      `
    })
    tracker.mesh('blast-plasma-arcs',arcGeo,arcMat,6)

    // 2. Piercing upward fireball spire punching through cloud deck
    const spireGeo=new T.CylinderGeometry(0.18,0.85,1,seg,10,true).translate(0,0.5,0)
    const spireMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase, uDomeR, uCloudY, uPeakAt;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        void main(){
          vUv = uv;
          float climb = smoothstep(0.08, uPeakAt + 0.18, uPhase);
          float fadeOut = 1.0 - smoothstep(uPeakAt + 0.22, 0.86, uPhase);
          float h = max(uCloudY * 1.48, uDomeR * 1.35) * climb;
          float r = uDomeR * 0.26 * (0.4 + 0.85 * climb) * (1.0 + 0.16 * sin(uv.y * 14.0 - uTime * 9.0));
          vec3 p = vec3(position.x * r, position.y * h, position.z * r);
          vNorm = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uPeakAt, uSeed, uLook;
        varying vec2 vUv;
        varying vec3 vNorm, vView;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float ndv = abs(dot(normalize(vNorm), normalize(vView)));
          float n = fbm(vec2(vUv.x * 5.0, vUv.y * 6.0 - uTime * 4.5) + uSeed);
          float fadeY = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
          float life = 1.0 - smoothstep(uPeakAt + 0.18, 0.84, uPhase);
          vec3 col = mix(rampPalette(n, uShadow, uMid, uHigh), vec3(1.0, 0.96, 0.86) * 1.6, sat(ndv * 0.7));
          gl_FragColor = vec4(col * uIntensity, sat((0.45 + n * 0.55) * fadeY * life * uEnv));
        }
      `
    })
    tracker.mesh('blast-ignition-spire',spireGeo,spireMat,5)

    // 3. Expanding Mach condensation shockwave ring at cloud altitude
    const ringGeo=new T.TorusGeometry(1,0.065,12,Math.max(24,seg*2)).rotateX(Math.PI*0.5)
    const ringMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uPhase, uCloudY, uPartR, uPeakAt;
        varying vec2 vUv;
        varying float vAlpha;
        void main(){
          vUv = uv;
          float wave = smoothstep(uPeakAt * 0.5, 0.96, uPhase);
          float r = max(1.0, wave * uPartR * 1.18);
          vAlpha = smoothstep(uPeakAt * 0.45, uPeakAt * 0.65, uPhase) * (1.0 - smoothstep(0.76, 1.0, uPhase));
          vec3 p = vec3(position.x * r, uCloudY * 0.88 + position.y * (1.2 + wave * 1.4), position.z * r);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uMid, uHigh;
        uniform float uTime, uEnv, uIntensity;
        varying vec2 vUv;
        varying float vAlpha;
        void main(){
          float band = smoothstep(0.0, 0.45, sin(vUv.y * 3.14159265));
          float shimmer = 0.75 + 0.25 * sin(vUv.x * 36.0 - uTime * 10.0);
          vec3 col = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.92, 0.74), 0.32) * 1.35;
          gl_FragColor = vec4(col * clamp(uIntensity, 0.6, 1.45), sat(band * shimmer * vAlpha * uEnv));
        }
      `
    })
    tracker.mesh('blast-mach-ring',ringGeo,ringMat,6)

    // 4. Swirling twilight cloud-sea deck that physically parts into a circular opening
    const cloudSeg=Math.max(24,Math.round(44*ctx.lodFactor))
    const cloudGeo=new T.PlaneGeometry(2,2,cloudSeg,cloudSeg).rotateX(-Math.PI*0.5)
    const cloudMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        uniform float uCloudR, uCloudY;
        varying vec2 vXZ;
        void main(){
          vec2 xz = position.xz * uCloudR;
          float rNorm = length(position.xz);
          float dome = uCloudY - rNorm * rNorm * (uCloudY * 0.36);
          vXZ = xz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(xz.x, dome, xz.y, 1.0);
        }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uTime, uPhase, uEnv, uIntensity, uCloudR, uPartR, uPeakAt, uSeed;
        varying vec2 vXZ;
        void main(){
          float r = length(vXZ);
          if(r > uCloudR) discard;
          float edgeFade = 1.0 - smoothstep(uCloudR * 0.72, uCloudR, r);
          float partK = smoothstep(uPeakAt * 0.62, 0.94, uPhase);
          float holeR = partK * uPartR;
          float pushAmt = holeR * 0.45 / max(1.0, r + 2.0);
          vec2 pushedXZ = vXZ * max(0.25, 1.0 - pushAmt);

          float n1 = fbm(pushedXZ * 0.085 + vec2(uTime * 0.08, -uTime * 0.05) + uSeed);
          float n2 = fbm(pushedXZ * 0.19 - vec2(uTime * 0.11, uTime * 0.06) + 4.3);
          float cloudDens = smoothstep(0.26, 0.78, n1 * 0.68 + n2 * 0.38);

          // Analytically carve open circular sky hole as shockwave sweeps past!
          float openCut = smoothstep(max(0.0, holeR - 4.2), holeR + 2.8 + n2 * 2.5, r);
          float shockRim = exp(-pow((r - holeR) / max(1.4, 2.8), 2.0)) * smoothstep(0.0, 0.15, partK) * (1.0 - smoothstep(0.86, 1.0, uPhase));

          vec3 baseCloud = mix(vec3(0.14, 0.12, 0.24), mix(uShadow, uMid, 0.52), n1);
          vec3 litCloud = mix(baseCloud, uHigh * 1.18, sat(n2 * 0.55 + shockRim * 0.85));
          vec3 col = litCloud + vec3(1.0, 0.88, 0.68) * shockRim * uIntensity * 0.85;
          float alpha = sat((cloudDens * 0.84 * openCut + shockRim * 0.65) * edgeFade * uEnv);
          if(alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `
    })
    tracker.mesh('blast-cloud-sea',cloudGeo,cloudMat,4)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vLight=new T.Vector3()

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const flash=Math.exp(-Math.pow((st.p-peakAt)/0.14,2))
        if(flash>0.03&&ctx.emitPost){
          ctx.emitPost({
            whiteout:flash*whiteoutPeak,
            bloomSpike:flash*2.6,
            exposureBoost:1+flash*0.85
          })
        }
        if(st.env>0.02){
          vLight.set(0,Math.max(2,domeR*0.35),0)
          if(ctx.group?.parent){
            ctx.group.updateWorldMatrix(true,false)
            ctx.group.localToWorld(vLight)
          }
          ctx.emitLight({color:lightHex,position:[vLight.x,vLight.y,vLight.z],intensity:(3.5+14.0*flash)*st.env,distance:Math.max(18,domeR*2.4)})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})

// 40. blk-butterfly-flower
defineBlock({
  ...blockMeta('blk-butterfly-flower'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const fScale=params.flowerScale??1.0
    const bScale=params.butterflyScale??1.0
    const appH=params.approachHeight??1.6
    const spread=params.approachSpread??2.2
    const landAt=params.landAt??0.58
    const flapHz=params.flapHz??9.5

    const uniforms={
      ...paletteUniforms(ctx)
    }
    uniforms.uIntensity.value=params.intensity??1.45

    // 1. Delicate Violet Wildflower rooted at local [0, 0, 0]
    const flowerGroup=new T.Group()
    flowerGroup.name='violet-wildflower'
    flowerGroup.scale.setScalar(fScale)
    tracker.add(flowerGroup)

    const stemCurve=new T.CatmullRomCurve3([
      new T.Vector3(0,0,0),
      new T.Vector3(0.015,0.13,0.01),
      new T.Vector3(-0.01,0.26,0.025),
      new T.Vector3(0.008,0.38,0.03)
    ])
    const stemGeo=new T.TubeGeometry(stemCurve,14,0.014,7,false)
    const stemMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment:`
        uniform float uEnv;
        varying vec2 vUv;
        void main(){
          vec3 col = mix(vec3(0.14, 0.24, 0.12), vec3(0.32, 0.52, 0.26), vUv.x);
          gl_FragColor = vec4(col, sat(uEnv));
        }
      `
    })
    tracker.mesh('flower-stem',stemGeo,stemMat,3,flowerGroup)

    // 2 small basal leaves
    const leafGeo=new T.SphereGeometry(0.055,8,6)
    leafGeo.scale(0.55,0.18,1.5)
    for(const side of [-1,1]){
      const lm=tracker.mesh('flower-leaf-'+side,leafGeo,stemMat,3,flowerGroup)
      lm.position.set(side*0.055,0.07,0.01)
      lm.rotation.set(0.28,side*0.55,side*-0.35)
    }

    // 5 cupped violet petals + golden stamen core
    const crown=new T.Group()
    crown.position.set(0.008,0.38,0.03)
    crown.rotation.x=0.22
    flowerGroup.add(crown)

    const petalGeo=new T.PlaneGeometry(0.115,0.185,5,7)
    const pPos=petalGeo.attributes.position
    for(let i=0;i<pPos.count;i++){
      const px=pPos.getX(i),py=pPos.getY(i)+0.0925
      const u=clamp(py/0.185,0,1)
      const widthPinch=Math.sin(Math.pow(u,0.65)*Math.PI)
      const cupZ=0.025*Math.sin(u*Math.PI)-(px*px)*1.6
      pPos.setXYZ(i,px*widthPinch*1.25,py,cupZ)
    }
    petalGeo.computeVertexNormals()

    const petalMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragment:`
        uniform vec3 uShadow, uMid, uHigh;
        uniform float uEnv, uIntensity, uLook;
        varying vec2 vUv;
        ${PALETTE_COLOR_FRAG}
        void main(){
          float tip = sat(vUv.y);
          float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float vein = pow(0.5 + 0.5 * sin((vUv.x - 0.5) * 18.0), 4.0) * 0.25;
          vec3 base = rampPalette(sat(tip * 0.72 + vein + 0.14), uShadow, uMid, uHigh);
          vec3 col = mix(base, vec3(0.92, 0.84, 1.0), sat(pow(tip, 2.4) * 0.35));
          float alpha = sat((0.9 + 0.1 * edge) * uEnv);
          gl_FragColor = vec4(col * clamp(uIntensity, 0.6, 1.08), alpha);
        }
      `
    })

    for(let p=0;p<5;p++){
      const ang=(p/5)*TAU+0.2
      const pm=tracker.mesh('flower-petal-'+p,petalGeo,petalMat,4,crown)
      pm.rotation.order='YXZ'
      pm.rotation.y=ang
      pm.rotation.x=-0.92
    }

    const stamenGeo=new T.SphereGeometry(0.028,10,8)
    const stamenMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment:`
        uniform float uEnv, uIntensity;
        void main(){ gl_FragColor = vec4(vec3(1.0, 0.86, 0.38) * clamp(uIntensity, 0.8, 1.6), sat(uEnv)); }
      `
    })
    const stamen=tracker.mesh('flower-stamen',stamenGeo,stamenMat,5,crown)
    stamen.position.set(0,0.015,0)

    // 2. Articulated Translucent White Butterfly
    const bfRoot=new T.Group()
    bfRoot.name='white-butterfly'
    bfRoot.scale.setScalar(bScale)
    tracker.add(bfRoot)

    const bodyGeo=new T.CapsuleGeometry(0.011,0.085,4,8).rotateX(Math.PI*0.5)
    const bodyMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment:`uniform float uEnv; void main(){ gl_FragColor = vec4(0.86, 0.84, 0.92, sat(uEnv)); }`
    })
    tracker.mesh('butterfly-body',bodyGeo,bodyMat,6,bfRoot)

    // Wing shape: forewing + hindwing silhouette per side
    const makeWingGeo=sideSign=>{
      const shape=new T.Shape()
      shape.moveTo(0,0.025)
      shape.bezierCurveTo(sideSign*0.09,0.095,sideSign*0.18,0.065,sideSign*0.165,0.0)
      shape.bezierCurveTo(sideSign*0.15,-0.03,sideSign*0.12,-0.045,sideSign*0.13,-0.075)
      shape.bezierCurveTo(sideSign*0.11,-0.125,sideSign*0.04,-0.105,0,-0.045)
      shape.closePath()
      const g=new T.ShapeGeometry(shape,10)
      g.rotateX(-Math.PI*0.5)
      return g
    }
    const wingMat=makeBlockMaterial(ctx,{
      uniforms,
      blending:T.NormalBlending,
      vertex:`
        varying vec2 vLocal;
        void main(){
          vLocal = position.xz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment:`
        uniform float uTime, uEnv, uIntensity;
        varying vec2 vLocal;
        void main(){
          float r = length(vLocal) * 5.2;
          float rim = smoothstep(0.68, 0.96, r) * (1.0 - smoothstep(0.96, 1.05, r));
          float veins = pow(sat(0.5 + 0.5 * sin(vLocal.x * 58.0 + abs(vLocal.y) * 34.0)), 10.0) * 0.85;
          float fil = sat(rim * 0.95 + veins * (1.0 - smoothstep(0.85, 1.05, r)));
          vec3 col = vec3(0.94, 0.96, 1.0) * clamp(uIntensity * 0.95, 0.9, 1.65);
          float alpha = sat((0.14 + fil * 0.82) * uEnv);
          gl_FragColor = vec4(col, alpha);
        }
      `
    })

    const wingPivotL=new T.Group();wingPivotL.name='butterfly-wing-L';bfRoot.add(wingPivotL)
    const wingPivotR=new T.Group();wingPivotR.name='butterfly-wing-R';bfRoot.add(wingPivotR)
    tracker.mesh('wing-mesh-L',makeWingGeo(1),wingMat,7,wingPivotL)
    tracker.mesh('wing-mesh-R',makeWingGeo(-1),wingMat,7,wingPivotR)

    // 3. Soft gossamer dust motes trailing butterfly approach
    const moteCount=Math.max(6,Math.round(18*ctx.lodFactor))
    const mSeeds=ctx.geo.seededArray(moteCount,4,ctx.jumpRng(401))
    const mGeo=ctx.geo.instancedPlane({count:moteCount,attributes:{aSeed:[mSeeds,4]}})
    const mMat=makeBlockMaterial(ctx,{
      uniforms,
      vertex:`
        uniform float uTime, uPhase;
        attribute vec4 aSeed;
        varying vec2 vUv;
        varying float vAlpha;
        ${BILLBOARD_VERT_PREFIX}
        void main(){
          vUv = uv;
          float u = fract(aSeed.x + uPhase * 0.9);
          float px = mix(${(-spread*0.65).toFixed(2)}, 0.05, u) + sin(u * 6.283 + aSeed.y * 6.0) * 0.22;
          float py = mix(${appH.toFixed(2)}, 0.42, u * u) + 0.08 * aSeed.z + sin(uTime * 2.2 + aSeed.w * 6.0) * 0.05;
          float pz = mix(${(-spread*0.3).toFixed(2)}, 0.06, u) + (aSeed.w - 0.5) * 0.3;
          vAlpha = sin(u * 3.14159265) * 0.65;
          float sz = 0.032 + 0.038 * aSeed.y;
          gl_Position = projectionMatrix * billboardMV(vec3(px, py, pz), position.xy * sz);
        }
      `,
      fragment:`
        uniform float uEnv, uIntensity;
        varying vec2 vUv;
        varying float vAlpha;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float m = exp(-dot(d, d) * 4.5);
          gl_FragColor = vec4(vec3(0.96, 0.94, 1.0) * uIntensity, sat(m * vAlpha * uEnv));
        }
      `
    })
    tracker.mesh('butterfly-motes',mGeo,mMat,5)

    const p0=[-spread*0.65,appH,-spread*0.3]
    const p1=[spread*0.22,appH*0.56,-spread*0.18]
    const p2=[0.18*fScale,0.52*fScale,0.14]
    const p3=[0.24*fScale,0.28*fScale,0.06*fScale]
    const curPt=[0,0,0],nextPt=[0,0,0]

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env

        // Gentle wind sway on violet blossom
        flowerGroup.rotation.z=Math.sin(st.t*1.8)*0.035
        flowerGroup.rotation.x=Math.cos(st.t*1.4)*0.025

        // Smooth cubic glide path settling cleanly onto blossom at landAt
        const flyU=smoothstep(0.0,landAt,st.p)
        cubicBezierPt(p0,p1,p2,p3,flyU,curPt)
        const settled=smoothstep(landAt-0.06,landAt+0.04,st.p)
        const hoverBob=Math.sin(st.t*flapHz)*0.022*(1-settled)
        bfRoot.position.set(curPt[0],curPt[1]+hoverBob,curPt[2])

        if(flyU<0.98){
          cubicBezierPt(p0,p1,p2,p3,Math.min(1,flyU+0.02),nextPt)
          const dx=nextPt[0]-curPt[0],dz=nextPt[2]-curPt[2]
          bfRoot.rotation.set(0.18*(1-settled),Math.atan2(dx,dz),Math.sin(st.p*8)*0.18*(1-settled))
        }else{
          bfRoot.rotation.set(-0.18,0.45,0.06)
        }

        const flightFlap=Math.sin(st.t*TAU*flapHz)*1.02
        const restFlap=0.28+Math.sin(st.t*2.4)*0.16
        const wingAngle=lerp(flightFlap,restFlap,settled)
        wingPivotL.rotation.z=wingAngle
        wingPivotR.rotation.z=-wingAngle
      },
      dispose:()=>tracker.dispose()
    }
  }
})
