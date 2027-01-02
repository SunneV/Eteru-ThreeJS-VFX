import type {BlockFrame} from '../../core/frameTypes.js'
import {defineBlock} from '../../core/blocks.js'
import {
  PALETTE_COLOR_FRAG,blockMeta,clamp,createShardBase,createTracker,createLocalLight,gaussianPulse,
  makeBlockMaterial,paletteUniforms,smoothstep,timeState
} from '../shared.js'

const TAU=Math.PI*2

const armillaryShader={
  vertex:`
    varying vec2 vUv;
    varying vec3 vNormV;
    void main(){
      vUv=uv;
      vNormV=normalize(normalMatrix*normal);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uStasis;
    varying vec2 vUv;
    varying vec3 vNormV;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float edgeRail=smoothstep(0.34,0.46,abs(vUv.y-0.5));
      float ticks60=smoothstep(0.84,0.98,cos(vUv.x*TAU*60.0))*smoothstep(0.38,0.12,abs(vUv.y-0.5));
      float ticks12=smoothstep(0.92,0.995,cos(vUv.x*TAU*12.0));
      float centerSlot=1.0-smoothstep(0.08,0.18,abs(vUv.y-0.5));
      float cutout=edgeRail*0.9+ticks60*0.75+ticks12*1.15+centerSlot*0.28;
      if(cutout<0.12)discard;
      float fres=pow(1.0-abs(vNormV.z),1.8);
      float lockGlow=1.0+0.55*uStasis*ticks12;
      vec3 baseCol=rampPalette(sat(0.28+cutout*0.55+fres*0.25),uShadow,uMid,uHigh);
      vec3 brassTint=vec3(1.0,0.80,0.42);
      vec3 col=mix(baseCol,brassTint*(0.75+0.45*fres),edgeRail*0.62);
      gl_FragColor=vec4(col*uIntensity*lockGlow*(0.88+0.42*fres),sat(cutout*uEnv*0.94));
    }
  `
}

const dialShader={
  vertex:`
    varying vec2 vUv;
    void main(){
      vUv=uv*2.0-1.0;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook,uHandAngle,uStasis;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float r=length(vUv);
      if(r>1.0)discard;
      float a=atan(vUv.y,vUv.x);
      float chapterRing=exp(-pow((r-0.84)*26.0,2.0))+0.65*exp(-pow((r-0.68)*32.0,2.0));
      float numerals=smoothstep(0.88,0.99,cos(a*12.0))*smoothstep(0.66,0.74,r)*smoothstep(0.88,0.80,r);
      // Minute & hour hands rotating by uHandAngle
      vec2 dMin=vec2(cos(uHandAngle),sin(uHandAngle));
      float projM=clamp(dot(vUv,dMin),0.0,0.80);
      float minHand=smoothstep(0.026,0.006,length(vUv-dMin*projM));
      vec2 dHr=vec2(cos(uHandAngle*0.25+0.8),sin(uHandAngle*0.25+0.8));
      float projH=clamp(dot(vUv,dHr),0.0,0.52);
      float hrHand=smoothstep(0.034,0.008,length(vUv-dHr*projH));
      float hub=exp(-r*16.0);
      float ink=chapterRing*0.75+numerals*1.1+(minHand+hrHand)*1.45+hub*1.6;
      float alpha=sat(ink*uEnv*(0.65+0.35*uStasis));
      if(alpha<0.012)discard;
      vec3 col=rampPalette(sat(0.35+ink*0.5),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*1.35,alpha);
    }
  `
}

const domeShader={
  vertex:`
    varying vec3 vN;
    varying vec3 vV;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.0);
      vN=normalize(normalMatrix*normal);
      vV=normalize(-mv.xyz);
      gl_Position=projectionMatrix*mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uDispersion,uStasis,uRewind;
    varying vec3 vN;
    varying vec3 vV;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float ndv=sat(abs(dot(vN,vV)));
      float fres=pow(1.0-ndv,3.2);
      float ripple=0.5+0.5*sin((1.0-ndv)*18.0-uTime*3.0);
      vec3 spectrum=0.5+0.5*cos(TAU*(fres*1.35+uTime*0.08+vec3(0.0,0.33,0.67)));
      vec3 base=rampPalette(sat(fres*0.9+0.2),uShadow,uMid,uHigh);
      vec3 col=mix(base,spectrum*uHigh*1.35,sat(uDispersion*0.55));
      float shellAlpha=sat(fres*(0.11+0.34*uStasis+0.18*uRewind)*(0.75+0.25*ripple)*uEnv);
      if(shellAlpha<0.006)discard;
      gl_FragColor=vec4(col*uIntensity*(0.62+0.45*uStasis),shellAlpha);
    }
  `
}

