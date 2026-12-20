import {definePrismatic,FRAG_COMMON} from './shared.js'
import {createTracker,makeBlockMaterial,paletteUniforms,timeState} from '../shared.js'

definePrismatic({
  id:'blk-solar-lensing',
  description:'Gravitational black-hole Einstein-ring distortion with warped accretion bands and solar corona flare.',
  build(ctx,params){
    const T=ctx.T,tr=createTracker(ctx)
    const rCore=params.coreRadius??0.85,rRing=params.ringRadius??2.8
    const u=paletteUniforms(ctx)
    u.uDoppler={value:params.dopplerBoost??1.35}

    const holder=new T.Group()
    holder.position.y=1.65
    tr.add(holder)

    const holeGeo=new T.SphereGeometry(rCore,ctx.lod>=2?16:32,ctx.lod>=2?12:24)
    const holeMat=makeBlockMaterial(ctx,{
      uniforms:{...u},
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragment:FRAG_COMMON+`
        void main(){
          float ndv=abs(dot(normalize(vNormalV),vec3(0.0,0.0,1.0)));
          float fres=pow(1.0-ndv,4.2);
          float razor=pow(1.0-ndv,9.0);
          vec3 abyss=vec3(0.004,0.004,0.008);
          vec3 rim=mix(uHigh*1.6,vec3(1.0,0.99,1.0)*2.5,sat(razor*1.4));
          vec3 col=mix(abyss,rim*uIntensity,sat(fres*1.2))*uEnv;
          gl_FragColor=vec4(col,sat(0.98*uEnv));
        }`
    })
    tr.mesh('event_horizon',holeGeo,holeMat,1,holder)

    const discGeo=new T.RingGeometry(rCore*1.02,rRing,ctx.lod>=2?48:96,6)
    discGeo.rotateX(-Math.PI*0.42)
    const discMat=makeBlockMaterial(ctx,{
      uniforms:{...u},
      vertex:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragment:FRAG_COMMON+`uniform float uDoppler;
        void main(){
          float r=length(vPos.xz);
          float a=atan(vPos.z,vPos.x);
          float normR=clamp((r-0.85)/2.2,0.0,1.0);
          float swirlA=a+3.2/max(0.25,r)-uTime*2.8;
          float wave=smoothstep(0.22,0.92,0.5+0.5*sin(r*14.0-uTime*4.2+swirlA*3.0));
          float doppler=0.75+uDoppler*0.45*sin(a-0.4);
          float einstein=exp(-14.0*normR)*smoothstep(0.0,0.08,normR);
          float ringEdge=exp(-5.0*normR)*smoothstep(0.0,0.14,normR);
          vec3 darkWave=mix(uShadow*0.45,vec3(0.12,0.16,0.38),0.5);
          vec3 silverWave=mix(uHigh,vec3(0.96,0.98,1.0)*1.55,0.65);
          vec3 col=mix(darkWave,silverWave,sat(wave*0.78+einstein*0.95))*doppler*(0.75+1.5*ringEdge)*uIntensity;
          float alpha=clamp((ringEdge*0.92+0.32*wave*(1.0-normR)+einstein*0.65)*uEnv,0.0,0.98);
          gl_FragColor=vec4(col,alpha);
        }`
    })
    tr.mesh('accretion_disc',discGeo,discMat,3,holder)

    const lensGeo=new T.TorusGeometry(rCore*1.12,0.06,12,ctx.lod>=2?48:84)
    tr.mesh('einstein_lens',lensGeo,discMat,4,holder)

    return {
      update(t){
        const s=timeState(t,ctx,params,'loop')
        u.uTime.value=s.t;u.uEnv.value=s.env;u.uIntensity.value=params.intensity??1.8
        for(const ch of holder.children)if(ch.material?.uniforms){
          ch.material.uniforms.uTime.value=u.uTime.value
          ch.material.uniforms.uEnv.value=u.uEnv.value
          ch.material.uniforms.uIntensity.value=u.uIntensity.value
        }
        ctx.emitLight({color:ctx.palette[1],position:[0,1.65,0],intensity:(params.intensity??1.8)*2.4*s.env,distance:10})
        ctx.emitPost({bloomSpike:0.55*s.env,exposureBoost:1+0.15*s.env})
      },
      dispose:()=>tr.dispose()
    }
  }
})
