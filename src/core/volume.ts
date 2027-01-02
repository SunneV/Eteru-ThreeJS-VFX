import type {BlockFrame} from './frameTypes.js'
import {fields} from './volumeFields.js'
import {kinetic} from './kinetic.js'

export const volumeVertex=`
  varying vec3 vEye,vExit;
  void main(){
    vExit=position;
    vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`

export function noiseVolume(ctx){
  const T=ctx.T,rng=ctx.jumpRng(617)
  const data=new Uint8Array(32*32*32*4)
  for(let i=0;i<data.length;i++)data[i]=rng()*255
  const texture=new T.Data3DTexture(data,32,32,32)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping
  texture.needsUpdate=true
  return texture
}

const fragment=(key,steps)=>`
  uniform highp sampler3D fieldMap;
  uniform mat4 modelViewMatrix,projectionMatrix;
  uniform float phase,opacity,uClock,offset,side,yaw,turns;
  uniform vec3 dark,mid,high;
  varying vec3 vEye,vExit;
  float saturate(float x){return clamp(x,0.,1.);}
  vec2 spin(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
  vec3 flow(vec3 p){return texture(fieldMap,(p+offset)/32.).xyz-.5;}
  vec3 warp(vec3 p){
    vec3 n=flow(p);
    vec3 m=flow(p*2.35+2.18*n+vec3(0.,uClock*.4,0.));
    return n+.58*m+.30*flow(p*5.73+1.79*m+2.1*n);
  }
  vec4 field(vec3 p){
    ${fields[key]}
  }
  void main(){
    vec3 ray=normalize(vExit-vEye);
    vec3 inv=1./(ray+.000001);
    vec3 plane=min((-1.-vEye)*inv,(1.-vEye)*inv);
    float start=max(0.,max(plane.x,max(plane.y,plane.z)));
    float stepSize=max(.00001,length(vExit-vEye)-start)/float(${steps});
    vec3 delta=ray*stepSize;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 p=vEye+ray*start+delta*(.35+.3*jitter);
    vec3 first=p;
    vec4 sum=vec4(0.);
    for(int i=0;i<${steps};i++,p+=delta){
      float edge=max(abs(p.x),max(abs(p.y),abs(p.z)));
      vec4 f=field(p);
      float a=1.-exp(-max(0.,f.a)*stepSize*(1.-smoothstep(.88,1.,edge)));
      if(sum.a<.036)first=p;
      sum+=(1.-sum.a)*vec4(f.rgb*a,a);
      if(sum.a>.987)break;
    }
    if(sum.a*opacity<.005)discard;
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(first,1.);
    gl_FragDepth=.5+.5*clip.z/clip.w;
    gl_FragColor=vec4(sum.rgb/max(sum.a,.0001),sum.a*opacity);
  }`

