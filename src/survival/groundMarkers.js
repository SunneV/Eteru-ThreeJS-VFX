// Pooled GPU ground markers (1: Red enemy danger, 2: Green heal, 3: Player guides),
// Garlic Pulse charging aura + soft wave ring, and native Combat Studio parabolic Magic Arrows.
// Uses only fxMaterial + native src/combat/surfaces.js strip() & src/combat/archery.js projectileMesh().
import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {strip} from '../combat/surfaces.js'
import {projectileMesh} from '../combat/archery.js'

const MAX_DANGER_ZONES=16
const MAX_DANGER_LANES=20
const MAX_HEAL_MARKERS=16
const MAX_PLAYER_ZONES=10
const MAX_MAGIC_ARROWS=20
const TRAIL_POINTS=12

const zoneVertex=`
  varying vec2 vXZ;
  void main(){
    vXZ=position.xz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }
`

// Mode 0 = radial impact circle, Mode 1 = directional cone wedge with uArcRad.
const dangerZoneFragment=`
  uniform float uTime,uProgress,uArcRad,uMode,uAlpha;
  uniform vec3 uFillCol,uRimCol;
  varying vec2 vXZ;
  void main(){
    float r=length(vXZ);
    if(r>1.02||uAlpha<=0.001)discard;
    float sector=1.0;
    float edgeLine=0.0;
    if(uMode>0.5){
      float halfArc=clamp(uArcRad*0.5,0.12,3.14159);
      float absAng=abs(atan(vXZ.x,vXZ.y));
      sector=1.0-smoothstep(halfArc-0.04,halfArc+0.02,absAng);
      if(sector<=0.001)discard;
      edgeLine=(1.0-smoothstep(0.0,0.045,abs(absAng-halfArc)))*smoothstep(0.08,0.16,r)*(1.0-smoothstep(0.95,1.0,r));
    }
    float outerMask=1.0-smoothstep(0.96,1.0,r);
    float outerRim=smoothstep(0.89,0.955,r)*outerMask;
    float fillLimit=clamp(uProgress,0.0,1.0);
    float filled=(1.0-smoothstep(fillLimit-0.03,fillLimit+0.02,r))*outerMask;
    float leadRing=(1.0-smoothstep(0.0,0.048,abs(r-fillLimit)))*outerMask*step(0.04,fillLimit);
    float imminent=smoothstep(0.82,1.0,fillLimit);
    float pulse=0.86+0.14*sin(uTime*(9.0+imminent*10.0));
    float a=(0.11*outerMask+0.34*filled+0.55*leadRing+0.62*outerRim+0.42*edgeLine+0.25*imminent*outerMask)*sector*pulse*uAlpha;
    vec3 col=mix(uFillCol,uRimCol,clamp(leadRing*0.85+outerRim*0.75+edgeLine*0.65+imminent*0.4,0.0,1.0));
    gl_FragColor=vec4(col*a*1.35,a);
  }
`

const laneFragment=`
  uniform float uTime,uAlpha;
  varying vec2 vXZ;
  void main(){
    if(uAlpha<=0.001)discard;
    float x=vXZ.x; // -0.5..+0.5 across lane width
    float z=vXZ.y; // 0..1 forward from orb along velocity
    float sideFade=1.0-smoothstep(0.28,0.49,abs(x));
    float border=(1.0-smoothstep(0.0,0.055,abs(abs(x)-0.36)))*(1.0-smoothstep(0.88,1.0,z));
    float scroll=fract(z*3.5-uTime*3.6);
    float chevron=1.0-smoothstep(0.0,0.16,abs(scroll-0.5-abs(x)*0.55));
    float orbFoot=1.0-smoothstep(0.20,0.34,length(vec2(x*2.1,(z-0.07)*5.2)));
    float endFade=1.0-smoothstep(0.75,1.0,z);
    float a=(0.18*sideFade*endFade+0.38*border+0.30*chevron*sideFade*endFade+0.55*orbFoot)*uAlpha;
    vec3 col=mix(vec3(1.0,0.18,0.28),vec3(1.0,0.72,0.76),clamp(chevron*0.5+orbFoot*0.75+border*0.3,0.0,1.0));
    gl_FragColor=vec4(col*a*1.3,a);
  }
`

