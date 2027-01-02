import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock,fieldProbe} from '../../core/blocks.js'
import {
  PALETTE_COLOR_FRAG,blockMeta,clamp,createTracker,createLocalLight,lerp,
  makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from '../shared.js'

const TAU=Math.PI*2

const webShader={
  vertex:`
    varying vec2 vXZ;
    void main(){
      vXZ=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uRadius,uClear,uPulseRate,uGrowth,uSeed;
    varying vec2 vXZ;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float r=length(vXZ);
      float maxR=uRadius*uGrowth;
      if(r>maxR||r<uClear*0.75)discard;
      float clearMask=uClear>0.001?smoothstep(uClear*0.75,uClear*1.15,r):1.0;
      float outerMask=smoothstep(maxR,maxR*0.68,r);
      float a=atan(vXZ.y,vXZ.x);
      float warp=fbm(vXZ*1.85+uSeed);
      // Multi-order branching dendritic hyphae filaments with deep forest contrast
      float branch1=pow(abs(cos(a*4.0+r*1.9+(warp-0.5)*3.4)),14.0);
      float branch2=pow(abs(cos(a*9.0-r*2.8+(warp-0.5)*5.0)),18.0)*smoothstep(0.12,0.55,r/max(0.2,uRadius));
      float fine=pow(abs(cos(a*18.0+warp*7.0)),22.0)*0.45;
      float hyphae=sat(branch1+branch2*0.85+fine);
      // Heartbeat bioluminescent nutrient pulse traveling outward along roots
      float beat=0.52+0.48*sin(r*4.2-uTime*uPulseRate*3.6);
      float softGlow=exp(-r*1.55)*0.10*(uClear>0.01?clearMask:1.0);
      float lum=(hyphae*(0.42+0.62*beat)+softGlow)*clearMask*outerMask;
      float alpha=sat(lum*uEnv*0.88);
      if(alpha<0.01)discard;
      vec3 col=rampPalette(sat(0.18+hyphae*0.48+beat*0.28),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*0.64,alpha);
    }
  `
}

const rootShader={
  vertex:`
    varying vec2 vUv;
    void main(){
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uPulseRate,uGrowth;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      if(vUv.x>uGrowth)discard;
      float tipFade=smoothstep(uGrowth,max(0.0,uGrowth-0.18),vUv.x);
      float pulse=0.5+0.5*sin(vUv.x*9.0-uTime*uPulseRate*3.8);
      vec3 col=rampPalette(sat(0.3+0.65*pulse),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*(0.8+0.9*pulse),sat(tipFade*uEnv*0.88));
    }
  `
}

const chaliceShader={
  vertex:`
    varying vec3 vN;
    varying vec3 vV;
    varying vec3 vLocal;
    void main(){
      vLocal=position;
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0);
      vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
      vV=normalize(-mv.xyz);
      gl_Position=projectionMatrix*mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uPulseRate;
    varying vec3 vN;
    varying vec3 vV;
    varying vec3 vLocal;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float ndv=sat(abs(dot(normalize(vN),normalize(vV))));
      float fres=pow(1.0-ndv,1.85);
      float capZone=smoothstep(0.32,0.54,vLocal.y);
      float a=atan(vLocal.z,vLocal.x);
      float gills=abs(cos(a*14.0))*capZone;
      float breath=0.74+0.26*sin(uTime*uPulseRate*3.2-vLocal.y*4.0);
      vec3 capCol=rampPalette(sat(0.24+capZone*0.38+fres*0.35),uShadow,uMid,uHigh);
      vec3 gillWarm=mix(uMid,vec3(1.0,0.78,0.36),0.65);
      vec3 col=mix(capCol,gillWarm,gills*0.58);
      float lum=(0.42+0.78*fres+0.42*gills)*breath;
      float alpha=sat((0.54+0.42*fres)*uEnv);
      gl_FragColor=vec4(col*uIntensity*lum,alpha);
    }
  `
}

const sporeShader={
  vertex:`
    varying float vBell;
    varying vec3 vN;
    varying vec3 vV;
    uniform float uTime,uPulseRate;
    void main(){
      vBell=smoothstep(-0.08,0.05,position.y);
      vec3 p=position;
      float swim=sin(uTime*uPulseRate*4.5+instanceMatrix[3][1]*5.0);
      p.xz*=1.0+0.22*(1.0-vBell)*swim;
      p.y+=0.015*vBell*swim;
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.0);
      vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
      vV=normalize(-mv.xyz);
      gl_Position=projectionMatrix*mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook;
    varying float vBell;
    varying vec3 vN;
    varying vec3 vV;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float fres=pow(1.0-sat(abs(dot(normalize(vN),normalize(vV)))),1.6);
      vec3 col=rampPalette(sat(0.45+0.45*vBell+0.25*fres),uShadow,uMid,uHigh);
      float alpha=sat((0.35+0.62*fres)*uEnv);
      gl_FragColor=vec4(col*uIntensity*(1.1+0.9*fres),alpha);
    }
  `
}

function buildChaliceGeometry(T,lod){
  const prof=[]
  const segs=lod>=2?14:26
  // Slender stem flaring into a delicate ribbed parasol chalice cup
  const pts=[
    [0.022,0.0],[0.020,0.14],[0.018,0.28],[0.024,0.38],
    [0.065,0.44],[0.135,0.49],[0.205,0.53],[0.245,0.545],
    [0.215,0.555],[0.110,0.525],[0.030,0.48],[0.0,0.465]
  ]
  for(const [r,y] of pts)prof.push(new T.Vector2(r,y))
  const geo=new T.LatheGeometry(prof,segs)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const a=Math.atan2(z,x)
    const cupMask=smoothstep(0.36,0.54,y)
    // Gentle stem S-bend + scalloped bioluminescent gill rim
    const bend=0.035*Math.sin(y*4.5)
    const scallop=1+0.08*cupMask*Math.cos(a*7)
    pos.setXYZ(i,x*scallop+bend,y+0.012*cupMask*Math.sin(a*7),z*scallop)
  }
  geo.computeVertexNormals()
  return geo
}