const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
const replaces=new Set(['sun','storm','crystal','steam','dust','haze','horizon','gates','mantle'])
export function shadeVolume(ctx,params,builder){
  const {T,group}=ctx,key=params.medium
  const base=replaces.has(key)||key==='ice'?null:builder(ctx,params)
  const accents=kinetic(ctx,params)
  if(!Object.hasOwn(fields,key))return {
    update(t,extra){base?.update(t,extra);accents?.update(t,extra)},
    dispose(){base?.dispose();accents?.dispose()}
  }
  const noise=noiseVolume(ctx)
  const geo=new T.BoxGeometry(2,2,2)
  // The volume shader only shades inside this transformed unit box.
  geo.computeBoundingSphere()
  const vector=()=>new T.Vector3()
  const a=vector(),b=vector(),dir=vector(),light=vector(),x=new T.Vector3(1,0,0),z=new T.Vector3(0,0,1)
  const luminous=['sun','storm','crystal','breaker','collision','mantle','gates'].includes(key)
  const color=i=>new T.Color(ctx.palette[i])
  function make(side){
    const uniforms={
      fieldMap:{value:noise},uClock:{value:0},phase:{value:0},opacity:{value:0},
      side:{value:side},offset:{value:(ctx.seed%409)/23},dark:{value:color(0)},
      mid:{value:color(1)},high:{value:color(2)},yaw:{value:(params.yaw??0)*Math.PI/180},
      turns:{value:params.turns??1}
    }
    const mat=ctx.material({vertex:volumeVertex,fragment:fragment(key,[46,34,22,14][ctx.lod]),
      uniforms,side:T.BackSide,transparent:true,depthWrite:false,blending:T.NormalBlending})
    const mesh=new T.Mesh(geo,mat)
    mesh.name='volume-'+key
    mesh.renderOrder=key==='breaker'?6:key==='glass'||key==='script'?2:8
    group.add(mesh)
    return {mesh,uniforms,side}
  }
  const volumes=key==='gates'?[make(-1),make(1)]:[make(1)]
  const anchor=(ref,v,t)=>{
    if(!ref)return false
    const xyz=ctx.anchors?.sample?.(ref,t)??ctx.anchors?.get?.(ref)
    if(!xyz)return false
    group.worldToLocal(v.fromArray(xyz))
    return true
  }
  function update(t,extra:BlockFrame={}){
    base?.update(t,extra)
    accents?.update(t,extra)
    const p=Math.max(0,Math.min(1,t/ctx.duration)),ts=extra.tScene??t
    const rise=smooth(0,.32,p),env=smooth(0,.09,p)*(1-smooth(.73,1,p))
    const r=params.radius??params.maxRadius??1
    for(const {mesh,uniforms,side} of volumes){
      const o=mesh.position,k=mesh.scale
      o.set(0,0,0)
      let alpha=env
      switch(key){
        case 'steam':case 'dust':case 'haze':{
          const extent=r*(.23+1.64*smooth(0,.68,p))
          o.set(.22*r*Math.sin(p*3.1),params.rise*p*.72,.24*r*p)
          k.set(extent,extent*.93,extent)
          alpha*=Math.min(1,params.density)
          break
        }
        case 'sun':case 'storm':case 'crystal':
          o.y=1.3
          k.setScalar(r*(.09+1.57*smooth(0,.87,p)))
          alpha=smooth(0,.05,p)*(1-smooth(.88,1,p))
          break
        case 'horizon':
          o.y=1.4
          k.setScalar(params.coreRadius*3.2*(.04+smooth(.0,.44,p)))
          mesh.rotation.set(.15,.16*Math.sin(t*2.),-.24)
          break
        case 'gates':
          o.set(0,1.4,side*params.separation*(.18+.32*rise))
          k.set(params.vortexDepth*.41,params.vortexRadius*1.27,params.vortexRadius*1.27).multiplyScalar(.16+.84*rise)
          break
        case 'breaker':
          k.set(r*1.5,params.coilHeight*.67,r*1.5)
          o.y=params.coilHeight*.54
          alpha*=.84
          break
        case 'mantle':
          k.set(r*1.65,r*2.15,r*1.65).multiplyScalar(.31+rise*.69)
          o.y=r*.79
          alpha*=.74
          break
        case 'ion':case 'collision':case 'edge':{
          if(!anchor(params.from,a,ts))a.set(-3,1.4,0)
          if(!anchor(params.to,b,ts))b.set(3,1.4,0)
          dir.subVectors(b,a)
          const length=Math.max(.001,dir.length())
          o.lerpVectors(a,b,key==='edge'?smooth(0,.65,p):key==='collision'?params.clashRatio+.06*Math.sin(p*Math.PI*6):.5)
          if(key==='ion'){
            mesh.quaternion.setFromUnitVectors(z,dir.normalize())
            k.set(params.width*4,params.width*4,length*.55)
          }else if(key==='collision'){
            mesh.quaternion.setFromUnitVectors(x,dir.normalize())
            k.setScalar(params.sphereRadius*(1.9+1.46*smooth(.72,.96,p)))
            alpha=smooth(0,.16,p)*(1-smooth(.93,1,p))
          }else{
            mesh.quaternion.setFromUnitVectors(z,dir.normalize())
            k.set(r*1.7,r*1.7,r*.55)
          }
          break
        }
        case 'fault':
          k.set(r*1.15,2.4,r*1.15).multiplyScalar(.08+.92*rise)
          o.y=k.y*.5
          break
        case 'glass':case 'script':
          k.set(r*1.56,r*1.56,r*.56).multiplyScalar(.09+.91*rise)
          mesh.rotation.set((params.pitch??(params.tiltX??90)-90)*Math.PI/180,(params.yaw??params.tiltY??0)*Math.PI/180,0,'YXZ')
          break
      }
      uniforms.uClock.value=t
      uniforms.phase.value=p
      uniforms.opacity.value=alpha
      mesh.visible=alpha>.001
      if(mesh.visible&&luminous){
        group.localToWorld(light.copy(o))
        ctx.emitLight({position:light.toArray(),color:ctx.palette[1],intensity:alpha*k.x*6,distance:8+k.x})
      }
    }
  }
  return {update,dispose(){
    base?.dispose?.();accents?.dispose()
    for(const {mesh} of volumes){mesh.removeFromParent();mesh.material.dispose()}
    geo.dispose();noise.dispose()
  }}
}
