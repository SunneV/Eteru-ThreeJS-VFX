import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,blockMeta,createTracker,createLocalLight,makeBlockMaterial,
  paletteUniforms,timeState
} from '../shared.js'

const outerShader=(spinSign,xOff,colExpr)=>({
  vertex:`
    uniform float uTime, uPhase, uVRad, uVDepth;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      float rise = smoothstep(0.0, 0.24, uPhase);
      float spin = uTime * ${(5.2*spinSign).toFixed(2)} + uv.y * ${(5.5*spinSign).toFixed(2)};
      float c = cos(spin), s = sin(spin);
      float rib = 1.0 + 0.14 * sin(uv.x * 37.699 + uv.y * 8.0 - uTime * 9.0);
      float r = uVRad * rib * (0.75 + 0.25 * rise);
      vec2 xz = vec2(position.x * c - position.z * s, position.x * s + position.z * c) * r;
      vec3 p = vec3(${xOff.toFixed(3)} + xz.x, position.y * uVDepth * rise, xz.y);
      vNorm = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment:`
    uniform vec3 uLeftColor, uRightColor, uHigh;
    uniform float uTime, uEnv, uIntensity, uSeed;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      float fres = 1.0 - abs(dot(normalize(vNorm), normalize(vView)));
      float spiral = smoothstep(0.25, 0.92, sin(vUv.x * 25.1327 + vUv.y * 12.0 * ${spinSign.toFixed(1)} - uTime * 11.0) * 0.5 + 0.5);
      float n = fbm(vec2(vUv.x * 6.0, vUv.y * 5.0 - uTime * 4.5) + uSeed);
      float vFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
      vec3 base = ${colExpr};
      vec3 col = mix(base, vec3(0.95, 0.99, 1.0) * 1.45, sat(spiral * 0.6 + fres * 0.45));
      gl_FragColor = vec4(col * uIntensity, sat((spiral * 0.72 + n * 0.35 + fres * 0.4) * vFade * uEnv));
    }
  `
})

const innerShader=(spinSign,xOff,colExpr)=>({
  vertex:`
    uniform float uTime, uPhase, uVRad, uVDepth;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float rise = smoothstep(0.0, 0.2, uPhase);
      float spin = uTime * ${(8.4*spinSign).toFixed(2)} + uv.y * ${(7.5*spinSign).toFixed(2)};
      float c = cos(spin), s = sin(spin);
      float r = uVRad * (0.85 + 0.15 * sin(uv.y * 14.0 - uTime * 14.0));
      vec2 xz = vec2(position.x * c - position.z * s, position.x * s + position.z * c) * r;
      vec3 p = vec3(${xOff.toFixed(3)} + xz.x, position.y * uVDepth * 0.95 * rise, xz.y);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uLeftColor, uRightColor;
    uniform float uTime, uEnv, uIntensity;
    varying vec2 vUv;
    void main(){
      float streak = pow(0.5 + 0.5 * sin(vUv.x * 18.8495 + vUv.y * 16.0 - uTime * 15.0), 2.5);
      float vFade = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
      vec3 col = mix(${colExpr}, vec3(1.0, 0.99, 1.0) * 1.5, streak * 0.72);
      gl_FragColor = vec4(col * uIntensity, sat(streak * 0.78 * vFade * uEnv));
    }
  `
})

const ringShader=(spinSign,xOff,colExpr)=>({
  vertex:`
    uniform float uPhase, uVRad;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float r = uVRad * (0.65 + 0.55 * smoothstep(0.0, 0.3, uPhase));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(${xOff.toFixed(3)} + position.x * r, 0.04, position.z * r, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uLeftColor, uRightColor;
    uniform float uTime, uEnv, uIntensity;
    varying vec2 vUv;
    void main(){
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      if(r > 1.0) discard;
      float a = atan(p.y, p.x) + r * 6.0 * ${spinSign.toFixed(1)} - uTime * 6.0 * ${spinSign.toFixed(1)};
      float ring = exp(-pow((r - 0.65) * 8.0, 2.0)) * (0.6 + 0.4 * sin(a * 4.0));
      vec3 col = mix(${colExpr}, vec3(1.0), ring * 0.45);
      gl_FragColor = vec4(col * uIntensity, sat(ring * uEnv));
    }
  `
})

const wispsShader={
  vertex:`
    uniform float uTime, uPhase, uSep, uVRad, uVDepth;
    attribute vec4 aSeed;
    varying vec2 vUv;
    varying float vFade, vSide;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      vSide = step(0.5, aSeed.w);
      float side = vSide > 0.5 ? 1.0 : -1.0;
      float spinSign = -side;
      float h = fract(aSeed.x + uTime * (0.45 + 0.45 * aSeed.y));
      float a = aSeed.z * 6.2831853 + uTime * 6.5 * spinSign + h * 7.0 * spinSign;
      float r = uVRad * mix(0.28, 1.15, h) * (0.75 + 0.35 * aSeed.y);
      vec3 p = vec3(side * uSep * 0.5 + cos(a) * r, 0.1 + h * uVDepth, sin(a) * r);
      vec3 vel = vec3(-sin(a) * spinSign, 0.45, cos(a) * spinSign);
      vFade = sin(h * 3.14159265) * smoothstep(0.02, 0.18, uPhase);
      float sz = 0.055 + 0.065 * aSeed.y;
      gl_Position = projectionMatrix * streakMV(p, vel, position.xy, sz * 0.55, sz * 4.2);
    }
  `,
  fragment:`
    uniform vec3 uLeftColor, uRightColor;
    uniform float uEnv, uIntensity;
    varying vec2 vUv;
    varying float vFade, vSide;
    void main(){
      vec2 d = (vUv - 0.5) * 2.0;
      float m = exp(-dot(d, d) * 3.6);
      vec3 base = mix(uLeftColor, uRightColor, vSide);
      vec3 col = mix(base, vec3(0.98, 0.99, 1.0) * 1.4, m * 0.55);
      gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
    }
  `
}

// 38. blk-twin-vortex
defineBlock({
  ...blockMeta('blk-twin-vortex'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const sep=params.separation??3.6
    const vRad=params.vortexRadius??1.85
    const vDepth=params.vortexDepth??3.4
    const leftHex=params.leftColor||'#3888ff'
    const rightHex=params.rightColor||'#36f0b0'
    const segX=Math.max(12,Math.round(32*ctx.lodFactor))
    const segY=Math.max(6,Math.round(14*ctx.lodFactor))

    const uniforms={
      ...paletteUniforms(ctx),
      uSep:{value:sep},
      uVRad:{value:vRad},
      uVDepth:{value:vDepth},
      uLeftColor:{value:new T.Color(leftHex)},
      uRightColor:{value:new T.Color(rightHex)}
    }
    uniforms.uIntensity.value=params.intensity??1.9

    const holder=new T.Group()
    holder.rotation.y=(params.yaw??0)*DEG
    tracker.add(holder)

    const outerGeo=new T.CylinderGeometry(1.0,0.22,1.0,segX,segY,true).translate(0,0.5,0)
    const innerGeo=new T.CylinderGeometry(0.56,0.10,1.0,segX,segY,true).translate(0,0.5,0)
    const discGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)

    for(const side of [-1,1]){
      const spinSign=side<0?1:-1
      const xOff=side*sep*0.5
      const colExpr=side<0?'uLeftColor':'uRightColor'
      const tag=side<0?'left':'right'

      const outerMat=makeBlockMaterial(ctx,{
        uniforms,
        ...outerShader(spinSign,xOff,colExpr)
      })
      tracker.mesh(`twin-vortex-outer-${tag}`,outerGeo,outerMat,4,holder)

      const innerMat=makeBlockMaterial(ctx,{
        uniforms,
        ...innerShader(spinSign,xOff,colExpr)
      })
      tracker.mesh(`twin-vortex-inner-${tag}`,innerGeo,innerMat,5,holder)

      const ringMat=makeBlockMaterial(ctx,{
        uniforms,
        ...ringShader(spinSign,xOff,colExpr)
      })
      tracker.mesh(`twin-vortex-base-${tag}`,discGeo,ringMat,3,holder)
    }

    // Flying debris-streak wisps around both cyclones
    const wispCount=Math.max(8,Math.round(56*ctx.lodFactor))
    const wSeeds=ctx.geo.seededArray(wispCount,4,ctx.jumpRng(389))
    const wGeo=ctx.geo.instancedPlane({count:wispCount,attributes:{aSeed:[wSeeds,4]}})
    const wMat=makeBlockMaterial(ctx,{
      uniforms,
      ...wispsShader
    })
    tracker.mesh('twin-vortex-wisps',wGeo,wMat,6,holder)

    const yAxis=new T.Vector3(0,1,0)
    const vLeft=new T.Vector3(),vRight=new T.Vector3()
    const emitLeft=createLocalLight(ctx,leftHex,10),emitRight=createLocalLight(ctx,rightHex,10)

    return {
      update(t){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const lHex=params.leftColor||leftHex
        const rHex=params.rightColor||rightHex
        uniforms.uLeftColor.value.set(lHex)
        uniforms.uRightColor.value.set(rHex)

        if(st.env>0.02){
          const yawRad=(params.yaw??0)*DEG
          vLeft.set(-sep*0.5,vDepth*0.48,0).applyAxisAngle(yAxis,yawRad)
          vRight.set(sep*0.5,vDepth*0.48,0).applyAxisAngle(yAxis,yawRad)
          emitLeft(vLeft,5.0*st.env,lHex)
          emitRight(vRight,5.0*st.env,rHex)
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
