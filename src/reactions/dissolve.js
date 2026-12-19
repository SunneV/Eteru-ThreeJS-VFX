import * as T from 'three'
import {createActor} from '../actors/rig.js'
import {fxMaterial} from '../core/material.js'
import {instancedPlane} from '../core/geometry/instanced.js'
import {lcg} from '../core/rng.js'
import {sampleSurface,bakeCut,cutShader} from './dissolveSurface.js'

const {clamp}=T.MathUtils

// Rig materials belong to this particular take. Preserve their original
// lighting, toon ramp, cape animation and weapon recolouring callbacks.
function surfaceMask(root,extras,hue){
  const uCutPlane={value:new T.Vector4(0,0,0,10)},uToActor={value:new T.Matrix4()}
  const materials=new Set(),shadows=new Set()
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  const distance=new T.MeshDistanceMaterial()
  function attach(mesh){
    if(!mesh.isMesh)return
    if(mesh.name.startsWith('dummy_shadow'))shadows.add(mesh.material)
    else materials.add(mesh.material)
    if(mesh.castShadow){
      mesh.customDepthMaterial=depth
      mesh.customDistanceMaterial=distance
    }
  }
  root.traverse(attach)
  extras.forEach(attach)
  // disposeTree owns visible materials but does not walk custom shadow passes.
  root.getObjectByName('dummy_torso').material.addEventListener('dispose',()=>{
    depth.dispose()
    distance.dispose()
  })
  for(const mat of [...materials,depth,distance]){
    const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-surface-cut'
    mat.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer)
      Object.assign(shader.uniforms,{uCutPlane,uToActor,uCutHue:{value:hue}})
      shader.vertexShader='uniform mat4 uToActor; varying vec3 vSurface;\n'+shader.vertexShader
        .replace('#include <project_vertex>',`
          #include <project_vertex>
          vSurface=(uToActor*modelMatrix*vec4(transformed,1.)).xyz;
        `)
      shader.fragmentShader=cutShader+shader.fragmentShader
        .replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          float cutGap=uCutPlane.w-cutEdge(vSurface);
          if(cutGap<0.)discard;
        `)
        .replace('#include <tonemapping_fragment>',`
          float lip=1.-smoothstep(.013,.031,cutGap);
          float seam=1.-smoothstep(.026,.085,cutGap);
          gl_FragColor.rgb*=1.-.86*seam;
          gl_FragColor.rgb+=uCutHue*(2.6*lip+.42*exp(-19.*cutGap))+
            vec3(1.,.92,.76)*(1.-smoothstep(.002,.012,cutGap));
          #include <tonemapping_fragment>
        `)
    }
  }
  return (u,planes)=>{
    const side=u>=.5?1:0
    const f=clamp((u-(side?.58:.14))/.28,0,1)
    if(u<=.14||u>=.86){
      uCutPlane.value.set(0,0,0,10)
      return
    }
    root.updateWorldMatrix(true,false)
    uToActor.value.copy(root.matrixWorld).invert()
    uCutPlane.value.copy(planes[side](f))
    const visibility=side?f:1-f
    for(const mat of shadows)mat.opacity*=visibility
    // Additional world-space weapon lines use the same clipping plane.
    for(const mesh of extras)mesh.visible=visibility>0
  }
}

// Two copies of each sampled triangle point represent opposite sides of the
// portal. Both may be airborne during the interval when the rig is invisible.
function flakes(group,count,seed,hue,compact){
  const anchor=new T.InstancedBufferAttribute(new Float32Array(count*8),4)
  const spin=new T.InstancedBufferAttribute(new Float32Array(count*8),4)
  const random=lcg(seed^0x563ed)
  for(let i=0;i<count;i++){
    const a=6.28318*random(),speed=random(),size=random()
    spin.setXYZW(i,a,speed,size,1)
    spin.setXYZW(i+count,a,speed,size,-1)
  }
  const g=instancedPlane({count:2*count,attributes:{anchor,spin}})
  const uniforms={hue:{value:hue},phase:{value:0},trails:{value:compact?0:1}}
  const mat=fxMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertex:`
      attribute vec4 anchor,spin;
      uniform float phase,trails;
      varying vec2 uvFlake;
      varying float energy,turn;
      void main(){
        float age=(phase-anchor.w)*spin.w;
        float life=.18+.23*spin.y;
        float f=clamp(age/life,0.,1.);
        float arc=spin.x+f*(1.9+spin.z*1.6);
        float radius=f*(.32+.94*spin.y);
        float rise=f*(.34+1.23*spin.z)*clamp(.65*(2.76-anchor.y),.16,1.)-.19*f*f;
        vec3 p=anchor.xyz+vec3(radius*cos(arc),rise,radius*sin(arc));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float angle=spin.x+f*5.7;
        float s=sin(angle),c=cos(angle);
        turn=abs(sin(spin.x+f*12.));
        uvFlake=position.xy;
        float size=(.013+.038*spin.z*spin.z)*length(modelMatrix[0].xyz);
        energy=step(0.,age)*(1.-smoothstep(.04,.98,f))*(.45+.55*turn);
        vec2 stretch=vec2(.51+.49*turn,1.24+trails*1.53*sin(f*3.14159));
        mv.xy+=mat2(c,s,-s,c)*(position.xy*stretch)*size;
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`
      uniform vec3 hue;
      varying vec2 uvFlake;
      varying float energy,turn;
      void main(){
        float d=abs(uvFlake.x)+abs(uvFlake.y);
        float glint=1.-smoothstep(.07,.55,d);
        vec3 tint=hue*(1.24+turn)+vec3(.95,.74,.45)*glint;
        gl_FragColor=vec4(tint,energy*(glint+.58*exp(-3.*dot(uvFlake,uvFlake))));
      }`
  })
  const mesh=new T.Mesh(g,mat)
  mesh.name='Surface flakes'
  mesh.frustumCulled=false
  mesh.renderOrder=8
  group.add(mesh)
  let current
  return (u,cut)=>{
    mesh.visible=u>.14&&u<.86
    if(!mesh.visible)return
    if(current!==cut){
      current=cut
      anchor.array.set(cut.anchors)
      anchor.needsUpdate=true
    }
    uniforms.phase.value=u
  }
}

