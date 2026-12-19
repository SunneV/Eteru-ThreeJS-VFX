import {depthSource,sampleParticleDepth} from '../engine/particleDepth.js'
import {createTracker,paletteUniforms,smoothstep,timeState} from './shared.js'

// A single, periodic 128 KiB tile. Texture clones share the source and sampler
// on the GPU, but have independent dispose events when a layer changes LOD.
let tile
function flowTexture(T){
  if(!tile){
    const bytes=new Uint8Array(32*32*32*4)
    let seed=0x5ca17829
    for(let i=0;i<bytes.length;i++){
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
      bytes[i]=seed>>>24
    }
    tile=new T.Data3DTexture(bytes,32,32,32)
    tile.format=T.RGBAFormat
    tile.minFilter=tile.magFilter=T.LinearFilter
    tile.wrapS=tile.wrapT=tile.wrapR=T.RepeatWrapping
    tile.unpackAlignment=1
  }
  return tile.clone()
}

const vertex=`
  varying vec3 vEye,vBack;
  void main(){
    vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    vBack=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`

const plume=(samples,detail)=>depthSource+`
  uniform highp sampler3D uCloud;
  uniform mat4 modelViewMatrix,projectionMatrix;
  uniform vec3 uShadow,uMid,uHigh;
  uniform vec2 uDrift;
  uniform float uTime,uPhase,uSeed,uEnv,uDensity,uRim,uTurbulence,uFrequency,uMedium;
  varying vec3 vEye,vBack;
  vec4 field(vec3 p){return texture(uCloud,p*(1./32.));}

  // The head rolls around a thin rising feeder. Coarse velocity displaces
  // both the silhouette and the coordinates of the smaller turbulent folds.
  vec4 sampleCloud(vec3 p,vec3 sun){
    float h=p.y*.5+.5;
    float edge=max(abs(p.y),max(abs(p.x),abs(p.z)));
    p.xz-=uDrift*h*h;
    vec3 advect=vec3(.39,-2.86,.33)*uTime;
    vec3 q=p*uFrequency+advect+uSeed;
    vec4 curl=field(q*.64)-.5;
    vec3 folded=q+curl.xyz*(1.68*uTurbulence);
    vec4 billow=field(folded);
    vec3 v=p+curl.xyz*(.32*uTurbulence);
    float column=.247+.21*h+.052*sin(q.y*2.7)-length(v.xz);
    float cap=.62-length(vec3(v.x,(v.y-.29)*1.08,v.z));
    float fold=.36-length(vec3(length(v.xz)-.37,v.y-.16-.19*curl.r,0.));
    cap=max(cap,fold);
    float stem=min(column,.39-v.y);
    float d=max(stem,cap);
    if(d<-.34)return vec4(0.);
    vec4 flecks=${detail?'field(folded*2.71+billow.xyz*1.82-advect*.73)':'billow.gbar'};
    float turbulence=(billow.r-.5)*.48+(flecks.r-.5)*.34+curl.w*.36;
    d+=turbulence*(.61+.46*uTurbulence);
    float weight=smoothstep(-.07,.15,d)*(1.-smoothstep(.832,.998,edge));
    if(weight<.003)return vec4(0.);

    // Probe optical density a short distance towards the incident light.
    float lit=field(folded+sun*.49).r;
    float sunlight=clamp(.39+1.83*(billow.r-lit)+.62*dot(v,sun)-d*.76,.0,1.);
    float air=1.-smoothstep(-.03,.22,d);
    float scatter=clamp(.71*sunlight+.49*(flecks.g-.43)+.42*curl.g,.0,1.);
    float rim=(.095+.905*scatter)*air*uRim;
    vec3 shadow=mix(uShadow,vec3(.016,.022,.035),.33);
    vec3 soot=mix(shadow*.55,uMid,.018+.17*scatter);
    vec3 color=soot*(.21+.84*scatter)+uHigh*(rim*.31+scatter*scatter*.36);
    if(uMedium<.5){
      float fire=h+.42*turbulence+.29*length(v.xz)+.16*flecks.b;
      float heat=(1.-smoothstep(.25,.68,fire))*(1.-smoothstep(.37,.88,uPhase));
      color+=uMid*(1.49*heat*heat+.17*heat)+uHigh*(.42*pow(heat,5.));
      color+=uMid*.31*rim*(1.-h);
    }
    else if(uMedium<1.5)color=mix(color,uHigh,.32+.33*scatter);
    else if(uMedium<2.5)color=mix(color,uMid,.18+.14*air);
    else color=mix(soot,uHigh,.21+.35*sunlight);
    return vec4(color,weight);
  }

  void main(){
    vec3 ray=normalize(vBack-vEye);
    vec3 inv=1./(ray+vec3(.000001));
    vec3 nearFace=min((-1.-vEye)*inv,(1.-vEye)*inv);
    float start=max(0.,max(nearFace.x,max(nearFace.y,nearFace.z)));
    float finish=length(vBack-vEye);
    float viewRate=max(.00001,-(modelViewMatrix*vec4(ray,0.)).z);
    float occluder=finish+1.;
    if(uSoftDistance>0.){
      float z=texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r;
      occluder=particleDistance(z)/viewRate;
      finish=min(finish,occluder);
    }
    if(finish<=start)discard;
    float stride=(finish-start)/${samples}.;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float t=start+stride*(.28+.44*jitter);
    float extinction=stride*6.4*uDensity*uEnv;
    vec3 sun=normalize(vec3(-.69,.84,.38));
    vec4 volume=vec4(0.);
    float surface=finish;
    for(int i=0;i<${samples};i++,t+=stride){
      vec4 cloud=sampleCloud(vEye+ray*t,sun);
      if(cloud.a<=0.)continue;
      float contact=smoothstep(.0,max(.0001,uSoftDistance),(occluder-t)*viewRate);
      float absorb=1.-exp(-cloud.a*extinction*contact);
      if(absorb>.001)surface=min(surface,t);
      volume+=(1.-volume.a)*absorb*vec4(cloud.rgb,1.);
      if(volume.a>.986)break;
    }
    if(volume.a<.004)discard;
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(vEye+ray*surface,1.);
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_FragDepth=clip.z/clip.w;
    #else
      gl_FragDepth=.5+.5*clip.z/clip.w;
    #endif
    gl_FragColor=vec4(volume.rgb/volume.a,volume.a);
  }`

