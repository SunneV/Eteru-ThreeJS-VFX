import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {contactField} from '../contactField.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,clamp,createTracker,makeBlockMaterial,
  paletteUniforms,resolvePoint,smoothstep,timeState,toLocalVec
} from '../shared.js'

const beamShader=(side)=>({
  vertex:`
    uniform float uTime, uPhase, uClashX, uSpan, uBeamR;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    void main(){
      vUv = uv;
      float startX = ${side<0?'-uSpan * 0.5':'uSpan * 0.5'};
      float len = abs(uClashX - startX);
      float midX = (startX + uClashX) * 0.5;
      float x = midX + position.x * len;
      // Grow both cylinders from the exact socket instead of an open rim.
      float nozzle = smoothstep(0.0, 0.24 * len, abs(x - startX));
      float r = uBeamR * nozzle * (1.0 + 0.16 * sin(uv.y * 16.0 - uTime * 14.0));
      vec3 p = vec3(x, position.y * r, position.z * r);
      vNorm = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh, uLeftColor, uRightColor;
    uniform float uTime, uEnv, uIntensity, uLook;
    varying vec2 vUv;
    varying vec3 vNorm, vView;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float fres = abs(dot(normalize(vNorm), normalize(vView)));
      float n = fbm(vec2(vUv.x * 4.0, vUv.y * 10.0 - uTime * 11.0 * ${side<0?'1.0':'-1.0'}));
      float shock = pow(0.5 + 0.5 * sin(vUv.y * 20.0 - uTime * 22.0 * ${side<0?'1.0':'-1.0'}), 3.0);
      float core = exp(-pow(1.0 - sat(fres), 2.0) * 10.0);
      vec3 sideCol = ${side<0?'uLeftColor':'uRightColor'};
      vec3 hotCore = ${side<0?'vec3(1.0, 0.92, 0.66)':'mix(vec3(0.68, 0.92, 1.0), vec3(0.72, 0.56, 1.0), 0.38)'};
      vec3 col = mix(sideCol, hotCore, sat(pow(sat(fres), 4.0) * 0.8 + n * 0.08 + shock * 0.12)) + vec3(1.0, 0.98, 0.94) * core * 0.12;
      gl_FragColor = vec4(col * uIntensity, sat((0.42 + 0.48 * fres + 0.22 * shock) * uEnv));
    }
  `
})

const helixShader=(side)=>({
  vertex:`
    uniform float uTime, uClashX, uSpan, uBeamR;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float startX = ${side<0?'-uSpan * 0.5':'uSpan * 0.5'};
      float along = clamp(position.x, 0.0, 1.0);
      float xPos = mix(startX, uClashX, along);
      float spin = uTime * 7.5 * ${side<0?'1.0':'-1.0'};
      float c = cos(spin), s = sin(spin);
      float r = uBeamR * 1.65 * smoothstep(0.0, 0.24, along);
      vec2 yz = vec2(position.y * c - position.z * s, position.y * s + position.z * c) * r;
      vec3 p = vec3(xPos, yz.x, yz.y);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uLeftColor, uRightColor, uHigh;
    uniform float uTime, uEnv, uIntensity;
    varying vec2 vUv;
    void main(){
      float streak = smoothstep(0.15, 0.9, sin(vUv.x * 18.0 - uTime * 14.0) * 0.5 + 0.5);
      vec3 base = ${side<0?'uLeftColor':'uRightColor'};
      vec3 col = mix(base, vec3(1.0, 0.98, 0.95), streak * 0.65);
      gl_FragColor = vec4(col * uIntensity, sat((0.22 + 0.30 * streak) * uEnv));
    }
  `
})

const novaShader={
  vertex:`
    uniform float uPhase, uClashX, uSphereR;
    varying vec2 vUv;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      float climax = 1.0 + 1.45 * smoothstep(0.52, 0.84, uPhase);
      float r = uSphereR * 2.8 * climax;
      gl_Position = projectionMatrix * billboardMV(vec3(uClashX, 0.0, 0.0), position.xy * r);
    }
  `,
  fragment:`
    uniform vec3 uLeftColor, uRightColor, uHigh;
    uniform float uTime, uPhase, uEnv, uIntensity;
    varying vec2 vUv;
    void main(){
      vec2 d = (vUv - 0.5) * 2.0;
      float r = length(d);
      float a = atan(d.y, d.x) + uTime * 1.8;
      float rays = pow(abs(cos(a * 6.0)), 12.0) * exp(-r * 2.2) + pow(abs(cos(a * 3.0 + 0.5)), 18.0) * exp(-r * 1.7);
      float core = exp(-r * r * 9.0);
      vec3 sideTint = mix(uLeftColor, uRightColor, smoothstep(-0.35, 0.35, d.x));
      vec3 col = mix(sideTint, vec3(1.0, 0.99, 0.95), sat(core * 0.85 + rays * 0.45));
      float climaxBoost = 0.19 + 0.47 * smoothstep(0.64, 0.9, uPhase);
      gl_FragColor = vec4(col * uIntensity * climaxBoost, sat((rays * 0.58 + core*0.68) * uEnv)*(1.-smoothstep(0.72,1.,r)));
    }
  `
}