const healFragment=`
  uniform float uTime,uProgress,uMode,uAlpha;
  varying vec2 vXZ;
  void main(){
    float r=length(vXZ);
    if(r>1.02||uAlpha<=0.001)discard;
    float a=0.0;
    vec3 baseCol=vec3(0.22,0.94,0.55);
    vec3 rimCol=vec3(0.72,1.0,0.85);
    if(uMode<0.5){
      float outer=1.0-smoothstep(0.94,1.0,r);
      float rim=smoothstep(0.80,0.92,r)*outer;
      float chargeFill=step(0.01,uProgress)*(1.0-smoothstep(uProgress-0.04,uProgress+0.02,r))*0.24;
      float pulse=0.82+0.18*sin(uTime*3.8);
      a=(0.12*outer+rim*0.52+chargeFill)*pulse*uAlpha;
    }else{
      float ringPos=clamp(uProgress,0.0,1.0);
      float ring=(1.0-smoothstep(0.0,0.14,abs(r-ringPos)))*(1.0-ringPos*0.65);
      float glow=(1.0-smoothstep(0.0,ringPos+0.05,r))*0.14*(1.0-ringPos);
      a=(ring*0.85+glow)*uAlpha;
    }
    vec3 col=mix(baseCol,rimCol,smoothstep(0.55,1.0,r));
    gl_FragColor=vec4(col*a*1.25,a);
  }
`

const garlicFragment=`
  uniform float uTime,uCharge,uWave,uWaveAlpha,uShowGuide;
  varying vec2 vXZ;
  void main(){
    float r=length(vXZ);
    if(r>1.04)discard;
    vec3 baseMint=vec3(0.53,1.0,0.83);
    vec3 hotIvory=vec3(0.91,1.0,0.96);

    float a=0.0;
    float mixHot=0.0;
    if(uShowGuide>0.5){
      float guide=smoothstep(0.93,0.97,r)*(1.0-smoothstep(0.975,1.0,r));
      float fillEdge=clamp(uCharge,0.0,1.0);
      float fillMask=(1.0-smoothstep(fillEdge-0.04,fillEdge+0.02,r));
      float fillRim=(1.0-smoothstep(0.0,0.045,abs(r-fillEdge)))*step(0.06,fillEdge)*step(fillEdge,0.99);
      float breath=0.86+0.14*sin(uTime*4.2);
      a+=((0.055*fillMask+0.18*fillRim)*breath+guide*0.26);
      mixHot=max(mixHot,guide*0.45+fillRim*0.6);
    }

    if(uWaveAlpha>0.001){
      float wp=clamp(uWave,0.0,1.0);
      float outerW=exp(-pow((r-wp)/0.075,2.0));
      float innerTrail=exp(-pow((r-wp*0.76)/0.11,2.0))*0.42;
      float softDisc=(1.0-smoothstep(0.0,wp+0.05,r))*0.10;
      float ripple=0.90+0.10*sin(atan(vXZ.x,vXZ.y)*12.0+uTime*6.0);
      a+=(outerW*0.72+innerTrail+softDisc)*ripple*uWaveAlpha;
      mixHot=max(mixHot,outerW*0.85);
    }

    if(a<=0.001)discard;
    vec3 col=mix(baseMint,hotIvory,clamp(mixHot,0.0,1.0));
    gl_FragColor=vec4(col*a*1.15,a);
  }
`