defineBlock({
  ...blockMeta('blk-mycelium-bloom'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const rad=params.radius??2.1
    const capCount=Math.max(3,Math.min(20,Math.round((params.capCount??9)*(ctx.lod>=2?0.6:1))))
    const sporeCount=Math.max(8,Math.round((params.sporeCount??36)*ctx.lodFactor))
    const pulseRate=params.pulseRate??1.25
    const clearCenter=clamp(params.clearCenter??0.0,0,Math.max(0,rad*0.7))
    const intensity=params.intensity??1.65
    const playback=ctx.loop===false?'once':'loop'

    const uniforms={
      ...paletteUniforms(ctx),
      uRadius:{value:rad},
      uClear:{value:clearCenter},
      uPulseRate:{value:pulseRate},
      uGrowth:{value:1}
    }
    uniforms.uIntensity.value=intensity

    // 1. Branching ground hyphae web disc
    const webGeo=new T.PlaneGeometry(rad*2.2,rad*2.2,1,1).rotateX(-Math.PI*0.5)
    webGeo.translate(0,0.018,0)
    const webMat=makeBlockMaterial(ctx,{uniforms,...webShader})
    tracker.mesh('mycelium-hyphae-web',webGeo,webMat,2)

    // 2. Sculpted 3D root tendrils hugging the earth
    const rootCount=ctx.lod>=2?4:7
    const rng=ctx.jumpRng(4401)
    const rootMat=makeBlockMaterial(ctx,{uniforms,...rootShader})
    const startR=Math.max(0.06,clearCenter*0.95)
    for(let i=0;i<rootCount;i++){
      const baseA=(i/rootCount)*TAU+rng()*0.35
      const pts=[]
      const segs=ctx.lod>=2?8:14
      for(let s=0;s<=segs;s++){
        const q=s/segs
        const rr=lerp(startR,rad*(0.78+0.2*rng()),q)
        const wig=baseA+0.28*Math.sin(q*5.2+i*1.7)
        const archY=0.014+0.032*Math.sin(q*Math.PI*2.0)*Math.max(0,1-q*0.6)
        pts.push(new T.Vector3(Math.cos(wig)*rr,archY,Math.sin(wig)*rr))
      }
      const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),segs*2,0.018,ctx.lod>=2?4:6,false)
      tracker.mesh('mycelium-root-'+i,tube,rootMat,3)
    }

    // 3. Translucent bioluminescent chalice mushrooms
    const chaliceGeo=buildChaliceGeometry(T,ctx.lod)
    const chaliceMat=makeBlockMaterial(ctx,{uniforms,blending:T.NormalBlending,...chaliceShader})
    const chalices=tracker.instances('mycelium-chalices',chaliceGeo,chaliceMat,capCount,5)

    const minCapR=clearCenter>0.01?Math.max(clearCenter+0.12,rad*0.32):0.0
    const capSpecs=Array.from({length:capCount},(_,i)=>{
      const hero=i===0&&clearCenter<=0.01
      const ang=(i/Math.max(1,capCount-(clearCenter<=0.01?1:0)))*TAU+rng()*0.42
      const dist=hero?0.04:lerp(minCapR,rad*0.82,0.18+0.82*((i*0.618034)%1))
      return {
        x:Math.cos(ang)*dist,
        z:Math.sin(ang)*dist,
        yaw:rng()*TAU,
        tilt:(rng()-0.5)*0.22,
        scale:(hero?1.32:0.58+0.62*rng())*Math.min(1.35,0.55+rad*0.32),
        delay:hero?0.02:0.06+0.28*(dist/Math.max(0.2,rad)),
        phase:rng()*TAU
      }
    })

    // 4. Floating medusa-jellyfish spores with vertex-animated tendrils
    const sporeGeo=new T.SphereGeometry(0.055,ctx.lod>=2?7:12,ctx.lod>=2?6:10)
    const sPos=sporeGeo.attributes.position
    for(let i=0;i<sPos.count;i++){
      const x=sPos.getX(i),y=sPos.getY(i),z=sPos.getZ(i)
      // Flatten lower hemisphere into a medusa bell skirt
      sPos.setXYZ(i,x*(y<0?1.25:1.0),y<0?y*1.65:y*0.95,z*(y<0?1.25:1.0))
    }
    sporeGeo.computeVertexNormals()
    const sporeMat=makeBlockMaterial(ctx,{uniforms,...sporeShader})
    const spores=tracker.instances('mycelium-medusa-spores',sporeGeo,sporeMat,sporeCount,6)

    const sporeSpecs=Array.from({length:sporeCount},(_,i)=>{
      const host=capSpecs[i%capSpecs.length]
      return {
        ox:host.x+(rng()-0.5)*0.24,
        oz:host.z+(rng()-0.5)*0.24,
        baseY:0.28*host.scale,
        rise:0.85+1.45*rng(),
        phase:rng(),
        swirlR:0.08+0.24*rng(),
        swirlHz:0.8+1.4*rng(),
        size:0.65+0.75*rng()
      }
    })

    const dummy=new T.Object3D()
    const vLight=new T.Vector3()
    const emitLight=createLocalLight(ctx,'#'+new T.Color(ctx.palette[1]).lerp(new T.Color(ctx.palette[2]),0.5).getHexString(),Math.max(6,rad*3.8))

    let lastCaps,lastSpores,lastX,lastZ
    const sample=fieldProbe(ctx,0.6)
    function updateCaps(st){
      if(st.t===lastCaps)return
      lastCaps=st.t
      // Update breathing bioluminescent chalices
      for(let i=0;i<capCount;i++){
        const c=capSpecs[i]
        const sprout=playback==='loop'?1:smoothstep(c.delay,c.delay+0.24,st.p)
        const localBreath=1+0.07*Math.sin(st.t*pulseRate*3.2+c.phase)
        const sc=c.scale*sprout*st.env
        dummy.position.set(c.x,0,c.z)
        dummy.rotation.set(c.tilt,c.yaw,0.05*Math.sin(st.t*1.4+c.phase))
        dummy.scale.set(sc*localBreath,Math.max(0.0001,sc*(2-localBreath)),sc*localBreath)
        dummy.updateMatrix()
        chalices.setMatrixAt(i,dummy.matrix)
      }
      chalices.instanceMatrix.needsUpdate=true
    }

    function updateSpores(st,growth,wx,wz){
      if(st.t===lastSpores&&wx===lastX&&wz===lastZ)return
      lastSpores=st.t;lastX=wx;lastZ=wz
      for(let i=0;i<sporeCount;i++){
        const sp=sporeSpecs[i]
        const cycle=(st.t*0.22*pulseRate+sp.phase)%1
        const lifeEnv=Math.sin(cycle*Math.PI)*growth*st.env
        const ang=cycle*TAU*sp.swirlHz+sp.phase*TAU
        const x=sp.ox+Math.cos(ang)*sp.swirlR+wx*cycle*sp.rise
        const y=sp.baseY+cycle*sp.rise
        const z=sp.oz+Math.sin(ang)*sp.swirlR+wz*cycle*sp.rise
        dummy.position.set(x,y,z)
        dummy.rotation.set(0.15*Math.sin(ang),ang,0.15*Math.cos(ang))
        const sc=Math.max(0.0001,sp.size*lifeEnv*Math.min(0.76,0.34+rad*0.16))
        dummy.scale.setScalar(sc)
        dummy.updateMatrix()
        spores.setMatrixAt(i,dummy.matrix)
      }
      spores.instanceMatrix.needsUpdate=true
    }

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,playback)
        const growth=playback==='loop'?1:smoothstep(0,0.28,st.p)
        const breath=0.5+0.5*Math.sin(st.t*pulseRate*3.2)

        uniforms.uTime.value=st.t
        uniforms.uPhase.value=st.p
        uniforms.uEnv.value=st.env
        uniforms.uRadius.value=rad
        uniforms.uClear.value=clearCenter
        uniforms.uPulseRate.value=pulseRate
        uniforms.uGrowth.value=growth
        uniforms.uIntensity.value=intensity

        updateCaps(st)

        // Sample ambient wind field for drifting medusa spores
        const field=sample()
        const wx=(extra.wx??field?.wind?.[0]??0)*0.16
        const wz=(extra.wz??field?.wind?.[1]??0)*0.16

        updateSpores(st,growth,wx,wz)

        if(extra.mist){
          extra.mist.wave(ctx.group,rad*growth*0.95,(0.32+0.26*breath)*st.env)
        }
        if(st.env>0.02){
          emitLight(vLight.set(0,0.45,0),(1.4+1.3*breath)*growth*st.env)
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
