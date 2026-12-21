// Native Eteru-ThreeJS-VFX combat VFX adapter for Eteru Survival.
// Features an exact live 60°–360° Eteru Slash crescent ground range indicator,
// pooled concurrent 3D Combat Studio slash ribbons, travelling Aether Waves,
// seals, energy volumes, sparks, forked lightning and hex barrier overlay.
import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {strip,seal,sparks} from '../combat/surfaces.js'
import {volume} from '../combat/volume.js'
import {createLightning} from '../combat/lightning.js'
import {createBarrierOverlay} from '../combat/barrierOverlay.js'
import {barrierCatalog} from '../combat/barrierCatalog.js'
import {createGarlicWaveVisual,createGroundMarkerSystem,createParabolicArrowPool} from './groundMarkers.js'

const UP=new T.Vector3(0,1,0)
const FWD=new T.Vector3(0,0,1)
const toColors=arr=>arr.map(c=>new T.Color(c))

const SLASH_PALETTE=toColors(['#400c12','#e8442a','#ffaa42','#fff7d6','#ff6d3d','#ffe8a2'])
const EVO_PALETTE=toColors(['#3c0b24','#ff4458','#ffd36e','#ffffff','#ff9c42','#fff7d6'])
const FROST_PALETTE=toColors(['#0b245c','#1a88e5','#58e2ff','#e6ffff','#6ee7ff','#d6ffff'])
const STORM_PALETTE=toColors(['#141e4f','#5078ff','#b4c8ff','#ffffff','#7da0ff','#e8eeff'])
const VORTEX_PALETTE=toColors(['#280e48','#7c38dc','#c888ff','#fff5ff','#9c60ff','#ebd6ff'])
const GOLD_PALETTE=toColors(['#422a08','#e89e24','#ffd86b','#fff9dc','#ffbb48','#ffffff'])

const TRAIL_LEN=40
const SLASH_POOL_SIZE=6
const WAVE_POOL_SIZE=6

// 7 cone-conforming directional slash patterns (horizontal, diagonal, overhead, X-cross).
// Every pattern stays strictly clamped to the cone's horizontal arcRad & range.
const SLASH_PATTERNS=[
  {name:'lr',sign:1,baseY:0.78,rollLift:0.08,arcLift:0.06,clip:'sword_horizontal_slash'},
  {name:'rl',sign:-1,baseY:0.84,rollLift:-0.09,arcLift:0.05,clip:'sword_horizontal_slash'},
  {name:'diag_up',sign:1,baseY:0.66,rollLift:0.34,arcLift:0.14,clip:'sword_rising_cut'},
  {name:'diag_dn',sign:-1,baseY:1.06,rollLift:-0.36,arcLift:0.10,clip:'sword_overhead_cleave'},
  {name:'overhead',sign:1,baseY:1.22,rollLift:0.0,arcLift:0.46,overhead:true,clip:'sword_overhead_cleave'},
  {name:'uppercut',sign:-1,baseY:0.56,rollLift:0.42,arcLift:0.22,clip:'sword_rising_cut'},
  {name:'xcross',sign:1,baseY:0.88,rollLift:0.38,arcLift:0.12,cross:true,clip:'sword_overhead_cleave'}
]

function pickSlashColors(traits){
  if(!traits)return {main:'#ff9e52',edge:'#ffe8a8',palette:SLASH_PALETTE}
  if(traits.frost_edge)return {main:'#58dcff',edge:'#d8ffff',palette:FROST_PALETTE}
  if(traits.vortex_draw)return {main:'#c888ff',edge:'#f2e0ff',palette:VORTEX_PALETTE}
  if(traits.storm_arc)return {main:'#8cb2ff',edge:'#eef4ff',palette:STORM_PALETTE}
  if(traits.aether_wave)return {main:'#62e4ff',edge:'#e8ffff',palette:FROST_PALETTE}
  if(traits.cinder_burn)return {main:'#ff6e32',edge:'#ffe294',palette:SLASH_PALETTE}
  return {main:'#ff9e52',edge:'#ffe8a8',palette:SLASH_PALETTE}
}