function makeZonePool(parent,geo,fragment,count,y,fillHex,rimHex){
  const slots=Array.from({length:count},()=>{
    const uniforms={
      uTime:{value:0},
      uProgress:{value:0},
      uArcRad:{value:Math.PI/3},
      uMode:{value:0},
      uAlpha:{value:0},
      uFillCol:{value:new T.Color(fillHex)},
      uRimCol:{value:new T.Color(rimHex)}
    }
    const mat=fxMaterial({
      uniforms,
      colorspace:true,
      transparent:true,
      depthWrite:false,
      blending:T.AdditiveBlending,
      side:T.DoubleSide,
      vertex:zoneVertex,
      fragment
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.position.y=y
    mesh.visible=false
    mesh.renderOrder=2
    mesh.frustumCulled=false
    parent.add(mesh)
    return {mesh,uniforms,mat}
  })
  return {
    slots,
    dispose(){
      for(const s of slots){parent.remove(s.mesh);s.mat.dispose()}
    }
  }
}

export function createGroundMarkerSystem(parent){
  const discGeo=new T.PlaneGeometry(2,2,1,1).rotateX(-Math.PI*0.5)
  const laneGeo=new T.PlaneGeometry(1,1,1,1).rotateX(-Math.PI*0.5)
  laneGeo.translate(0,0,0.5) // origin at projectile foot, extends along +Z

  const dangerPool=makeZonePool(parent,discGeo,dangerZoneFragment,MAX_DANGER_ZONES,0.029,'#ff3548','#ff9ca6')
  const playerPool=makeZonePool(parent,discGeo,dangerZoneFragment,MAX_PLAYER_ZONES,0.027,'#ffaa42','#fff0b8')

  const laneSlots=Array.from({length:MAX_DANGER_LANES},()=>{
    const uniforms={uTime:{value:0},uAlpha:{value:0}}
    const mat=fxMaterial({
      uniforms,
      colorspace:true,
      transparent:true,
      depthWrite:false,
      blending:T.AdditiveBlending,
      side:T.DoubleSide,
      vertex:zoneVertex,
      fragment:laneFragment
    })
    const mesh=new T.Mesh(laneGeo,mat)
    mesh.position.y=0.026
    mesh.visible=false
    mesh.renderOrder=2
    mesh.frustumCulled=false
    parent.add(mesh)
    return {mesh,uniforms,mat}
  })

  const healSlots=Array.from({length:MAX_HEAL_MARKERS},()=>{
    const uniforms={uTime:{value:0},uProgress:{value:0},uMode:{value:0},uAlpha:{value:0}}
    const mat=fxMaterial({
      uniforms,
      colorspace:true,
      transparent:true,
      depthWrite:false,
      blending:T.AdditiveBlending,
      side:T.DoubleSide,
      vertex:zoneVertex,
      fragment:healFragment
    })
    const mesh=new T.Mesh(discGeo,mat)
    mesh.position.y=0.028
    mesh.visible=false
    mesh.renderOrder=2
    mesh.frustumCulled=false
    parent.add(mesh)
    return {mesh,uniforms,mat}
  })

  function sync(elapsed,markers,dangerZones=[],enemyOrbs=[],healZones=[],healPulses=[],playerZones=[]){
    const showDanger=markers?.danger!==false
    const showHeal=markers?.heal!==false
    const showPlayer=markers?.player!==false

    // 1. Red enemy danger cones & impact circles
    for(let i=0;i<dangerPool.slots.length;i++){
      const s=dangerPool.slots[i]
      const z=showDanger?dangerZones[i]:null
      if(!z){s.mesh.visible=false;continue}
      s.mesh.visible=true
      s.mesh.position.set(z.x,0.029,z.z)
      s.mesh.rotation.y=z.angle||0
      s.mesh.scale.setScalar(Math.max(0.5,z.radius||2.0))
      s.uniforms.uTime.value=elapsed
      s.uniforms.uProgress.value=Math.max(0,Math.min(1,z.progress??(z.t/Math.max(0.01,z.dur||0.6))))
      s.uniforms.uArcRad.value=z.arcRad||Math.PI*0.26
      s.uniforms.uMode.value=z.shape==='cone'?1:0
      s.uniforms.uAlpha.value=z.alpha??1.0
    }

    // 1b. Red enemy projectile corridors + orb footprints
    let li=0
    if(showDanger){
      for(let i=0;i<enemyOrbs.length&&li<laneSlots.length;i++){
        const o=enemyOrbs[i]
        if(o.reflected)continue
        const s=laneSlots[li++]
        const spd=Math.hypot(o.vx,o.vz)
        s.mesh.visible=true
        s.mesh.position.set(o.x,0.026,o.z)
        s.mesh.rotation.y=spd>0.01?Math.atan2(o.vx,o.vz):0
        s.mesh.scale.set(1.15,1,Math.min(6.2,Math.max(2.8,spd*0.95)))
        s.uniforms.uTime.value=elapsed
        s.uniforms.uAlpha.value=0.92
      }
    }
    for(;li<laneSlots.length;li++)laneSlots[li].mesh.visible=false

    // 2. Green healing halos & expanding heal pulses
    let hi=0
    if(showHeal){
      for(let i=0;i<healZones.length&&hi<healSlots.length;i++){
        const h=healZones[i]
        const s=healSlots[hi++]
        s.mesh.visible=true
        s.mesh.position.set(h.x,0.028,h.z)
        s.mesh.scale.setScalar(Math.max(0.6,h.radius||1.2))
        s.uniforms.uTime.value=elapsed
        s.uniforms.uMode.value=0
        s.uniforms.uProgress.value=Math.max(0,Math.min(1,h.progress||0))
        s.uniforms.uAlpha.value=h.alpha??0.92
      }
      for(let i=0;i<healPulses.length&&hi<healSlots.length;i++){
        const p=healPulses[i]
        const s=healSlots[hi++]
        s.mesh.visible=true
        s.mesh.position.set(p.x,0.030,p.z)
        s.mesh.scale.setScalar(Math.max(0.8,p.radius||2.2))
        s.uniforms.uTime.value=elapsed
        s.uniforms.uMode.value=1
        s.uniforms.uProgress.value=Math.max(0,Math.min(1,p.t/Math.max(0.01,p.dur||0.65)))
        s.uniforms.uAlpha.value=1.0
      }
    }
    for(;hi<healSlots.length;hi++)healSlots[hi].mesh.visible=false

    // 3. Friendly player telegraphs (Meteor / Lightning)
    for(let i=0;i<playerPool.slots.length;i++){
      const s=playerPool.slots[i]
      const z=showPlayer?playerZones[i]:null
      if(!z){s.mesh.visible=false;continue}
      s.mesh.visible=true
      s.mesh.position.set(z.x,0.027,z.z)
      s.mesh.rotation.y=0
      s.mesh.scale.setScalar(Math.max(0.5,z.radius||2.0))
      s.uniforms.uTime.value=elapsed
      s.uniforms.uProgress.value=Math.max(0,Math.min(1,z.t/Math.max(0.01,z.dur||0.8)))
      s.uniforms.uMode.value=0
      s.uniforms.uAlpha.value=0.95
      if(z.hazardType==='lightning'){
        s.uniforms.uFillCol.value.set('#58dcff')
        s.uniforms.uRimCol.value.set('#e2fbff')
      }else{
        s.uniforms.uFillCol.value.set('#ff8f3a')
        s.uniforms.uRimCol.value.set('#fff0c2')
      }
    }
  }

  function dispose(){
    dangerPool.dispose()
    playerPool.dispose()
    for(const s of laneSlots){parent.remove(s.mesh);s.mat.dispose()}
    for(const s of healSlots){parent.remove(s.mesh);s.mat.dispose()}
    discGeo.dispose()
    laneGeo.dispose()
  }

  return {sync,dispose}
}

export function createGarlicWaveVisual(parent){
  const geo=new T.PlaneGeometry(2,2,1,1).rotateX(-Math.PI*0.5)
  const uniforms={
    uTime:{value:0},
    uCharge:{value:0},
    uWave:{value:0},
    uWaveAlpha:{value:0},
    uShowGuide:{value:1}
  }
  const mat=fxMaterial({
    uniforms,
    colorspace:true,
    transparent:true,
    depthWrite:false,
    blending:T.AdditiveBlending,
    side:T.DoubleSide,
    vertex:zoneVertex,
    fragment:garlicFragment
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.position.y=0.031
  mesh.renderOrder=3
  mesh.visible=false
  mesh.frustumCulled=false
  parent.add(mesh)

  function update(elapsed,px,pz,range,charge,waveProgress,waveAlpha,showGuide=true){
    const active=range>0.1&&(showGuide||waveAlpha>0.005)
    mesh.visible=active
    if(!active)return
    mesh.position.set(px,0.031,pz)
    mesh.scale.setScalar(range)
    uniforms.uTime.value=elapsed
    uniforms.uCharge.value=Math.max(0,Math.min(1,charge||0))
    uniforms.uWave.value=Math.max(0,Math.min(1,waveProgress||0))
    uniforms.uWaveAlpha.value=Math.max(0,Math.min(1,waveAlpha||0))
    uniforms.uShowGuide.value=showGuide?1:0
  }

  function dispose(){
    parent.remove(mesh)
    geo.dispose()
    mat.dispose()
  }

  return {update,dispose}
}

// Reuses native Combat Studio projectileMesh('arrow') + strip() energy ribbon trails.
export function createParabolicArrowPool(parent,palette){
  const upVec=new T.Vector3(0,1,0)
  const slots=Array.from({length:MAX_MAGIC_ARROWS},()=>{
    const dart=projectileMesh(parent,'arrow',palette)
    dart.visible=false
    dart.scale.setScalar(1.38)
    const ribbon=strip(parent,palette,1,TRAIL_POINTS-1)
    return {dart,ribbon}
  })

  function sync(arrows=[],elapsed=0){
    for(let i=0;i<slots.length;i++){
      const s=slots[i]
      const a=arrows[i]
      if(!a){
        s.dart.visible=false
        s.ribbon.draw(elapsed,0,()=>{})
        continue
      }
      s.dart.visible=true
      s.dart.position.set(a.x,a.y,a.z)
      if(Math.abs(a.vx)+Math.abs(a.vy)+Math.abs(a.vz)>1e-3){
        s.dart.lookAt(a.x+a.vx,a.y+a.vy,a.z+a.vz)
      }
      const trail=a.trail
      if(trail&&trail.length>=2){
        const n=trail.length-1
        s.ribbon.draw(elapsed,0.92,(u,lo,hi)=>{
          const f=u*n
          const i0=Math.min(n,Math.floor(f))
          const i1=Math.min(n,i0+1)
          const t=f-i0
          const p0=trail[i0],p1=trail[i1]
          const px=p0.x+(p1.x-p0.x)*t
          const py=p0.y+(p1.y-p0.y)*t
          const pz=p0.z+(p1.z-p0.z)*t
          const halfW=(0.04+0.13*u)*Math.sin(Math.min(1,u*1.12)*Math.PI)
          lo.set(px,py-halfW,pz)
          hi.set(px,py+halfW,pz)
          if(Math.abs(a.vy)>0.2){
            lo.addScaledVector(upVec,0)
          }
        })
      }else{
        s.ribbon.draw(elapsed,0,()=>{})
      }
    }
  }

  function reset(){
    for(const s of slots){
      s.dart.visible=false
      s.ribbon.draw(0,0,()=>{})
    }
  }

  function dispose(){
    for(const s of slots){
      parent.remove(s.dart)
      parent.remove(s.ribbon.mesh)
      s.ribbon.mesh.geometry.dispose()
      s.ribbon.mesh.material.dispose()
    }
  }

  return {sync,reset,dispose}
}
