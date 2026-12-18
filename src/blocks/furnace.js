import {BILLBOARD_VERT_PREFIX,DEG,clamp,createTracker,makeBlockMaterial,paletteUniforms,resolvePoint,smoothstep,timeState} from './shared.js'
import {noiseVolume,volumeVertex} from '../core/volume.js'

// Integrate emission and extinction along each view ray in the moving nozzle
// frame. Noise is transported downstream in metres, not stretched with the box.
const plume=`
  uniform float uTime,uEnv,uReach,uWidth,uPressure,uCut,uSeed;
  uniform vec3 uWake,uRise;
  vec3 spine(float u){
    float fold=u*3.141593;
    vec3 travel=uWake*(4.*u*(1.-u));
    vec2 eddy=vec2(sin(5.2*u-uTime*4.1+uSeed),cos(7.7*u-uTime*5.2+uSeed));
    return vec3(eddy*(.22*uWidth*sin(fold)),u*uReach)+travel+
      uRise*(.17*uWidth*sin(fold));
  }
  float breadth(float u){
    float inlet=.095+.33*smoothstep(.0,.32,u);
    float billow=.48*smoothstep(.18,.85,u);
    return uWidth*(inlet+billow+uPressure*.39*smoothstep(.57,.98,u));
  }`

const volumeFragment=steps=>`
  varying vec3 vEye,vExit;
  uniform mat4 modelViewMatrix,projectionMatrix;
  uniform vec3 uHalf,uMid,uHigh,uShadow;
  uniform vec4 uCoolant;
  uniform float uIntensity;
  uniform highp sampler3D uEddies;
  ${plume}
  vec3 flow(vec3 p){
    return texture(uEddies,p/32.).xyz-.5;
  }
  void main(){
    vec3 ray=normalize(vExit-vEye);
    vec3 inv=1./(ray+vec3(0.000001));
    vec3 nearT=min((-1.-vEye)*inv,(1.-vEye)*inv);
    float start=max(0.,max(nearT.x,max(nearT.y,nearT.z)));
    float span=max(.00001,length(vExit-vEye)-start);
    vec3 delta=ray*span/float(${steps});
    float ds=length(delta*uHalf)/max(.04,uWidth);
    float jitter=fract(52.982*.999*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 q=vEye+ray*start+delta*(.35+.3*jitter);
    vec4 sum=vec4(0.);
    vec3 first=q;
    for(int i=0;i<${steps};i++,q+=delta){
      vec3 p=q*uHalf+vec3(0.,0.,.5*uReach);
      float u=sat(p.z/uReach);
      vec3 rel=p-spine(u);
      float rad=breadth(u);
      float axial=abs(rel.z)/(p.z<0.?.52:.83);
      float d=length(vec3(rel.xy,axial))/rad;
      if(d>2.12||u<uCut-.17)continue;
      float time=uTime;
      vec3 w=vec3(rel.xy,p.z)*vec3(2.05,2.05,.96);
      w.z-=time*5.45;
      w+=uSeed;
      vec3 n=flow(w*.56+vec3(time*.21,0.,0.));
      vec3 m=flow(w*1.45+n*3.18+vec3(.0,time*.53,.0));
      vec3 f=flow(w*3.42+3.1*m+2.1*n);
      float turb=dot(n,vec3(.85,.76,.61))+dot(m,vec3(.57,.48,.41))+.4*f.r;
      float curl=length(rel.xy/rad+.88*n.xy+.38*m.yz);
      float ridge=length(vec2(curl,axial/rad));
      float ripple=.09*sin(p.z*4.3-9.2*time+5.*m.g);
      float fill=.94-ridge+.78*turb+ripple;
      float hot=fill+.12*(1.-u)+.29*f.b+.045*uPressure;
      float gate=smoothstep(uCut-.16,uCut+.06,u);
      float flame=smoothstep(-.035,.10,fill)*gate;
      float soot=smoothstep(-.36,-.10,fill+.45*n.g)*smoothstep(.16,.64,u)*gate;
      float density=flame*8.+soot*(2.15-1.97*uPressure);
      if(density<.003)continue;
      vec3 coal=mix(uShadow*.19,uMid*.25,smoothstep(-.08,.12,hot)) + uPressure*uMid*.31;
      vec3 ember=mix(uMid*.66,uMid*1.76+uHigh*.07,smoothstep(.14,.28,hot));
      vec3 fire=mix(ember,uHigh*1.77+vec3(.34,.09,.015),smoothstep(.42,.59,hot));
      float white=smoothstep(.78,1.17,hot)*(1.-u*.8);
      vec3 rgb=mix(coal,fire,smoothstep(.015,.14,hot)) + white*vec3(1.3,1.06,.43);
      float contact=length(p-uCoolant.xyz)/max(.01,uCoolant.w);
      float quenched=uPressure*(uCoolant.w>0.?1.-smoothstep(.55,1.52,contact+.38*n.r):smoothstep(.74,1.,u));
      float vapor=quenched*smoothstep(-.22,.13,fill+.54*n.b+.35*m.r)*smoothstep(.39,.91,u);
      rgb=mix(rgb,vec3(1.08,.96,.85)+n.g*.34,vapor);
      density*=1.-.89*quenched*smoothstep(.3,.86,1.-contact);
      density*=1.-.76*uPressure*smoothstep(.65,.97,u);
      density*=1.-.93*uPressure*(1.-smoothstep(-.22,.09,fill));
      float a=1.-exp(-density*ds);
      if(sum.a<.08)first=q;
      sum+=(1.-sum.a)*vec4(rgb*a,a);
      if(sum.a>.984)break;
    }
    if(sum.a<.009)discard;
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(first,1.);
    gl_FragDepth=.5+.5*clip.z/clip.w;
    gl_FragColor=vec4(sum.rgb/max(.001,sum.a)*uIntensity,sum.a*uEnv);
  }`