export function buildPlume(ctx,p){
  const {T,lod}=ctx
  const tracker=createTracker(ctx)
  const texture=flowTexture(T)
  const medium={steam:1,dust:2,haze:3}[p.medium]??0
  const samples=[22,15,10,6][lod]
  const height=Math.max(.1,p.height||p.rise)
  const uniforms={
    ...paletteUniforms(ctx),uCloud:{value:texture},uRim:{value:p.rimGlow},
    uTurbulence:{value:p.turbulence},uDrift:{value:new T.Vector2()},
    uDensity:{value:p.density*[1,.68,.85,.39][medium]},uMedium:{value:medium},
    uFrequency:{value:2.41+.082*p.puffCount},
    uParticleDepth:{value:null},uParticleProjection:{value:new T.Vector4()},uSoftDistance:{value:0}
  }
  const material=ctx.material({vertex,fragment:plume(samples,lod<2),uniforms,
    side:T.BackSide,transparent:true,depthWrite:false,forceSinglePass:true,blending:T.NormalBlending})
  material.userData.volumeSamples=samples
  material.onBeforeRender=(renderer,scene,camera)=>{
    const ready=sampleParticleDepth(renderer,camera,uniforms.uParticleDepth,uniforms.uParticleProjection)
    uniforms.uSoftDistance.value=ready?.16:0
  }
  material.addEventListener('dispose',()=>texture.dispose())
  const box=new T.BoxGeometry(2,2,2)
  box.computeBoundingBox()
  box.computeBoundingSphere()
  const mesh=tracker.mesh('volume-plume',box,material,3)
  mesh.frustumCulled=true
  const light={position:[0,0,0],color:ctx.palette[1],distance:p.radius*2.7,intensity:0}
  function update(seconds,{wx=0,wz=0}={}){
    const {p:phase,t,env}=timeState(seconds,ctx,p)
    mesh.visible=env>.0001
    const age=1-Math.pow(1-phase,p.speed)
    const spread=.27+.73*smoothstep(0,.61,age)
    const lift=smoothstep(0,.77,age)
    const radius=p.radius*spread
    const half=height*(.13+.37*lift)
    const detach=smoothstep(.45,1,age)
    mesh.scale.set(radius,half,radius)
    mesh.position.y=half+detach*height*.22
    uniforms.uDrift.value.set(wx,wz).multiplyScalar(.121*lift).clampLength(0,.32)
    uniforms.uTime.value=t*p.speed
    uniforms.uPhase.value=age
    uniforms.uEnv.value=env*(1-.83*detach)
    if(!medium&&env>0){
      light.position[1]=mesh.position.y-.57*half
      light.intensity=2.3*p.density*env*(1-smoothstep(.33,.86,age))
      ctx.emitLight(light)
    }
  }
  update(0)
  return {update,dispose:()=>tracker.dispose()}
}
buildPlume.handlesMedium=true