// A few unbroken threads cross the gap between the portals. Each has
// two real surface anchors and starts and ends at their own cut times.
function transfer(group,count,hue){
  const strands=7
  const origin=new T.InstancedBufferAttribute(new Float32Array(strands*4),4)
  const target=new T.InstancedBufferAttribute(new Float32Array(strands*4),4)
  const phase={value:0}
  const geometry=instancedPlane({count:strands,segX:48,attributes:{origin,target}})
  const material=fxMaterial({
    uniforms:{phase,hue:{value:hue}},transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertex:`
      attribute vec4 origin,target;
      uniform float phase;
      varying vec2 uvLine;
      varying float alive;
      vec3 path(float u,float n){
        float a=u*4.9+n*2.39996;
        float radius=sin(3.141593*u)*(.61+.056*n);
        vec3 p=mix(origin.xyz,target.xyz,u);
        p+=radius*vec3(sin(a),.73+.54*cos(a),cos(a));
        return (modelViewMatrix*vec4(p,1.)).xyz;
      }
      void main(){
        float n=float(gl_InstanceID);
        float age=(phase-origin.w)/(target.w-origin.w);
        alive=smoothstep(0.,.11,age)*(1.-smoothstep(.88,1.,age));
        float u=clamp(1.42*age-.42*(1.-uv.x),0.,1.);
        vec3 p=path(u,n);
        vec2 d=path(u+.01,n).xy-p.xy;
        vec2 axis=normalize(vec2(-d.y,d.x)+vec2(.000001,0.));
        float width=(.018-.00125*n)*length(modelMatrix[0].xyz);
        p.xy+=axis*(width*position.y);
        gl_Position=projectionMatrix*vec4(p,1.);
        uvLine=vec2(uv.x,position.y);
      }`,
    fragment:`
      uniform vec3 hue;
      varying vec2 uvLine;
      varying float alive;
      void main(){
        float center=1.-abs(uvLine.y);
        float tip=smoothstep(.72,.93,uvLine.x);
        float fade=uvLine.x*(1.-smoothstep(.94,1.,uvLine.x));
        gl_FragColor=vec4(hue*(1.+tip)+vec3(.86,.64,.34)*tip,alive*fade*center*center);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Portal threads'
  mesh.frustumCulled=false
  mesh.renderOrder=7
  group.add(mesh)
  let current
  return (u,cut)=>{
    mesh.visible=u>.14&&u<.86
    phase.value=u
    if(!mesh.visible||current===cut)return
    current=cut
    for(let i=0;i<strands;i++){
      const start=Math.floor(i*count/strands)*4
      origin.array.set(cut.anchors.subarray(start,start+4),i*4)
      const end=start+count*4
      target.array.set(cut.anchors.subarray(end,end+4),i*4)
    }
    origin.needsUpdate=true
    target.needsUpdate=true
  }
}

function createCut(group,rig,extras,seed,hue,compact,poses){
  const count=compact?64:384
  poses[0](.28)
  const samples=sampleSurface(rig.group,count,seed)
  const cuts=poses.map(pose=>bakeCut(rig,samples,count,pose))
  const mask=surfaceMask(rig.group,extras,hue)
  const emit=flakes(group,count,seed,hue,compact)
  const bridge=compact?null:transfer(group,count,hue)
  return (u,i)=>{
    const cut=cuts[i]
    mask(u,cut.planes)
    emit(u,cut)
    bridge?.(u,cut)
  }
}

export function dissolveSolo(group,r){
  const holder=new T.Group()
  holder.scale.setScalar(2.42)
  group.add(holder)
  const rig=createActor({as:'Dissolve subject',rotation:[0,-.56,0],
    rig:{weapon:'katana',cloak:true,style:'archmage_dusk',motions:[{clip:'idle_ready',at:[0,1]}]}})
  holder.add(rig.group)
  // Keep the shared actor ramps alive when an emitter is evicted by disposeTree.
  const owned=new Map()
  rig.group.traverse(o=>{
    if(!o.isMesh)return
    for(const key of ['map','gradientMap']){
      const tex=o.material[key]
      if(!tex?.userData.shared||tex.userData.cutCopy)continue
      if(!owned.has(tex)){
        const copy=tex.clone()
        copy.userData={cutCopy:true}
        copy.needsUpdate=true
        owned.set(tex,copy)
      }
      o.material[key]=owned.get(tex)
    }
  })
  const pose=u=>{
    rig.update(u*r.duration,r.duration)
    rig.group.visible=u<.42||u>.58
  }
  const cut=createCut(holder,rig,[],r.seed,new T.Color(r.colors[0]),r.lod>=2,[pose])
  return t=>{
    const u=clamp(t/r.duration,0,1)
    pose(u)
    cut(u,0)
  }
}

export function dissolveCombat(group,plan,cast,colors,extras=[]){
  const poses=plan.beats.map(b=>u=>cast.poseHero(b.start+u*(b.ready-b.start),b))
  const cut=createCut(group,cast.hero.rig,extras,plan.config.seed,colors[1],plan.config.compact,poses)
  return (t,pose)=>cut(pose?.u??1,pose?.b.i??0)
}