function embers(ctx,tracker,holder,uniforms,count){
  const seeds=ctx.geo.seededArray(count,4,ctx.jumpRng(618))
  const geo=ctx.geo.instancedPlane({count,attributes:{aSeed:[seeds,4]}})
  const mat=makeBlockMaterial(ctx,{uniforms,
    vertex:`
      attribute vec4 aSeed;
      varying vec2 vUv;
      varying float vHeat;
      ${plume}
      ${BILLBOARD_VERT_PREFIX}
      void main(){
        float life=fract(uTime*(.59+.67*aSeed.y)+aSeed.x);
        float u=min(1.,life*(.83+.5*aSeed.y));
        float angle=aSeed.z*TAU+life*1.8;
        vec3 dir=vec3(cos(angle),sin(angle),0.);
        float fly=life*life;
        vec3 p=spine(u)+dir*breadth(u)*(.54+aSeed.w+.65*fly)+uRise*fly*uWidth*.72;
        vec3 vel=vec3(0.,0.,1.)+dir*(.2+.65*fly)+uRise*.5*fly;
        vHeat=sin(life*3.141593)*smoothstep(uCut-.1,uCut+.1,u);
        vUv=uv;
        float w=uWidth*(.002+.012*aSeed.w);
        gl_Position=projectionMatrix*streakMV(p,vel,position.xy,w,w*(2.+6.*aSeed.y));
      }`,
    fragment:`
      varying vec2 vUv;
      varying float vHeat;
      uniform float uEnv;
      uniform vec3 uHigh,uMid;
      void main(){
        float mask=1.-smoothstep(.14,1.,length((vUv-.5)*2.));
        gl_FragColor=vec4(mix(uMid,uHigh,vHeat)*3.,mask*uEnv*vHeat);
      }`
  })
  tracker.mesh('furnace-embers',geo,mat,9,holder)
}

// Approximate the leading cross sections of the water coil in the emitter
// frame. Their height and radius follow the same advancing front as the skin.
function counterPressure(ctx,params,extra,holder,inv,length,width,center,tmp){
  center.set(0,0,0,0)
  const {schedule,tDisplay,tScene}=extra
  const name=params.quenchSource.split('.')[0]
  const coil=schedule?.actors.find(a=>a.as===name)
  const shape=coil?.doc?.render?.params
  if(!shape||coil.muted||!Number.isFinite(shape.coilHeight)||!Number.isFinite(tDisplay))return 0
  const [a,b]=coil.at
  const phase=(tDisplay/schedule.duration-a)/Math.max(1e-6,b-a)*coil.speed
  if(phase<=0||phase>=1)return 0
  const origin=resolvePoint(ctx,coil.anchor,tScene,coil.position)
  if(!origin)return 0
  const {radius=2.4,coilHeight,turns=2.2,yaw=0}=shape
  const front=smoothstep(0,.56,phase)*1.12
  const time=phase*(coil.doc.duration??2.5)
  let weight=0
  for(let i=1;i<=28;i++){
    const u=i/28
    const crest=smoothstep(-.02,.16,front-u)
    if(crest<=0)break
    const curl=smoothstep(.64,1,u)
    const angle=u*turns*Math.PI*2+Math.sin(7*u-time*2)*.18-yaw*DEG
    const r=radius*(.98-.48*u+.23*curl)*coil.scale
    const y=(.11+coilHeight*(Math.pow(u,.85)-.12*curl))*coil.scale
    const size=radius*coil.scale*(.34+.42*Math.sin(Math.PI*u))*crest
    tmp.set(origin[0]+r*Math.cos(angle),origin[1]+y,origin[2]+r*Math.sin(angle))
    ctx.group.worldToLocal(tmp).sub(holder.position).applyQuaternion(inv)
    const axial=clamp(tmp.z,0,length)
    const gap=Math.hypot(tmp.x,tmp.y,tmp.z-axial)-size-width*(.1+.77*axial/length)
    const w=crest*smoothstep(-.05,1.1,-gap)
    center.x+=tmp.x*w;center.y+=tmp.y*w;center.z+=tmp.z*w;center.w+=size*w
    weight+=w
  }
  if(weight>0)center.multiplyScalar(1/weight)
  return smoothstep(0,3.8,weight)*(1-smoothstep(.85,1,phase))
}

