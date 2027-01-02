import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {
  PALETTE_COLOR_FRAG,blockMeta,clamp,createShardBase,createTracker,createLocalLight,gaussianPulse,
  lerp,makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from '../shared.js'

const TAU=Math.PI*2

const coreShader={
  vertex:`
    uniform float uTime,uCoreR,uSpikeGain,uSpikeFreq,uCharge,uErupt;
    varying float vSpike;
    varying vec3 vNormV;
    varying vec3 vViewDir;
    varying vec3 vDir;

    float ferroField(vec3 d,float t,float f,vec2 rotation){
      float c=rotation.x,s=rotation.y;
      vec3 r=vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);
      float g1=abs(cos(r.x*f)*cos(r.y*f)*cos(r.z*f));
      vec3 q=vec3(r.x*0.72+r.y*0.69,r.z*0.76-r.x*0.65,r.y*0.71-r.z*0.70);
      float g2=abs(cos(q.x*f+t*1.4)*cos(q.y*f-t*1.1)*cos(q.z*f+0.7));
      float raw=max(g1,g2*0.92);
      return pow(sat((raw-0.12)/0.88),2.15);
    }

    void main(){
      vec3 n=normalize(position);
      vDir=n;
      float f=uSpikeFreq*0.92;
      float angle=uTime*1.15;
      vec2 rotation=vec2(cos(angle),sin(angle));
      float spike=ferroField(n,uTime,f,rotation);
      float amp=uSpikeGain*1.32*uCharge*(1.0-0.58*uErupt);
      // A flat field has no normal perturbation. Preserve the authored
      // finite differences at every nonzero displacement.
      vec3 displacedN=n;
      if(amp!=0.0){
        vec3 t1=normalize(abs(n.y)<0.9?cross(n,vec3(0.0,1.0,0.0)):cross(n,vec3(1.0,0.0,0.0)));
        vec3 t2=cross(n,t1);
        float eps=0.028;
        float s1=ferroField(normalize(n+t1*eps),uTime,f,rotation);
        float s2=ferroField(normalize(n+t2*eps),uTime,f,rotation);
        displacedN-=((s1-spike)*t1+(s2-spike)*t2)*(amp*4.8);
      }
      displacedN=normalize(displacedN);

      vSpike=spike;
      float radius=uCoreR*(1.0-0.22*uErupt)+amp*spike;
      vec3 p=n*radius;
      vec4 mv=modelViewMatrix*vec4(p,1.0);
      vNormV=normalize(normalMatrix*displacedN);
      vViewDir=normalize(-mv.xyz);
      gl_Position=projectionMatrix*mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uCharge,uErupt;
    varying float vSpike;
    varying vec3 vNormV;
    varying vec3 vViewDir;
    varying vec3 vDir;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec3 N=normalize(vNormV);
      vec3 V=normalize(vViewDir);
      float ndv=sat(dot(N,V));
      float fres=pow(1.0-ndv,3.4);
      // Studio metallic reflection bands on glossy jet-black ferrofluid thorns
      vec3 R=reflect(-V,N);
      float specKey=pow(sat(dot(R,normalize(vec3(0.45,0.78,0.42)))),18.0)*0.85;
      float skyBand=pow(sat(0.5+0.5*R.y),4.0)*0.22;
      vec3 obsidian=vec3(0.012,0.014,0.022)+vec3(0.24,0.27,0.34)*(skyBand+specKey)+uMid*fres*0.28;

      // Incandescent molten iron strictly inside the narrow deep crevices between thorns
      float crevice=pow(smoothstep(0.14,0.0,vSpike),1.85);
      float vein=pow(sat(1.0-abs(fbm(vDir.xy*5.2+vec2(uTime*0.7,-uTime*0.5))*2.0-1.0)),7.0)*smoothstep(0.35,0.04,vSpike);
      float magmaHeat=sat((crevice*0.95+vein*0.7)*(0.55+0.75*uCharge+0.65*uErupt));
      vec3 magma=rampPalette(sat(0.38+magmaHeat*0.62),uShadow,uMid,uHigh)*uIntensity*(1.15+1.1*magmaHeat);

      vec3 col=mix(obsidian,magma,smoothstep(0.06,0.58,magmaHeat));
      if(isToon(uLook))col=floor(col*4.0+0.25)/4.0;
      gl_FragColor=vec4(col,sat(uEnv));
    }
  `
}

const fluxShader={
  vertex:`
    varying vec2 vUv;
    void main(){
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uCharge,uErupt;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float pulse=smoothstep(0.35,0.98,0.5+0.5*sin(vUv.x*TAU*3.0-uTime*9.0));
      float fade=(1.0-uErupt*0.85)*uCharge;
      float a=sat(pulse*fade*uEnv*0.72);
      if(a<0.01)discard;
      vec3 col=rampPalette(sat(0.45+0.5*pulse),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*1.4,a);
    }
  `
}

const anvilShader={
  vertex:`
    varying vec2 vXZ;
    void main(){
      vXZ=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook,uErupt,uSeed;
    varying vec2 vXZ;
    ${PALETTE_COLOR_FRAG}
    void main(){
      if(uErupt<0.01)discard;
      float r=length(vXZ);
      float front=0.25+0.72*sqrt(uErupt);
      float ring=exp(-pow((r-front)*9.5,2.0));
      float slag=fbm(vXZ*5.5+uSeed)*smoothstep(front+0.08,0.18,r)*(1.0-uErupt*0.55);
      float lum=ring*1.45+slag*0.85;
      float a=sat(lum*(1.0-0.6*uErupt)*uEnv);
      if(a<0.01)discard;
      vec3 col=rampPalette(sat(0.3+ring*0.65),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*1.6,a);
    }
  `
}

const wedgeShader={
  vertex:`
    varying float vTip;
    void main(){
      vTip=sat(0.5+0.5*position.y);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook,uErupt;
    varying float vTip;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float cooling=sat(1.15-uErupt*0.75);
      vec3 hot=rampPalette(sat(0.35+vTip*0.65),uShadow,uMid,uHigh)*uIntensity*1.6;
      vec3 darkIron=uShadow*0.22;
      vec3 col=mix(darkIron,hot,sat(vTip*cooling));
      gl_FragColor=vec4(col,sat(uEnv));
    }
  `
}

const sparkShader={
  vertex:`
    void main(){
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec3 col=rampPalette(0.86,uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*2.1,sat(uEnv));
    }
  `
}

defineBlock({
  ...blockMeta('blk-ferro-crucible'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const coreRadius=params.coreRadius??0.82
    const spikeGain=params.spikeGain??0.72
    const spikeFreq=params.spikeFreq??6.0
    const eruptAt=clamp(params.eruptAt??0.56,0.25,0.82)
    const sparkCount=Math.max(16,Math.round((params.sparkCount??72)*ctx.lodFactor))
    const intensity=params.intensity??2.0
    const coreY=1.42

    const uniforms={
      ...paletteUniforms(ctx),
      uCoreR:{value:coreRadius},
      uSpikeGain:{value:spikeGain},
      uSpikeFreq:{value:spikeFreq},
      uCharge:{value:0},
      uErupt:{value:0}
    }
    uniforms.uIntensity.value=intensity

    // 1. Levitating Rosensweig ferrofluid core with glossy black spikes & molten valleys
    const detail=ctx.lod===0?4:ctx.lod===1?3:2
    const coreGeo=new T.IcosahedronGeometry(1,detail)
    const coreMat=makeBlockMaterial(ctx,{uniforms,side:T.FrontSide,blending:T.NormalBlending,depthWrite:true,...coreShader})
    const coreMesh=tracker.mesh('ferro-core',coreGeo,coreMat,5)
    coreMesh.position.y=coreY

    // 2. Magnetic dipole induction flux rings
    const fluxGroup=new T.Group()
    fluxGroup.name='ferro-flux-cage'
    fluxGroup.position.y=coreY
    tracker.add(fluxGroup)
    const fluxMat=makeBlockMaterial(ctx,{uniforms,...fluxShader})
    const fluxCount=ctx.lod>=2?2:4
    const torus=new T.TorusGeometry(coreRadius*1.48,0.016,6,ctx.lod>=2?28:48)
    for(let i=0;i<fluxCount;i++){
      const m=tracker.mesh('ferro-flux-'+i,torus,fluxMat,4,fluxGroup)
      m.rotation.y=(i/fluxCount)*Math.PI
      m.rotation.x=0.35*(i%2===0?1:-1)
    }

    // 3. Anvil scorch & molten ripple ring on the floor upon slag impact
    const anvilGeo=new T.RingGeometry(0.18,1,Math.max(20,Math.round(48*ctx.lodFactor)),4).rotateX(-Math.PI*0.5)
    anvilGeo.translate(0,0.025,0)
    const anvilMat=makeBlockMaterial(ctx,{uniforms,...anvilShader})
    const anvilRing=tracker.mesh('ferro-anvil-scorch',anvilGeo,anvilMat,3)

    // 4. Detaching hardened slag wedges & ricocheting ballistic forge sparks
    const wedgeCount=Math.max(8,Math.round(22*ctx.lodFactor))
    const wedgeGeo=createShardBase(ctx,2.5,4501)
    const wedgeMat=makeBlockMaterial(ctx,{uniforms,blending:T.NormalBlending,depthWrite:true,...wedgeShader})
    const wedges=tracker.instances('ferro-slag-wedges',wedgeGeo,wedgeMat,wedgeCount,5)

    const sparkGeo=new T.OctahedronGeometry(1,0)
    const sparkMat=makeBlockMaterial(ctx,{uniforms,...sparkShader})
    const sparks=tracker.instances('ferro-forge-sparks',sparkGeo,sparkMat,sparkCount,6)

    const rng=ctx.jumpRng(4502)
    const dummy=new T.Object3D()
    const vDir=new T.Vector3(),vUp=new T.Vector3(0,1,0),vLight=new T.Vector3()
    const wedgeData=Array.from({length:wedgeCount},(_,i)=>{
      const ang=(i/wedgeCount)*TAU+(rng()-0.5)*0.22
      const x=Math.cos(ang),z=Math.sin(ang)
      const rotation=new T.Quaternion().setFromUnitVectors(vUp,vDir.set(x*.65,-.75,z*.65).normalize())
      const landR=coreRadius*(1.35+1.85*rng())
      rng() // Keep the original tilt draw in the seeded sequence.
      return {x,z,rotation,landR,size:0.065+0.055*rng()}
    })
    const g=15.5
    const sparkData=Array.from({length:sparkCount},()=>{
      const ang=rng()*TAU,x=Math.cos(ang),z=Math.sin(ang)
      const speedR=2.2+4.8*rng()
      const vy0=-1.8-3.2*rng()
      const disc=vy0*vy0+2*g*(coreY-0.03)
      const tHit=(vy0+Math.sqrt(Math.max(0,disc)))/g
      const bounce=0.36+0.26*rng()
      return {
        vx:x*speedR,vz:z*speedR,vy0,
        startX:x*coreRadius*.75,startZ:z*coreRadius*.75,
        tHit,vImpact:Math.abs(vy0-g*tHit)*bounce,
        size:0.018+0.024*rng(),
        delay:rng()*0.09
      }
    })
    let lastErupt,lastEnv
    const emitLight=createLocalLight(ctx,'#'+new T.Color(ctx.palette[1]).lerp(new T.Color(ctx.palette[2]),0.55).getHexString(),Math.max(10,coreRadius*11.0))

    function updateDebris(st,erupt){
      if(lastErupt===erupt&&lastEnv===st.env)return
      lastErupt=erupt
      lastEnv=st.env
      // Slag wedges shoot from spike tips into the anvil floor ring and stick embedded
      wedges.visible=erupt>0.005&&st.env>0.01
      const flight=clamp(erupt*3.4,0,1)
      const startR=coreRadius+spikeGain*0.85
      const y=lerp(coreY+0.15,0.09,flight*flight)
      const fadeWedge=1-0.45*smoothstep(0.65,1,erupt)
      for(let i=0;i<wedgeCount;i++){
        const w=wedgeData[i]
        const r=lerp(startR*0.7,w.landR,flight)
        dummy.position.set(w.x*r,y,w.z*r)
        dummy.quaternion.copy(w.rotation)
        const sc=w.size*st.env*fadeWedge
        dummy.scale.set(sc*0.65,sc*2.1,sc*0.65)
        dummy.updateMatrix()
        wedges.setMatrixAt(i,dummy.matrix)
      }
      wedges.instanceMatrix.needsUpdate=true

      // Ballistic forge sparks with analytical floor ricochet at y = 0.03
      sparks.visible=erupt>0.005&&st.env>0.01
      const postDur=Math.max(0.2,(1-eruptAt)*st.dur)
      for(let i=0;i<sparkCount;i++){
        const s=sparkData[i]
        const localE=Math.max(0,erupt-s.delay)
        const ts=localE*postDur
        const {tHit,vImpact}=s
        let x,y,z,vx=s.vx,vy,vz=s.vz
        if(ts<=tHit){
          x=s.startX+vx*ts
          z=s.startZ+vz*ts
          y=coreY+s.vy0*ts-0.5*g*ts*ts
          vy=s.vy0-g*ts
        }else{
          const tb=ts-tHit
          vx*=0.72;vz*=0.72
          x=s.startX+s.vx*tHit+vx*tb
          z=s.startZ+s.vz*tHit+vz*tb
          const rawY=0.03+vImpact*tb-0.5*g*tb*tb
          if(rawY>=0.03){
            y=rawY
            vy=vImpact-g*tb
          }else{
            y=0.03
            vy=0
          }
        }
        vDir.set(vx,vy,vz)
        const spd=vDir.length()
        if(spd>1e-3)vDir.divideScalar(spd)
        else vDir.set(0,1,0)
        dummy.position.set(x,Math.max(0.02,y),z)
        dummy.quaternion.setFromUnitVectors(vUp,vDir)
        const fade=(localE>0?1:0)*(1-smoothstep(0.55,1.0,localE))*st.env
        const sc=Math.max(0.0001,s.size*fade)
        dummy.scale.set(sc*0.55,sc*(1.5+Math.min(5.5,spd*0.55)),sc*0.55)
        dummy.updateMatrix()
        sparks.setMatrixAt(i,dummy.matrix)
      }
      sparks.instanceMatrix.needsUpdate=true
    }

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'once')
        const p=st.p
        const charge=smoothstep(0.02,eruptAt,p)
        const erupt=p<eruptAt?0:clamp((p-eruptAt)/Math.max(0.08,1-eruptAt),0,1)
        const blastFlash=gaussianPulse(p-eruptAt,0.045)

        uniforms.uTime.value=st.t
        uniforms.uPhase.value=p
        uniforms.uEnv.value=st.env
        uniforms.uCoreR.value=coreRadius
        uniforms.uSpikeGain.value=spikeGain
        uniforms.uSpikeFreq.value=spikeFreq
        uniforms.uCharge.value=charge
        uniforms.uErupt.value=erupt
        uniforms.uIntensity.value=intensity

        const vibration=charge*(1-erupt)*0.028
        coreMesh.position.set(
          Math.sin(st.t*37)*vibration,
          coreY+0.08*Math.sin(st.t*2.6),
          Math.cos(st.t*41)*vibration
        )
        coreMesh.rotation.y=st.t*0.55
        fluxGroup.position.copy(coreMesh.position)
        fluxGroup.rotation.y=-st.t*1.9

        const ringScale=coreRadius*3.6
        anvilRing.visible=erupt>0.01&&st.env>0.01
        anvilRing.scale.set(ringScale,1,ringScale)

        updateDebris(st,erupt)

        if(extra.mist){
          const waveR=erupt>0?coreRadius*(1.2+2.6*Math.sqrt(erupt)):coreRadius*1.25
          extra.mist.wave(ctx.group,waveR,(0.35+0.65*Math.max(charge*0.5,blastFlash))*st.env)
        }
        if(st.env>0.02){
          emitLight(vLight.set(0,erupt>0.2?0.65:coreY,0),(2.2+2.8*charge+9.5*blastFlash)*st.env)
        }
        if(blastFlash>0.08&&ctx.emitPost){
          ctx.emitPost({whiteout:blastFlash*0.15,bloomSpike:blastFlash*1.35,exposureBoost:1+blastFlash*0.24})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