const shardShader={
  vertex:`
    varying vec3 vN;
    varying vec3 vV;
    varying float vSeed;
    void main(){
      vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0);
      vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
      vV=normalize(-mv.xyz);
      vSeed=instanceMatrix[3][0]*0.37+instanceMatrix[3][1]*0.71;
      gl_Position=projectionMatrix*mv;
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook,uDispersion,uStasis;
    varying vec3 vN;
    varying vec3 vV;
    varying float vSeed;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float ndv=sat(abs(dot(normalize(vN),normalize(vV))));
      float rim=pow(1.0-ndv,2.1);
      float facet=smoothstep(0.55,0.95,ndv);
      vec3 prism=0.5+0.5*cos(TAU*(ndv*1.4+vSeed+vec3(0.0,0.33,0.67)));
      vec3 glass=rampPalette(sat(0.3+rim*0.65+facet*0.35),uShadow,uMid,uHigh);
      vec3 col=mix(glass,prism*1.25,sat(uDispersion*0.48*rim))*(0.7+1.15*rim+0.75*facet);
      float alpha=sat((0.38+0.58*rim+0.25*uStasis)*uEnv);
      gl_FragColor=vec4(col*uIntensity,alpha);
    }
  `
}

const coreShader={
  vertex:`
    varying vec3 vN;
    void main(){
      vN=normalize(normalMatrix*normal);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook;
    varying vec3 vN;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float glow=0.55+0.45*abs(vN.z);
      vec3 col=rampPalette(0.88,uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*2.2*glow,sat(uEnv));
    }
  `
}