// Live ground crescent indicator showing Eteru Slash's exact current angle, reach & thickness.
function createCrescentTelegraph(parent){
  const geo=new T.PlaneGeometry(2,2,1,1).rotateX(-Math.PI*0.5)
  const uniforms={
    uTime:{value:0},
    uArcRad:{value:Math.PI/3},
    uInnerRatio:{value:0.42},
    uCharge:{value:0.5},
    uFlash:{value:0},
    uColor:{value:new T.Color('#ff9e52')},
    uEdgeColor:{value:new T.Color('#ffe8a8')}
  }
  const mat=fxMaterial({
    uniforms,
    colorspace:true,
    transparent:true,
    depthWrite:false,
    blending:T.AdditiveBlending,
    side:T.DoubleSide,
    vertex:`
      varying vec2 vXZ;
      void main(){
        vXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragment:`
      uniform float uTime,uArcRad,uInnerRatio,uCharge,uFlash;
      uniform vec3 uColor,uEdgeColor;
      varying vec2 vXZ;
      void main(){
        float r=length(vXZ);
        if(r>1.02||r<0.05)discard;
        float halfArc=clamp(uArcRad*0.5,0.12,3.14159);
        float isFull=step(3.11,halfArc);
        float ang=atan(vXZ.x,vXZ.y);
        float absAng=abs(ang);
        float sector=mix(1.0-smoothstep(halfArc-0.055,halfArc+0.015,absAng),1.0,isFull);
        if(sector<=0.001)discard;

        // Taper inner edge outward toward tips for a sleek crescent-moon shape.
        float uTip=mix(clamp(absAng/max(0.05,halfArc),0.0,1.0),0.0,isFull);
        float innerR=mix(uInnerRatio,0.92,uTip*uTip);
        float outerMask=1.0-smoothstep(0.95,1.0,r);
        float innerMask=smoothstep(innerR-0.035,innerR+0.025,r);
        float body=outerMask*innerMask*sector;

        // Luminous outer crescent rim, subtle inner arc, and 60° wedge side guidelines.
        float outerRim=smoothstep(0.91,0.965,r)*outerMask*sector;
        float innerRim=(1.0-smoothstep(0.0,0.032,abs(r-innerR)))*sector*(1.0-uTip*0.65);
        float sideLine=(1.0-isFull)*(1.0-smoothstep(0.0,0.042,abs(absAng-halfArc)))*smoothstep(0.18,0.28,r)*outerMask;

        // Subtle charge sweep filling outward as the next auto-Slash readies.
        float fillLine=smoothstep(0.0,0.05,r-innerR)*step(r,mix(innerR,0.96,uCharge))*sector;
        float pulse=0.88+0.12*sin(uTime*3.2);

        float alpha=(body*0.10+fillLine*0.07+outerRim*0.38+innerRim*0.18+sideLine*0.22)*pulse+body*uFlash*0.28;
        vec3 col=mix(uColor,uEdgeColor,clamp(outerRim*0.85+innerRim*0.5+uFlash*0.65,0.0,1.0));
        gl_FragColor=vec4(col*alpha,alpha);
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.position.y=0.025
  mesh.renderOrder=2
  mesh.frustumCulled=false
  parent.add(mesh)
  return {mesh,uniforms,dispose(){geo.dispose();mat.dispose();parent.remove(mesh)}}
}

// Lightweight travelling Aether Wave crescent arc mesh for the aether_wave property.
function createWaveArcPool(parent){
  const geo=new T.PlaneGeometry(2,2,1,1).rotateX(-Math.PI*0.5)
  const slots=Array.from({length:WAVE_POOL_SIZE},()=>{
    const uniforms={
      uArcRad:{value:Math.PI/3},
      uAlpha:{value:0},
      uColor:{value:new T.Color('#62e4ff')}
    }
    const mat=fxMaterial({
      uniforms,
      colorspace:true,
      transparent:true,
      depthWrite:false,
      blending:T.AdditiveBlending,
      side:T.DoubleSide,
      vertex:`
        varying vec2 vXZ;
        void main(){
          vXZ=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragment:`
        uniform float uArcRad,uAlpha;
        uniform vec3 uColor;
        varying vec2 vXZ;
        void main(){
          float r=length(vXZ);
          if(r>1.02||r<0.25||uAlpha<=0.001)discard;
          float halfArc=clamp(uArcRad*0.5,0.18,1.9);
          float ang=atan(vXZ.x,vXZ.y);
          float absAng=abs(ang);
          float sector=1.0-smoothstep(halfArc-0.08,halfArc,absAng);
          float uTip=clamp(absAng/max(0.05,halfArc),0.0,1.0);
          float innerR=mix(0.56,0.95,uTip*uTip);
          float body=smoothstep(innerR-0.06,innerR+0.04,r)*(1.0-smoothstep(0.92,1.0,r))*sector;
          float rim=smoothstep(0.82,0.94,r)*(1.0-smoothstep(0.95,1.0,r))*sector;
          vec3 col=mix(uColor,vec3(1.0),rim*0.75);
          float a=(body*0.78+rim*0.85)*uAlpha;
          gl_FragColor=vec4(col*a*1.45,a);
        }
      `
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.visible=false
    mesh.frustumCulled=false
    parent.add(mesh)
    return {mesh,uniforms,mat}
  })
  return {
    sync(waves){
      for(let i=0;i<slots.length;i++){
        const slot=slots[i]
        const w=waves?.[i]
        if(!w){slot.mesh.visible=false;continue}
        slot.mesh.visible=true
        slot.mesh.position.set(w.x,0.72,w.z)
        slot.mesh.rotation.y=w.angle
        slot.mesh.scale.setScalar(w.radius)
        slot.uniforms.uArcRad.value=w.arcRad
        slot.uniforms.uAlpha.value=Math.max(0,1-w.age/w.life)
      }
    },
    dispose(){
      for(const s of slots){parent.remove(s.mesh);s.mat.dispose()}
      geo.dispose()
    }
  }
}

// Tiny crisp green Dash & cyan/gold Shield micro-dots right beneath the Knight's feet.
function createUnderfootIndicators(parent){
  const geo=new T.PlaneGeometry(2.2,1.6,1,1).rotateX(-Math.PI*0.5)
  const uniforms={
    uTime:{value:0},
    uDashMax:{value:1},
    uDashReady:{value:1},
    uDashFill:{value:0},
    uShieldMax:{value:0},
    uShieldReady:{value:0},
    uShieldFill:{value:1},
    uShieldActive:{value:0}
  }
  const mat=fxMaterial({
    uniforms,
    colorspace:true,
    transparent:true,
    depthWrite:false,
    blending:T.NormalBlending,
    side:T.DoubleSide,
    vertex:`
      varying vec2 vXZ;
      void main(){
        vXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragment:`
      uniform float uTime,uDashMax,uDashReady,uDashFill;
      uniform float uShieldMax,uShieldReady,uShieldFill,uShieldActive;
      varying vec2 vXZ;

      vec4 drawDotRow(vec2 p,float rowZ,float count,float ready,float fill,vec3 readyCol,vec3 ringCol,float rDot,float spacing){
        if(count<0.5)return vec4(0.0);
        float startX=-0.5*(count-1.0)*spacing;
        vec4 acc=vec4(0.0);
        for(int i=0;i<6;i++){
          float fi=float(i);
          if(fi>=count)break;
          vec2 d=p-vec2(startX+fi*spacing,rowZ);
          float dist=length(d);
          if(dist>rDot*2.0)continue;
          // Crisp dark backing ring for contrast against bright mist & grid lines.
          float back=(1.0-smoothstep(rDot*0.88,rDot*1.28,dist))*0.48;
          float rim=(1.0-smoothstep(0.0,0.014,abs(dist-rDot*0.92)));
          vec3 col=ringCol;
          float a=back+rim*0.32;

          if(fi<ready-0.01){
            float core=1.0-smoothstep(rDot*0.58,rDot*0.84,dist);
            float halo=(1.0-smoothstep(rDot*0.5,rDot*1.45,dist))*0.38;
            float glint=1.0-smoothstep(0.0,rDot*0.34,length(d-vec2(-rDot*0.2,-rDot*0.2)));
            col=mix(readyCol,vec3(1.0),glint*0.6);
            a=max(a,max(back+halo,core));
          }else if(abs(fi-ready)<0.1&&fill>0.01){
            float ang=atan(d.x,-d.y);
            float frac=fract((ang+6.283185)/6.283185);
            float sector=1.0-smoothstep(fill-0.03,fill+0.02,frac);
            float radGrow=rDot*(0.48+0.36*fill);
            float fillMask=(1.0-smoothstep(radGrow-0.012,radGrow+0.012,dist))*sector*(0.38+0.62*fill);
            col=mix(ringCol,readyCol,0.5+0.5*fill);
            a=max(a,max(back+rim*0.5,fillMask));
          }
          acc=mix(acc,vec4(col,a),step(acc.a,a));
        }
        return acc;
      }

      void main(){
        vec4 dashDot=drawDotRow(vXZ,0.44,uDashMax,uDashReady,uDashFill,vec3(0.28,0.96,0.56),vec3(0.14,0.48,0.32),0.088,0.235);
        vec3 sCol=mix(vec3(0.36,0.89,1.0),vec3(1.0,0.85,0.42),uShieldActive);
        vec3 sRing=mix(vec3(0.16,0.42,0.56),vec3(0.55,0.42,0.16),uShieldActive);
        vec4 shDot=drawDotRow(vXZ,0.66,uShieldMax,uShieldReady,uShieldFill,sCol,sRing,0.072,0.205);
        vec4 outCol=dashDot.a>=shDot.a?dashDot:shDot;
        if(outCol.a<=0.01)discard;
        gl_FragColor=outCol;
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.position.y=0.034
  mesh.rotation.y=Math.PI*0.25
  mesh.renderOrder=4
  mesh.frustumCulled=false
  parent.add(mesh)
  return {mesh,uniforms,dispose(){geo.dispose();mat.dispose();parent.remove(mesh)}}
}

// Exact 30° / 60° / 180° / 360° directional shield wall & matching floor arc.
function createDirectionalShieldVisual(parent){
  const wallGeo=new T.CylinderGeometry(1.36,1.36,1.32,48,1,true)
  const floorGeo=new T.PlaneGeometry(3.0,3.0,1,1).rotateX(-Math.PI*0.5)
  const uniforms={
    uTime:{value:0},
    uArcRad:{value:Math.PI/6},
    uFlash:{value:0},
    uAlpha:{value:0}
  }
  const wallMat=fxMaterial({
    uniforms,
    colorspace:true,
    transparent:true,
    depthWrite:false,
    blending:T.AdditiveBlending,
    side:T.DoubleSide,
    vertex:`
      varying vec3 vLocal;
      void main(){
        vLocal=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragment:`
      uniform float uTime,uArcRad,uFlash,uAlpha;
      varying vec3 vLocal;
      void main(){
        if(uAlpha<=0.001)discard;
        float halfArc=clamp(uArcRad*0.5,0.12,3.14159);
        float isFull=step(3.11,halfArc);
        float ang=atan(vLocal.x,vLocal.z);
        float absAng=abs(ang);
        float sector=mix(1.0-smoothstep(halfArc-0.04,halfArc+0.02,absAng),1.0,isFull);
        if(sector<=0.001)discard;
        float yN=clamp((vLocal.y+0.66)/1.32,0.0,1.0);
        float edgePillar=(1.0-isFull)*(1.0-smoothstep(0.0,0.075,abs(absAng-halfArc)));
        float topRim=smoothstep(0.86,0.98,yN);
        float botRim=1.0-smoothstep(0.02,0.14,yN);
        float scan=0.5+0.5*sin(yN*28.0-uTime*5.2);
        float hex=0.5+0.5*sin(ang*18.0)*cos(yN*14.0);
        vec3 baseCol=mix(vec3(0.24,0.82,1.0),vec3(0.95,0.97,1.0),edgePillar*0.7+topRim*0.5+uFlash*0.7);
        float a=(0.24+0.12*scan+0.10*hex+0.55*edgePillar+0.42*topRim+0.28*botRim+0.35*uFlash)*sector*uAlpha;
        gl_FragColor=vec4(baseCol*a*1.35,a);
      }
    `
  })
  const floorMat=fxMaterial({
    uniforms,
    colorspace:true,
    transparent:true,
    depthWrite:false,
    blending:T.AdditiveBlending,
    side:T.DoubleSide,
    vertex:`
      varying vec2 vXZ;
      void main(){
        vXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragment:`
      uniform float uArcRad,uFlash,uAlpha;
      varying vec2 vXZ;
      void main(){
        if(uAlpha<=0.001)discard;
        float r=length(vXZ);
        if(r>1.48||r<0.28)discard;
        float halfArc=clamp(uArcRad*0.5,0.12,3.14159);
        float isFull=step(3.11,halfArc);
        float absAng=abs(atan(vXZ.x,vXZ.y));
        float sector=mix(1.0-smoothstep(halfArc-0.04,halfArc+0.02,absAng),1.0,isFull);
        if(sector<=0.001)discard;
        float rim=smoothstep(1.22,1.38,r)*(1.0-smoothstep(1.40,1.48,r));
        float side=(1.0-isFull)*(1.0-smoothstep(0.0,0.05,abs(absAng-halfArc)))*smoothstep(0.35,0.45,r)*(1.0-smoothstep(1.38,1.46,r));
        float fill=0.14*(1.0-smoothstep(1.36,1.44,r));
        float a=(fill+rim*0.55+side*0.42+uFlash*0.25)*sector*uAlpha;
        vec3 col=mix(vec3(0.28,0.85,1.0),vec3(1.0,0.92,0.68),uFlash*0.65+rim*0.35);
        gl_FragColor=vec4(col*a*1.3,a);
      }
    `
  })
  const wall=new T.Mesh(wallGeo,wallMat)
  wall.position.y=0.74
  wall.visible=false
  wall.renderOrder=3
  const floor=new T.Mesh(floorGeo,floorMat)
  floor.position.y=0.032
  floor.visible=false
  floor.renderOrder=3
  parent.add(wall,floor)
  return {
    wall,floor,uniforms,
    dispose(){
      parent.remove(wall,floor)
      wallGeo.dispose();floorGeo.dispose();wallMat.dispose();floorMat.dispose()
    }
  }
}

export function createSurvivalVfx(scene){
  const root=new T.Group()
  root.name='survival_native_vfx'
  scene.add(root)

  const emberPool=sparks(root,750)
  const emit=emberPool.emit

  // Pool of 6 concurrent volumetric 3D slash slots (3 layered ribbons + plasma volume wave each)
  // so multi-strike flurries and X-cross finishers overlap richly inside the cone.
  const slashPool=Array.from({length:SLASH_POOL_SIZE},()=>({
    ribbons:[
      {surface:strip(root,SLASH_PALETTE,0,TRAIL_LEN-1),offset:0,role:'body'},
      {surface:strip(root,SLASH_PALETTE,0,TRAIL_LEN-1),offset:0.02,role:'wall'},
      {surface:strip(root,SLASH_PALETTE,0,TRAIL_LEN-1),offset:0.04,role:'edge'}
    ],
    wave:volume(root,SLASH_PALETTE,0,true),
    active:false,age:0,duration:0.38,
    px:0,pz:0,aimAngle:0,arcRad:Math.PI/3,range:3.6,innerRadius:1.5,sizeMult:1.0,
    sign:1,baseY:0.8,rollLift:0.06,arcLift:0.05,overhead:false,
    evolved:false,tint:SLASH_PALETTE,seed:19
  }))
  const evoWave=volume(root,EVO_PALETTE,0,true)
  let nextSlashSlot=0
  let flashTimer=0
  const tmpDir=new T.Vector3(),tmpMid=new T.Vector3(),tmpSpark=new T.Vector3()
  const tmpGround=new T.Vector3(),tmpGroundDir=new T.Vector3(),tmpWaveDir=new T.Vector3()

  // Live 60°–360° Eteru Slash crescent ground range indicator.
  const crescent=createCrescentTelegraph(root)
  // Tiny green Dash & cyan Shield micro-dots right beneath the Knight's feet.
  const underfoot=createUnderfootIndicators(root)
  // Exact 30° / 60° / 180° / 360° directional shield wall & matching floor arc.
  const dirShield=createDirectionalShieldVisual(root)
  // Travelling Aether Wave crescent pool.
  const wavePool=createWaveArcPool(root)
  // 1/2/3 pooled ground markers (red enemy danger, green heal, player guides).
  const groundMarkers=createGroundMarkerSystem(root)
  // Garlic Pulse charging aura + soft radial expanding wave.
  const garlicWave=createGarlicWaveVisual(root)
  // Native Combat Studio parabolic Magic Arrows (projectileMesh + strip ribbon trails).
  const magicArrows=createParabolicArrowPool(root,FROST_PALETTE)

  // Real forked lightning bolts from Combat Studio.
  const lightningUpdater=createLightning(root,FROST_PALETTE,emit,true)
  const activeBolts=[]

  // Real hex barrier overlay from Combat Studio barrierCatalog.
  const hexEntry=barrierCatalog.find(b=>b.profile==='hex'&&!b.native)||barrierCatalog[0]
  const parryOverlay=hexEntry?createBarrierOverlay(root,hexEntry.id):null
  const parryGroundSeal=seal(root,GOLD_PALETTE,2)

  // Consecrated Halo & expanding telegraph pool.
  const haloSeal=seal(root,GOLD_PALETTE,0)
  const telegraphPool=Array.from({length:12},()=>({
    draw:seal(root,SLASH_PALETTE,1),
    active:false,x:0,z:0,radius:2,t:0,dur:0.8
  }))
  const blastVolumes=Array.from({length:6},()=>({
    draw:volume(root,SLASH_PALETTE,0,true),
    active:false,x:0,y:0.5,z:0,radius:2,t:0,dur:0.75,form:3,seed:1
  }))

  const frostCoreGeo=new T.OctahedronGeometry(0.24,1)
  const frostCoreMat=new T.MeshBasicMaterial({color:0x8bf2ff})

  let seedCounter=17
  const pPos=new T.Vector3(),pNormal=new T.Vector3(0,1,0),pMuzzle=new T.Vector3()

  function activateSlashSlot(profile,px,pz,aimAngle,pattern,signOverride=null,rollOverride=null){
    const slot=slashPool[nextSlashSlot%SLASH_POOL_SIZE]
    nextSlashSlot++
    const colInfo=pickSlashColors(profile?.traits)
    slot.active=true
    slot.age=0
    slot.duration=profile?.swingDuration||0.38
    slot.px=px
    slot.pz=pz
    slot.aimAngle=aimAngle
    slot.arcRad=profile?.arcRad||Math.PI/3
    slot.range=profile?.range||3.6
    slot.innerRadius=profile?.innerRadius||1.5
    slot.sizeMult=profile?.sizeMult||1.0
    slot.sign=signOverride??pattern.sign
    slot.baseY=pattern.baseY
    slot.rollLift=rollOverride??pattern.rollLift
    slot.arcLift=pattern.arcLift
    slot.overhead=!!pattern.overhead
    slot.evolved=!!profile?.evolved
    slot.tint=colInfo.palette
    slot.seed=seedCounter++
  }

  function startSlash(profile,px=0,pz=0,aimAngle=0,strikeIdx=0,cycleIdx=0){
    const strikes=profile?.strikes||1
    const patternIdx=strikes<=1?(cycleIdx%4):(strikeIdx%SLASH_PATTERNS.length)
    const pattern=SLASH_PATTERNS[patternIdx]||SLASH_PATTERNS[0]
    activateSlashSlot(profile,px,pz,aimAngle,pattern)
    if(pattern.cross){
      activateSlashSlot(profile,px,pz,aimAngle,pattern,-pattern.sign,-pattern.rollLift)
    }
    flashTimer=1.0
    return pattern.clip
  }

  function isSlashing(){
    return slashPool.some(s=>s.active)
  }

  function sampleSlashWeapon(base,tip,dt,elapsed,px=0,pz=0){
    let anyEvolved=false
    for(const slot of slashPool){
      if(!slot.active)continue
      slot.age+=dt
      if(slot.age>=slot.duration){
        slot.active=false
        for(const r of slot.ribbons)r.surface.draw(elapsed,0,()=>{})
        slot.wave()
        continue
      }
      // Keep the slash anchored neatly to the moving Knight during fast swings.
      slot.px=px;slot.pz=pz
      const progress=slot.age/slot.duration
      const fade=Math.sin(progress*Math.PI)
      const dirX=Math.sin(slot.aimAngle),dirZ=Math.cos(slot.aimAngle)
      const rightX=dirZ,rightZ=-dirX
      const sweepSpan=slot.arcRad
      const halfSpan=sweepSpan*0.5
      const endU=Math.min(1,progress*1.68)
      const beginU=Math.max(0,endU-0.84)
      const sign=slot.sign
      const outerR=slot.range
      const innerR=slot.innerRadius
      const sizeScale=Math.max(0.75,Math.min(2.6,slot.sizeMult||1))
      const wallHalfBase=0.30+0.18*sizeScale

      // Helper mapping normalized sweep position f in [0..1] to strictly cone-clamped XZ + vertical arc height.
      const sampleCenterY=f=>{
        const sPos=f*2-1 // -1..+1 across arc
        const bell=Math.sin(f*Math.PI)
        if(slot.overhead){
          return Math.max(0.18,slot.baseY+slot.arcLift*(1-f*1.35)-0.62*f*f)
        }
        return Math.max(0.18,slot.baseY+sPos*slot.rollLift*0.85+bell*slot.arcLift*0.65)
      }

      for(let ri=0;ri<slot.ribbons.length;ri++){
        const {surface,role}=slot.ribbons[ri]
        const alpha=role==='body'?fade*1.0:role==='wall'?fade*0.88:fade*0.95
        surface.draw(elapsed,alpha,(u,a,z)=>{
          const f=Math.max(0,Math.min(1,beginU+(endU-beginU)*u-ri*0.024))
          // Strictly clamp horizontal angle to [-arcRad/2 .. +arcRad/2].
          const ang=Math.max(-halfSpan,Math.min(halfSpan,(f-0.5)*sweepSpan*sign))
          const ca=Math.cos(ang),sa=Math.sin(ang)
          const fx=dirX*ca+rightX*sa
          const fz=dirZ*ca+rightZ*sa
          const cy=sampleCenterY(f)
          if(role==='body'){
            const taper=Math.sin(u*Math.PI)**0.38
            const reach=outerR
            const rootR=reach-(reach-innerR)*taper
            const edgeTilt=slot.rollLift*0.28*taper
            z.set(slot.px+fx*reach,Math.max(0.12,cy+edgeTilt),slot.pz+fz*reach)
            a.set(slot.px+fx*rootR,Math.max(0.10,cy-edgeTilt),slot.pz+fz*rootR)
          }else if(role==='wall'){
            // Perpendicular volumetric 3D thickness wall so the crescent reads meaty from any camera angle.
            const wallTaper=Math.sin(u*Math.PI)**0.45
            const halfH=wallHalfBase*wallTaper
            const wallR=outerR*0.94
            z.set(slot.px+fx*wallR,Math.max(0.12,cy+halfH),slot.pz+fz*wallR)
            a.set(slot.px+fx*wallR,Math.max(0.06,cy-halfH),slot.pz+fz*wallR)
          }else{
            // Razor-bright HDR leading rim hugging the outer crescent tip.
            const rimTaper=Math.sin(u*Math.PI)**0.52
            const reach=outerR*1.05
            const rootR=reach-(0.22+0.09*sizeScale)*rimTaper
            z.set(slot.px+fx*reach,Math.max(0.12,cy+0.03),slot.pz+fz*reach)
            a.set(slot.px+fx*rootR,Math.max(0.10,cy-0.03),slot.pz+fz*rootR)
          }
        })
      }

      // Swept plasma wave cloud filling the interior crescent cut volume.
      const midF=Math.max(0,Math.min(1,(beginU+endU)*0.5))
      const midAng=Math.max(-halfSpan,Math.min(halfSpan,(midF-0.5)*sweepSpan*sign))
      const mca=Math.cos(midAng),msa=Math.sin(midAng)
      const mfx=dirX*mca+rightX*msa
      const mfz=dirZ*mca+rightZ*msa
      const midR=(innerR+outerR)*0.52
      const midY=sampleCenterY(midF)
      tmpMid.set(slot.px+mfx*midR,Math.max(0.28,midY),slot.pz+mfz*midR)
      tmpWaveDir.set(-mfz*sign,0.12,mfx*sign).normalize()
      const volW=Math.max(0.65,(outerR-innerR)*0.58)
      const volH=Math.max(0.45,wallHalfBase*1.45)
      const volLen=Math.max(0.9,outerR*Math.min(1.2,sweepSpan*0.62))
      slot.wave(tmpMid,tmpWaveDir,volW,volH,volLen,elapsed,fade*0.62,1,progress,slot.seed)

      // Emit 4-5 blazing blade sparks per active slash per frame + ground scuff sparks when low.
      const tipAng=Math.max(-halfSpan,Math.min(halfSpan,(endU-0.5)*sweepSpan*sign))
      const tca=Math.cos(tipAng),tsa=Math.sin(tipAng)
      const tfx=dirX*tca+rightX*tsa
      const tfz=dirZ*tca+rightZ*tsa
      const tipY=sampleCenterY(endU)
      const sparkCount=4+(slot.evolved?1:0)
      for(let si=0;si<sparkCount;si++){
        const frac=si/Math.max(1,sparkCount-1)
        const sR=innerR+(outerR*1.04-innerR)*(0.35+0.65*frac)
        const sY=Math.max(0.14,tipY+(Math.random()-0.5)*wallHalfBase*1.1)
        tmpSpark.set(slot.px+tfx*sR,sY,slot.pz+tfz*sR)
        tmpDir.set(-tfz*sign+(Math.random()-0.5)*0.6,0.25+Math.random()*0.55,tfx*sign+(Math.random()-0.5)*0.6).multiplyScalar(1.4+Math.random()*1.1)
        emit(tmpSpark,tmpDir,0.016+Math.random()*0.012,0.14+Math.random()*0.10,slot.tint[si%2?3:2]||SLASH_PALETTE[3],2.2)
      }
      if(tipY<0.30){
        tmpGround.set(slot.px+tfx*outerR*0.92,0.08,slot.pz+tfz*outerR*0.92)
        tmpGroundDir.set(-tfz*sign,0.65+Math.random()*0.4,tfx*sign).multiplyScalar(1.9)
        emit(tmpGround,tmpGroundDir,0.022,0.20,GOLD_PALETTE[3],2.5)
      }

      if(slot.evolved){
        anyEvolved=true
        tmpMid.lerpVectors(base,tip,0.6)
        evoWave(tmpMid,FWD,1.8,1.0,1.5,elapsed,fade*0.65,1,progress,seedCounter)
      }
    }
    if(!anyEvolved)evoWave()
  }

  function spawnTelegraph(x,z,radius,duration=0.8){
    const slot=telegraphPool.find(s=>!s.active)||telegraphPool[0]
    Object.assign(slot,{active:true,x,z,radius,t:0,dur:duration})
  }

  function spawnBlast(x,y,z,radius,duration=0.72,form=3){
    const slot=blastVolumes.find(s=>!s.active)||blastVolumes[0]
    Object.assign(slot,{active:true,x,y,z,radius,t:0,dur:duration,form,seed:seedCounter++})
    for(let i=0;i<18;i++){
      const a=(i/18)*Math.PI*2+Math.random()*0.25
      tmpDir.set(Math.cos(a),0.35+Math.random()*0.65,Math.sin(a))
      pPos.set(x,y,z)
      emit(pPos,tmpDir,0.025,0.22+Math.random()*0.3,SLASH_PALETTE[i%2?2:3],2.1)
    }
  }

  function spawnLightning(x,z,elapsed,fromX=null,fromZ=null){
    activeBolts.push({
      variant:'thunder',
      origin:new T.Vector3(fromX??(x+(Math.random()-0.5)*1.2),fromX!=null?0.9:9.5,fromZ??(z+(Math.random()-0.5)*1.2)),
      end:new T.Vector3(x,0.65,z),
      launch:elapsed,
      contact:elapsed+0.05,
      hold:0.24,
      radius:fromX!=null?0.55:1.15,
      seed:seedCounter++
    })
  }

  function emitSparks(x,y,z,count,colorIdx=2,power=1.6){
    const col=SLASH_PALETTE[Math.min(SLASH_PALETTE.length-1,colorIdx)]
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2
      tmpDir.set(Math.cos(a),0.3+Math.random()*0.8,Math.sin(a))
      pPos.set(x,y,z)
      emit(pPos,tmpDir,0.018,0.12+Math.random()*0.18,col,power)
    }
  }

  function update(dt,elapsed,px,pz,aimAngle,slashProfile,slashCharge,auraRange,uiState,parryAge,aetherWaves){
    emberPool.clear()
    flashTimer=Math.max(0,flashTimer-dt*3.4)
    const st=uiState||{}
    const showPlayer=st.markers?.player!==false

    // Update exact live crescent ground indicator ahead of the Knight.
    const range=slashProfile?.range||3.6
    const inner=slashProfile?.innerRadius||1.5
    const arcRad=slashProfile?.arcRad||Math.PI/3
    const colInfo=pickSlashColors(slashProfile?.traits)
    crescent.mesh.visible=showPlayer
    crescent.mesh.position.set(px,0.025,pz)
    crescent.mesh.rotation.y=aimAngle
    crescent.mesh.scale.setScalar(range)
    crescent.uniforms.uTime.value=elapsed
    crescent.uniforms.uArcRad.value=arcRad
    crescent.uniforms.uInnerRatio.value=Math.max(0.12,Math.min(0.85,inner/range))
    crescent.uniforms.uCharge.value=Math.max(0,Math.min(1,slashCharge||0))
    crescent.uniforms.uFlash.value=flashTimer
    crescent.uniforms.uColor.value.set(colInfo.main)
    crescent.uniforms.uEdgeColor.value.set(colInfo.edge)

    // Update under-foot green Dash & cyan/gold Shield micro-dots.
    underfoot.mesh.visible=showPlayer
    underfoot.mesh.position.set(px,0.034,pz)
    underfoot.uniforms.uTime.value=elapsed
    underfoot.uniforms.uDashMax.value=st.dashMax??1
    underfoot.uniforms.uDashReady.value=st.dashCharges??1
    underfoot.uniforms.uDashFill.value=st.dashPct??0
    underfoot.uniforms.uShieldMax.value=st.shieldUnlocked?(st.shieldHitsMax??2):0
    underfoot.uniforms.uShieldReady.value=st.shieldActive?(st.shieldHits??0):(st.shieldPct>=1?(st.shieldHitsMax??0):0)
    underfoot.uniforms.uShieldFill.value=st.shieldActive?0:(st.shieldPct??1)
    underfoot.uniforms.uShieldActive.value=st.shieldActive?1:0

    wavePool.sync(aetherWaves)
    haloSeal(null,null,0,0,0)

    // Directional 30° / 60° / 180° / 360° shield wall & matching floor arc.
    const shActive=!!st.shieldActive
    dirShield.wall.visible=shActive
    dirShield.floor.visible=shActive&&showPlayer
    if(shActive){
      dirShield.wall.position.set(px,0.74,pz)
      dirShield.wall.rotation.y=aimAngle
      dirShield.floor.position.set(px,0.032,pz)
      dirShield.floor.rotation.y=aimAngle
      dirShield.uniforms.uTime.value=elapsed
      dirShield.uniforms.uArcRad.value=st.shieldAngleRad||Math.PI/6
      dirShield.uniforms.uFlash.value=st.shieldFlash||0
      dirShield.uniforms.uAlpha.value=1.0
    }
    // Keep Combat Studio hex dome only for Lv 4 (360°) full ward so directional arcs stay clear.
    if(parryOverlay){
      const fullDome=shActive&&(st.shieldAngleDeg||0)>=355
      const center=pPos.set(px,0.85,pz)
      pNormal.set(Math.sin(aimAngle),0,Math.cos(aimAngle))
      parryOverlay.update(elapsed,center,pNormal,1.65,fullDome?center:null,fullDome?parryAge:-1,fullDome?0.85:0)
    }
    if(shActive&&(st.shieldAngleDeg||0)>=355&&showPlayer){
      pPos.set(px,0.08,pz)
      parryGroundSeal(pPos,UP,1.65,0.48,elapsed*1.4)
    }else parryGroundSeal(null,null,0,0,0)

    for(const te of telegraphPool){
      if(!te.active){te.draw(null,null,0,0,0);continue}
      te.t+=dt
      const u=te.t/te.dur
      if(u>=1){te.active=false;te.draw(null,null,0,0,0);continue}
      pPos.set(te.x,0.065,te.z)
      te.draw(pPos,UP,te.radius*(0.35+0.65*u),0.3+0.55*u,elapsed*2.5)
    }

    for(const bv of blastVolumes){
      if(!bv.active){bv.draw();continue}
      bv.t+=dt
      const u=bv.t/bv.dur
      if(u>=1){bv.active=false;bv.draw();continue}
      pPos.set(bv.x,bv.y+u*0.8,bv.z)
      const r=bv.radius*(0.45+0.85*u)
      bv.draw(pPos,UP,r,r,r*0.95,elapsed,(1-u)*0.92,bv.form,u,bv.seed)
    }

    for(let i=activeBolts.length-1;i>=0;i--){
      if(elapsed>activeBolts[i].contact+activeBolts[i].hold+0.12)activeBolts.splice(i,1)
    }
    pMuzzle.set(px,1.5,pz)
    lightningUpdater(elapsed,{ready:elapsed-1,release:elapsed-0.8,power:1.2},pMuzzle,activeBolts)

    emberPool.flush()
  }

  function reset(){
    flashTimer=0
    activeBolts.length=0
    for(const slot of slashPool){
      slot.active=false
      for(const r of slot.ribbons)r.surface.draw(0,0,()=>{})
      slot.wave()
    }
    evoWave()
    wavePool.sync([])
    magicArrows.reset()
    garlicWave.update(0,0,0,0,0,0,0,false)
    groundMarkers.sync(0,{danger:false,heal:false,player:false},[],[],[],[],[])
    for(const te of telegraphPool){te.active=false;te.draw(null,null,0,0,0)}
    for(const bv of blastVolumes){bv.active=false;bv.draw()}
    emberPool.clear()
    emberPool.flush()
  }

  function dispose(){
    reset()
    crescent.dispose()
    underfoot.dispose()
    dirShield.dispose()
    wavePool.dispose()
    groundMarkers.dispose()
    garlicWave.dispose()
    magicArrows.dispose()
    parryOverlay?.dispose()
    frostCoreGeo.dispose()
    frostCoreMat.dispose()
    scene.remove(root)
  }

  return {
    frostCoreGeo,
    frostCoreMat,
    startSlash,
    isSlashing,
    sampleSlashWeapon,
    spawnTelegraph,
    spawnBlast,
    spawnLightning,
    emitSparks,
    syncGroundMarkers:groundMarkers.sync,
    syncGarlic:garlicWave.update,
    syncMagicArrows:magicArrows.sync,
    update,
    reset,
    dispose
  }
}
