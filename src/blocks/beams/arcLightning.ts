import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {
  BILLBOARD_VERT_PREFIX,DEG,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,
  paletteUniforms,resolvePoint,timeState,toLocalVec
} from '../shared.js'

const boltShader={
  vertex:`
    uniform vec3 uFrom, uTo;
    uniform float uJagged, uWidth, uStep, uSeed;
    attribute vec4 aSeed;
    varying vec2 vUv;
    varying float vBranch;
    void main(){
      vUv = uv;
      // Bolt index 0 is main trunk; others branch off mid-way
      float trunkFlag = step(0.15, aSeed.w);
      vBranch = trunkFlag;
      float u = position.x + 0.5;
      vec3 baseFrom = mix(uFrom, mix(uFrom, uTo, 0.2 + 0.5 * aSeed.x), trunkFlag);
      vec3 branchEnd = mix(uFrom, uTo, 0.55 + 0.45 * aSeed.y) + vec3((aSeed.z - 0.5) * 2.4, -0.3, (aSeed.w - 0.5) * 2.4);
      vec3 baseTo = mix(uTo, branchEnd, trunkFlag);
      vec3 axis = baseTo - baseFrom;
      float len = max(0.1, length(axis));
      vec3 dir = axis / len;
      vec3 side = normalize(cross(dir, abs(dir.y) > 0.92 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0)));
      vec3 up = cross(side, dir);
      float pin = sin(u * 3.14159265);
      float jx = (hash(vec2(floor(u * 14.0), uStep + aSeed.x * 31.0 + uSeed)) - 0.5) * 2.0;
      float jy = (hash(vec2(floor(u * 14.0) + 19.0, uStep + aSeed.y * 27.0 + uSeed)) - 0.5) * 2.0;
      float amp = uJagged * pin * (trunkFlag > 0.5 ? 0.65 : 1.0);
      vec3 center = mix(baseFrom, baseTo, u) + side * (jx * amp) + up * (jy * amp);
      float w = uWidth * 1.25 * (trunkFlag > 0.5 ? 0.6 : 1.0) * (1.0 - 0.35 * u * trunkFlag);
      vec4 mv = modelViewMatrix * vec4(center, 1.0);
      vec3 vDir = (modelViewMatrix * vec4(dir, 0.0)).xyz;
      vec2 n2 = length(vDir.xy) > 1e-4 ? normalize(vec2(-vDir.y, vDir.x)) : vec2(1.0, 0.0);
      mv.xy += n2 * (position.y * w);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uEnv, uIntensity, uLook;
    varying vec2 vUv;
    varying float vBranch;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float d = abs(vUv.y - 0.5) * 2.0;
      float core = exp(-d * d * 13.0);
      float corona = exp(-d * 2.35) * 0.85;
      float dim = mix(1.0, 0.72, vBranch);
      vec3 col = mix(rampPalette(sat(core + 0.3), uShadow, uMid, uHigh), vec3(1.0, 0.99, 1.0) * 1.5, sat(core * 0.88));
      gl_FragColor = vec4(col * uIntensity * dim, sat((core * 1.15 + corona) * dim * uEnv));
    }
  `
}

const flareShader={
  vertex:`
    uniform vec3 uTo;
    uniform float uWidth;
    varying vec2 vUv;
    ${BILLBOARD_VERT_PREFIX}
    void main(){
      vUv = uv;
      float sz = uWidth * 5.2;
      gl_Position = projectionMatrix * billboardMV(uTo, position.xy * sz);
    }
  `,
  fragment:`
    uniform vec3 uShadow, uMid, uHigh;
    uniform float uEnv, uIntensity, uLook;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      float g = exp(-r * r * 5.5);
      vec3 col = mix(rampPalette(g, uShadow, uMid, uHigh), vec3(1.0, 0.99, 1.0) * 1.4, g * 0.7);
      gl_FragColor = vec4(col * uIntensity, sat(g * uEnv));
    }
  `
}

// 7. blk-arc-lightning
defineBlock({
  ...blockMeta('blk-arc-lightning'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const segX=Math.max(12,Math.round(36*ctx.lodFactor))
    const branches=Math.max(0,Math.round(params.branches*ctx.lodFactor))
    const totalBolts=1+branches
    const seeds=ctx.geo.seededArray(totalBolts,4,ctx.jumpRng(83))
    const boltGeo=ctx.geo.instancedPlane({width:1,height:1,segX,segY:1,count:totalBolts,attributes:{aSeed:[seeds,4]}})

    const uniforms={
      ...paletteUniforms(ctx),
      uFrom:{value:new T.Vector3(0,2.6,0)},
      uTo:{value:new T.Vector3(0,0.1,0)},
      uJagged:{value:params.jaggedness},
      uWidth:{value:params.width},
      uStep:{value:0}
    }
    uniforms.uIntensity.value=params.intensity

    const boltMat=makeBlockMaterial(ctx,{
      uniforms,
      ...boltShader
    })
    tracker.mesh('arc-bolts',boltGeo,boltMat,6)

    // Endpoint corona flare
    const flareGeo=new T.PlaneGeometry(2,2)
    const flareMat=makeBlockMaterial(ctx,{
      uniforms,
      ...flareShader
    })
    tracker.mesh('arc-corona',flareGeo,flareMat,7)

    const lightHex='#'+new T.Color(ctx.palette[2]).getHexString()
    const vFromWorld=new T.Vector3(),vToWorld=new T.Vector3(),vDir=new T.Vector3()

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'once')
        uniforms.uTime.value=st.t;uniforms.uPhase.value=st.p;uniforms.uEnv.value=st.env
        uniforms.uStep.value=Math.floor(st.t*params.flickerHz)
        const tRef=extra.tScene??st.t
        const fPt=resolvePoint(ctx,params.from,tRef,null)
        const tPt=resolvePoint(ctx,params.to,tRef,null)
        if(fPt&&tPt){
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.set(tPt[0],tPt[1],tPt[2])
        }else if(fPt&&!tPt){
          const yaw=(params.yaw??0)*DEG,pitch=(params.pitch??-25)*DEG
          vDir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize()
          vFromWorld.set(fPt[0],fPt[1],fPt[2])
          vToWorld.copy(vFromWorld).addScaledVector(vDir,params.length)
        }else{
          vFromWorld.set(0,0.4+params.length*0.45,0)
          vToWorld.set(0,0.1,0)
        }
        toLocalVec(ctx.group,vFromWorld,uniforms.uFrom.value)
        toLocalVec(ctx.group,vToWorld,uniforms.uTo.value)
        const strobe=0.65+0.35*Math.sin(uniforms.uStep.value*13.7)
        if(st.env>0.02){
          ctx.emitLight({
            color:lightHex,
            position:[vToWorld.x,vToWorld.y+0.4,vToWorld.z],
            intensity:6.0*st.env*strobe,
            distance:10
          })
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