defineBlock({
  ...blockMeta('blk-chrono-astrolabe'),
  build(ctx,params){
    const tracker=createTracker(ctx)
    const T=ctx.T
    const rad=params.radius??1.95
    const freezeAt=clamp(params.freezeAt??0.26,0.12,0.45)
    const rewindAt=clamp(params.rewindAt??0.70,Math.max(freezeAt+0.12,0.50),0.88)
    const dispersion=params.dispersion??1.15
    const intensity=params.intensity??1.8
    const shardCount=Math.max(12,Math.round((params.shardCount??56)*ctx.lodFactor))

    const uniforms={
      ...paletteUniforms(ctx),
      uDispersion:{value:dispersion},
      uStasis:{value:0},
      uRewind:{value:0},
      uHandAngle:{value:0}
    }
    uniforms.uIntensity.value=intensity

    const center=new T.Group()
    center.name='astrolabe-gimbal-root'
    center.position.y=1.42
    tracker.add(center)

    // Three concentric gimbal armillary bands with procedural vernier degree ticks
    const ringSeg=Math.max(28,Math.round(64*ctx.lodFactor))
    const armillaryMat=makeBlockMaterial(ctx,{uniforms,...armillaryShader})

    const gimbals=[]
    const radii=[rad,rad*0.78,rad*0.58]
    const widths=[0.20,0.16,0.13]
    for(let i=0;i<3;i++){
      const geo=new T.CylinderGeometry(radii[i],radii[i],widths[i],ringSeg,1,true)
      const ring=tracker.mesh('astrolabe-ring-'+i,geo,armillaryMat,4,center)
      gimbals.push(ring)
    }

    // Clock dial & escapement hands inside the gimbal
    const dialGeo=new T.PlaneGeometry(rad*1.5,rad*1.5)
    const dialMat=makeBlockMaterial(ctx,{uniforms,...dialShader})
    const dial=tracker.mesh('astrolabe-clock-face',dialGeo,dialMat,5,center)

    // Prismatic time-dilation stasis dome
    const domeSeg=Math.max(18,Math.round(36*ctx.lodFactor))
    const domeGeo=new T.SphereGeometry(rad*1.04,domeSeg,Math.round(domeSeg*0.65))
    const domeMat=makeBlockMaterial(ctx,{uniforms,side:T.FrontSide,...domeShader})
    const dome=tracker.mesh('astrolabe-stasis-dome',domeGeo,domeMat,3,center)

    // Prismatic glass shards suspended in warped virtual time tau(p)
    const shardGeo=createShardBase(ctx,2.35,4301)
    const shardMat=makeBlockMaterial(ctx,{uniforms,blending:T.NormalBlending,...shardShader})
    const shards=tracker.instances('astrolabe-chrono-shards',shardGeo,shardMat,shardCount,6,center)

    const rng=ctx.jumpRng(4302)
    const shardData=Array.from({length:shardCount},()=>{
      const theta=rng()*TAU,phi=Math.acos(2*rng()-1)
      const dir=[Math.sin(phi)*Math.cos(theta),Math.cos(phi)*0.78,Math.sin(phi)*Math.sin(theta)]
      return {
        dir,
        dist:rad*(0.46+0.68*rng()),
        spin:[rng()*5-2.5,rng()*5-2.5,rng()*5-2.5],
        baseRot:[rng()*TAU,rng()*TAU,rng()*TAU],
        scale:0.056+0.088*rng(),
        driftPhase:rng()*TAU
      }
    })

    // Central hourglass singularity core
    const coreGeo=new T.OctahedronGeometry(0.22,1)
    const coreMat=makeBlockMaterial(ctx,{uniforms,...coreShader})
    const coreMesh=tracker.mesh('astrolabe-core',coreGeo,coreMat,7,center)

    const dummy=new T.Object3D()
    const vLight=new T.Vector3()
    const emitLight=createLocalLight(ctx,'#'+new T.Color(ctx.palette[2]).getHexString(),Math.max(10,rad*5.0))

    let lastTime
    function updateShards(st,tau,stasis){
      if(lastTime===st.t)return
      lastTime=st.t
      const grow=smoothstep(0.02,0.16,tau)
      // Position all frozen/rewound prismatic shards analytically from tau
      for(let i=0;i<shardCount;i++){
        const s=shardData[i]
        const microFloat=stasis*0.022*Math.sin(st.t*2.4+s.driftPhase)
        const reach=s.dist*tau+microFloat
        dummy.position.set(
          s.dir[0]*reach,
          s.dir[1]*reach+microFloat*0.6,
          s.dir[2]*reach
        )
        dummy.rotation.set(
          s.baseRot[0]+s.spin[0]*tau,
          s.baseRot[1]+s.spin[1]*tau,
          s.baseRot[2]+s.spin[2]*tau
        )
        const sc=s.scale*grow*st.env
        dummy.scale.set(sc*0.8,sc*1.65,sc*0.32)
        dummy.updateMatrix()
        shards.setMatrixAt(i,dummy.matrix)
      }
      shards.instanceMatrix.needsUpdate=true
    }

    return {
      update(t,extra:BlockFrame={}){
        const st=timeState(t,ctx,params,'once')
        const p=st.p

        // Compute warped virtual clock tau in [0, 1]:
        // 0..freezeAt -> fast deceleration burst to 1.0
        // freezeAt..rewindAt -> frozen mid-air stasis with damped escapement shudder
        // rewindAt..1.0 -> accelerating temporal rewind back to 0.0
        let tau=0,stasis=0,rewind=0,handAngle=0
        if(p<freezeAt){
          const q=p/Math.max(1e-4,freezeAt)
          tau=1-Math.pow(1-q,2.8)
          handAngle=Math.floor(q*12)*TAU/12
        }else if(p<rewindAt){
          const hold=(p-freezeAt)/Math.max(1e-4,rewindAt-freezeAt)
          const shudder=Math.exp(-hold*11.0)*Math.sin(hold*38.0)*0.035
          tau=1.0+shudder
          stasis=1.0-0.15*hold
          handAngle=TAU+shudder*2.4
        }else{
          const rw=(p-rewindAt)/Math.max(1e-4,1-rewindAt)
          rewind=smoothstep(0,0.3,rw)
          tau=Math.max(0,1-Math.pow(rw,2.1))
          handAngle=TAU*(1-rw*2.5)
        }

        uniforms.uTime.value=st.t
        uniforms.uPhase.value=p
        uniforms.uEnv.value=st.env
        uniforms.uStasis.value=stasis
        uniforms.uRewind.value=rewind
        uniforms.uHandAngle.value=handAngle
        uniforms.uDispersion.value=dispersion
        uniforms.uIntensity.value=intensity

        // Tri-axial gimbal lock & reverse spin
        gimbals[0].rotation.set(0.38+tau*1.15,tau*1.9,0.15)
        gimbals[1].rotation.set(-0.62,tau*-2.4,0.52+tau*1.3)
        gimbals[2].rotation.set(0.95-tau*1.7,0.35,-tau*2.8)
        dial.rotation.set(-0.28,0,0)
        dome.scale.setScalar(0.24+0.42*Math.min(1.08,tau))

        const freezeFlash=gaussianPulse(p-freezeAt,0.04)
        const implosionFlash=gaussianPulse(p-0.94,0.045)
        const corePulse=1+0.65*freezeFlash+1.1*implosionFlash+0.15*Math.sin(st.t*7)
        coreMesh.scale.setScalar(corePulse)
        coreMesh.rotation.set(st.t*1.5,handAngle,0)

        updateShards(st,tau,stasis)

        if(extra.mist){
          extra.mist.wave(ctx.group,rad*(0.4+0.75*tau),(0.4+0.6*Math.max(freezeFlash,implosionFlash))*st.env)
        }
        if(st.env>0.02){
          emitLight(vLight.set(0,1.42,0),(2.5+2.0*stasis+7.5*Math.max(freezeFlash,implosionFlash))*st.env)
        }
        const postPeak=Math.max(freezeFlash*0.65,implosionFlash)
        if(postPeak>0.08&&ctx.emitPost){
          ctx.emitPost({whiteout:postPeak*0.12,bloomSpike:postPeak*1.15,exposureBoost:1+postPeak*0.18})
        }
      },
      dispose:()=>tracker.dispose()
    }
  }
})