const discShader={
  vertex:`
    uniform float uPhase, uClashX, uSphereR;
    varying vec2 vUv;
    void main(){
      vUv = uv;
      float r = uSphereR * (1.9 + 1.6 * smoothstep(0.4, 0.9, uPhase));
      vec3 p = vec3(uClashX, 0.0, 0.0) + position * r;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uTime, uEnv, uIntensity, uLook;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 d = (vUv - 0.5) * 2.0;
      float r = length(d);
      float a = atan(d.y, d.x) + uTime * 4.5;
      float ring = exp(-pow((r - 0.68) * 9.0, 2.0)) * (0.7 + 0.3 * sin(a * 10.0));
      float ray = pow(abs(cos(a * 6.0)), 6.0) * exp(-r * 2.2);
      vec3 col = rampPalette(sat(ring + ray * 0.5), uShadow, uMid, uHigh);
      gl_FragColor = vec4(col * uIntensity, sat((ring + ray * 0.75) * uEnv));
    }
  `
}

const sparkShader={
  vertex:`
    uniform float uTime, uClashX, uSphereR;
    attribute vec4 aSeed;
    varying vec2 vUv;
    varying float vFade;
    varying float vSide;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      vSide = aSeed.w;
      float a = aSeed.x * 6.2831853;
      float life = fract(aSeed.y + uTime * (1.2 + aSeed.z));
      float r = uSphereR * (0.6 + life * 2.8);
      vec3 dir = vec3((aSeed.w - 0.5) * 0.9, cos(a), sin(a));
      vec3 p = vec3(uClashX, 0.0, 0.0) + dir * r;
      vFade = 1.0 - life;
      float sz = 0.05 + 0.06 * aSeed.z;
      gl_Position = projectionMatrix * streakMV(p, dir, position.xy, sz * 0.6, sz * 3.8);
    }
  `,
  fragment:`
    uniform vec3 uLeftColor, uRightColor, uHigh;
    uniform float uEnv, uIntensity;
    varying vec2 vUv;
    varying float vFade;
    varying float vSide;
    void main(){
      vec2 d = (vUv - 0.5) * 2.0;
      float m = exp(-dot(d, d) * 3.6);
      vec3 col = mix(mix(uLeftColor, uRightColor, step(0.5, vSide)), vec3(1.0, 0.99, 0.95), vFade * 0.65);
      gl_FragColor = vec4(col * uIntensity, sat(m * vFade * uEnv));
    }
  `
}