export function buildFurnace(ctx,params){
  const {T}=ctx,tracker=createTracker(ctx)
  const holder=tracker.add(new T.Group())
  const noise=noiseVolume(ctx)
  const uniforms={
    ...paletteUniforms(ctx),uReach:{value:1},uWidth:{value:1},uCut:{value:0},
    uWake:{value:new T.Vector3()},uRise:{value:new T.Vector3()},uPressure:{value:0},
    uEddies:{value:noise},uHalf:{value:new T.Vector3()},uCoolant:{value:new T.Vector4()}
  }
  uniforms.uIntensity.value=params.intensity
  const material=makeBlockMaterial(ctx,{
    uniforms,side:T.BackSide,blending:T.NormalBlending,
    vertex:volumeVertex,fragment:volumeFragment([56,40,28,18][ctx.lod])
  })
  const box=tracker.mesh('furnace-breath',new T.BoxGeometry(2,2,2),material,6,holder)
  embers(ctx,tracker,holder,uniforms,Math.max(20,Math.round(220*ctx.lodFactor)))
  const z=new T.Vector3(0,0,1),dir=new T.Vector3(),target=new T.Vector3()
  const yaw=params.yaw*DEG,pitch=params.pitch*DEG
  const aim=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  const inv=new T.Quaternion(),light=new T.Vector3()
  return {
    update(t,extra={}){
      const st=timeState(t,ctx,params),p=st.p,ts=extra.tScene??t
      const from=resolvePoint(ctx,params.from,ts)
      const to=resolvePoint(ctx,params.to,ts)
      if(from)ctx.group.worldToLocal(holder.position.fromArray(from))
      else holder.position.set(0,1.6,0).addScaledVector(aim,-params.plumeReach*.38)
      if(to)ctx.group.worldToLocal(target.fromArray(to))
      else target.copy(holder.position).addScaledVector(aim,params.plumeReach)
      dir.subVectors(target,holder.position)
      const distance=dir.length()
      if(distance>.001)dir.normalize()
      else dir.copy(aim)
      holder.quaternion.setFromUnitVectors(z,dir)
      inv.copy(holder.quaternion).invert()
      const launch=smoothstep(.06,.52,p)
      const length=Math.max(.08,distance*(.012+.988*launch))
      const width=params.radius*(.04+.96*smoothstep(.02,.4,p))*(1+.055*Math.sin(t*12)+.047*Math.sin(t*19.1))*Math.min(1,.54+length*.073)
      const pressure=params.quenchSource?
        counterPressure(ctx,params,extra,holder,inv,length,width,uniforms.uCoolant.value,light):
        params.quenchAt<1?smoothstep(params.quenchAt,params.quenchAt+.13,p):0
      const reach=length*(1-.22*pressure)
      const wake=uniforms.uWake.value
      const old=from&&resolvePoint(ctx,params.from,Math.max(0,ts-.34))
      if(old){
        ctx.group.worldToLocal(wake.fromArray(old)).sub(holder.position).applyQuaternion(inv)
        wake.z=0
        wake.clampLength(0,Math.min(width*.85,reach*.38))
      }else wake.set(0,0,0)
      uniforms.uRise.value.set(0,1,0).applyQuaternion(inv)
      uniforms.uReach.value=reach
      uniforms.uWidth.value=width*(1-.31*pressure)
      uniforms.uPressure.value=pressure
      uniforms.uTime.value=t
      uniforms.uCut.value=-.1+1.24*smoothstep(.835,1,p)
      uniforms.uEnv.value=st.env
      box.scale.set(3.2*width,3.2*width,reach*.5+2.2*width)
      box.position.z=reach*.5
      uniforms.uHalf.value.copy(box.scale)
      if(st.env>.001){
        light.copy(holder.position).addScaledVector(dir,reach*.63)
        ctx.group.localToWorld(light)
        ctx.emitLight({position:light.toArray(),color:ctx.palette[1],intensity:st.env*width*16,distance:11+width*2})
      }
    },
    dispose(){noise.dispose();tracker.dispose()}
  }
}
