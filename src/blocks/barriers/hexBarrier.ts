import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {contactPattern,planeRotation} from '../contactPlane.js'
import {
  BILLBOARD_VERT_PREFIX,PALETTE_COLOR_FRAG,blockMeta,createTracker,makeBlockMaterial,paletteUniforms,
  smoothstep,timeState
} from '../shared.js'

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
  const geo=ctx.geo.instancedFromOwned(tile,count,{
    aCentre:[centres,2],aContact:[new Float32Array(count*3),3,true]
  })
  const hits=contactPattern(params)
  // Geometry and impact sites are immutable. Preserve the subtraction order
  // at contact boundaries so forward and reverse seeks agree exactly.
  const paths=Array.from({length:count},(_,i)=>hits.map(hit=>{
    const x=(hit.x-centres[i*2])/cell,y=(hit.y-centres[i*2+1])/cell
    const distance=Math.hypot(x,y)
    return {x,y,at:hit.at,delay:Math.max(0,distance-.98)*.018,loss:1.6*Math.max(0,distance-.7)}
  }))
  const contact=geo.attributes.aContact
  let lastPhase
  function update(p){
    if(p===lastPhase)return
    lastPhase=p
    let dirty=false
    for(let i=0;i<count;i++){
      let pulse=0,x=0,y=0
      for(const path of paths[i]){
        const age=p-path.at-path.delay
        if(age<0)continue
        const weight=Math.exp(-18*age-path.loss)
        if(weight>pulse){pulse=weight;x=path.x;y=path.y}
      }
      const j=i*3,buffer=contact.array
      if(buffer[j]===Math.fround(x)&&buffer[j+1]===Math.fround(y)&&buffer[j+2]===Math.fround(pulse))continue
      contact.setXYZ(i,x,y,pulse)
      dirty=true
    }
    if(dirty)contact.needsUpdate=true
  }
  return {geo,cell,update}
}

// A fixed shape selects one surface shader when the block is constructed.
const PANEL_LIGHT=`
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
`
const SHELL_LIGHT=`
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
`

const surfaceShader=(panels)=>({
  vertex:`
    uniform float uTime, uPhase, uRadius, uStress, uBreach, uBreachAt, uCell;
    ${panels?'attribute vec2 aCentre; attribute vec3 aContact;':''}
    varying vec2 vUv;
    varying vec3 vNorm, vView, vLocal;
    ${panels?'varying vec3 vContact;':''}
    void main(){
      vUv = uv;
      vLocal = position;
      float raise = smoothstep(0.0, 0.10, uPhase);
      vec3 p;
      ${panels?`
        vContact = aContact;
        p = position * uCell * (0.6 + 0.4*raise);
        p.xy += aCentre;
        p.z -= uCell * 0.065 * uStress * aContact.z;
      `:`
        float postBreach = uBreach > 0.5 ? smoothstep(uBreachAt, uBreachAt + 0.22, uPhase) : 0.0;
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
    uniform float uTime, uPhase, uEnv, uIntensity, uLook, uStress, uBreach, uBreachAt, uHex, uSeed, uSingle, uImpactAt;
    varying vec2 vUv;
    varying vec3 vNorm, vView, vLocal;
    ${panels?'varying vec3 vContact;':''}
    ${HEX_GLSL}
    ${PALETTE_COLOR_FRAG}
    void main(){
      ${panels?PANEL_LIGHT:SHELL_LIGHT}
    }
  `
})

const shardShader={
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
}

const ringShader={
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
      ...surfaceShader(panels)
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
        ...shardShader
      })
      tracker.mesh('hex-breach-shards',shardGeo,shardMat,6,holder)
    }

    if(!panels){
      const ringGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI*0.5)
    const ringMat=makeBlockMaterial(ctx,{
      uniforms,
      ...ringShader
    })
      tracker.mesh('hex-barrier-ring',ringGeo,ringMat,3,holder)
    }

    return {
      update(t,extra:BlockFrame={}){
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