// 6. blk-beam-clash
defineBlock({
  ...blockMeta('blk-beam-clash'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segs=Math.max(10,Math.round(24*ctx.lodFactor))
    const leftColorHex=params.leftColor||'#ff9828'
    const rightColorHex=params.rightColor||'#2cc6ff'
    const uniforms={
      ...paletteUniforms(ctx),
      uClashX:{value:0},
      uSpan:{value:params.span},
      uBeamR:{value:params.beamRadius},
      uSphereR:{value:params.sphereRadius},
      uLeftColor:{value:new T.Color(leftColorHex)},
      uRightColor:{value:new T.Color(rightColorHex)}
    }
    uniforms.uIntensity.value=params.intensity

    const holder=new T.Group()
    holder.position.set(0,1.2,0)
    tracker.add(holder)

    // Left beam (-span/2 -> clashX) & Right beam (+span/2 -> clashX) in holder local space (centered at Y=0)
    const cylGeo=new T.CylinderGeometry(1,1,1,segs,8,true).rotateZ(Math.PI*0.5)
    const beamMat=side=>makeBlockMaterial(ctx,{
      uniforms,side:T.FrontSide,blending:T.NormalBlending,
      ...beamShader(side)
    })
    tracker.mesh('clash-beam-left',cylGeo,beamMat(-1),4,holder)
    tracker.mesh('clash-beam-right',cylGeo,beamMat(1),4,holder)

    // Twisting dual outer helices around BOTH beams
    const helicesPerSide=ctx.lod>=3||params.sphereRadius<0.45?1:2
    const hSteps=Math.max(18,Math.round(48*ctx.lodFactor))
    const hRadSegs=Math.max(4,Math.round(6*ctx.lodFactor))
    for(const side of [-1,1]){
      const hMat=makeBlockMaterial(ctx,{
        uniforms,
        ...helixShader(side)
      })
      for(let h=0;h<helicesPerSide;h++){
        const baseA=(h/helicesPerSide)*Math.PI*2+(side>0?Math.PI*0.5:0)
        const pts=[]
        for(let i=0;i<=hSteps;i++){
          const f=i/hSteps
          const a=baseA+f*Math.PI*5*side
          pts.push(new T.Vector3(f,Math.cos(a),Math.sin(a)))
        }
        const curve=new T.CatmullRomCurve3(pts)
        const hGeo=new T.TubeGeometry(curve,hSteps,0.03,hRadSegs,false)
        tracker.mesh(`clash-helix-${side<0?'L':'R'}-${h}`,hGeo,hMat,5,holder)
      }
    }

    const reaction=contactField(ctx,tracker,holder,{left:uniforms.uLeftColor,right:uniforms.uRightColor})

    // Supernova flare rays at struggle point
    const novaGeo=new T.PlaneGeometry(2,2)
    const novaMat=makeBlockMaterial(ctx,{
      uniforms,
      ...novaShader
    })
    tracker.mesh('clash-supernova',novaGeo,novaMat,7,holder)

    // Shockwave collision disc perpendicular to local X
    const discGeo=new T.PlaneGeometry(2,2).rotateY(Math.PI*0.5)
    const discMat=makeBlockMaterial(ctx,{
      uniforms,
      ...discShader
    })
    tracker.mesh('clash-disc',discGeo,discMat,6,holder)

    const sparkCount=Math.max(8,Math.round(52*ctx.lodFactor))
    const seeds=ctx.geo.seededArray(sparkCount,4,ctx.jumpRng(71))
    const spGeo=ctx.geo.instancedPlane({count:sparkCount,attributes:{aSeed:[seeds,4]}})
    const spMat=makeBlockMaterial(ctx,{
      uniforms,
      ...sparkShader
    })
    tracker.mesh('clash-sparks',spGeo,spMat,7,holder)

    const clashLightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vFromWorld=new T.Vector3(),vToWorld=new T.Vector3()
    const vFromLocal=new T.Vector3(),vToLocal=new T.Vector3(),vMidLocal=new T.Vector3(),vDir=new T.Vector3()
    const vClashWorld=new T.Vector3(),vX=new T.Vector3(1,0,0),quat=new T.Quaternion()

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        const lHex=params.leftColor||leftColorHex
        const rHex=params.rightColor||rightColorHex
        uniforms.uLeftColor.value.set(lHex)
        uniforms.uRightColor.value.set(rHex)

        const tRef=extra.tScene??st.t
        const fPt=resolvePoint(ctx,params.from,tRef,null)
        const tPt=resolvePoint(ctx,params.to,tRef,null)
        let activeSpan=params.span
        if(fPt&&tPt){
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.set(tPt[0],tPt[1],tPt[2])
          toLocalVec(ctx.group,vFromWorld,vFromLocal)
          toLocalVec(ctx.group,vToWorld,vToLocal)
          vDir.subVectors(vToLocal,vFromLocal)
          activeSpan=Math.max(0.0001,vDir.length())
          vDir.divideScalar(activeSpan)
          vMidLocal.addVectors(vFromLocal,vToLocal).multiplyScalar(0.5)
          quat.setFromUnitVectors(vX,vDir)
          holder.position.copy(vMidLocal)
          holder.quaternion.copy(quat)
          uniforms.uSpan.value=activeSpan
        }else{
          holder.position.set(0,1.2,0)
          holder.quaternion.identity()
          uniforms.uSpan.value=params.span
          vFromWorld.set(-params.span*0.5,1.2,0)
          vToWorld.set(params.span*0.5,1.2,0)
        }

        const osc=Math.sin(st.p*Math.PI*6)*0.06
        const ratio=clamp(params.clashRatio+osc,0.05,0.95)
        const clashX=(ratio-0.5)*activeSpan
        uniforms.uClashX.value=clashX
        reaction(st.t,st.p,Math.min(activeSpan*.31,params.sphereRadius*1.12),st.env).position.x=clashX

        vClashWorld.lerpVectors(vFromWorld,vToWorld,ratio)
        const climax=smoothstep(0.55,0.78,st.p)*(1-smoothstep(0.84,1,st.p))
        const glow=smoothstep(0.05,0.2,st.p)*(1-smoothstep(0.86,1,st.p))*Math.min(1,params.sphereRadius**2)
        if(glow>0.01){
          ctx.emitLight({color:lHex,position:[vFromWorld.x,vFromWorld.y,vFromWorld.z],intensity:(3.2+2.4*climax)*glow,distance:10})
          ctx.emitLight({color:rHex,position:[vToWorld.x,vToWorld.y,vToWorld.z],intensity:(3.2+2.4*climax)*glow,distance:10})
          ctx.emitLight({color:clashLightHex,position:[vClashWorld.x,vClashWorld.y,vClashWorld.z],intensity:(5.0+6.0*climax)*glow,distance:13})
        }
        if(climax>0.01){
          ctx.emitPost({
            whiteout:params.whiteoutPeak*climax,
            bloomSpike:params.bloomPeak*climax,
            exposureBoost:1+0.55*climax
          })
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
