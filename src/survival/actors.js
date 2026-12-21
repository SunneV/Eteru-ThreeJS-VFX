// Real Eteru-ThreeJS-VFX createActor integration for Eteru Survival.
// Knight matches the exact reference design: winged steel brow crown, warm amber eyes,
// curved silver winged chest crest, crimson cape with gold shoulder clasps, golden-fuller sword,
// unlockable gold-trimmed kite shield and warm golden hover ember beneath the floating torso.
import * as T from 'three'
import {createActor,buildWeaponMesh} from '../actors/index.js'
import {createRealPhysicsCape} from './capePhysics.js'

const MAX_GEMS=220
const MAX_COINS=150
const MAX_RUN_ITEMS=36
const MAX_SHADOWS=80

function makeShadowTex(){
  const n=48,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++){
    for(let x=0;x<n;x++){
      const dx=x/(n-1)*2-1,dy=y/(n-1)*2-1
      const a=Math.pow(Math.max(0,1-Math.hypot(dx,dy)),1.9)*0.56
      const k=(y*n+x)*4
      data[k]=8;data[k+1]=10;data[k+2]=16;data[k+3]=Math.round(a*255)
    }
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=false;tex.needsUpdate=true
  return tex
}

// Create the crisp pale slate-silver winged crest emblem displayed on the Knight's chest.
function makeChestCrestTexture(){
  const c=document.createElement('canvas')
  c.width=256;c.height=256
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,256,256)
  ctx.fillStyle='#96a4b8'
  ctx.strokeStyle='#6f7e94'
  ctx.lineWidth=3

  // Hollow top teardrop diamond
  ctx.beginPath()
  ctx.moveTo(128,16);ctx.lineTo(148,46);ctx.lineTo(128,74);ctx.lineTo(108,46);ctx.closePath()
  ctx.moveTo(128,32);ctx.lineTo(118,46);ctx.lineTo(128,60);ctx.lineTo(138,46);ctx.closePath()
  ctx.fill('evenodd')

  // Slim central lance
  ctx.beginPath()
  ctx.moveTo(128,80);ctx.lineTo(140,104);ctx.lineTo(128,236);ctx.lineTo(116,104);ctx.closePath()
  ctx.fill()

  // Sleek triple-feathered symmetric wings
  for(const s of [-1,1]){
    ctx.beginPath()
    ctx.moveTo(128+s*14,96)
    ctx.lineTo(128+s*104,58)
    ctx.lineTo(128+s*86,88)
    ctx.lineTo(128+s*22,114)
    ctx.closePath();ctx.fill()

    ctx.beginPath()
    ctx.moveTo(128+s*18,120)
    ctx.lineTo(128+s*82,100)
    ctx.lineTo(128+s*64,126)
    ctx.lineTo(128+s*20,138)
    ctx.closePath();ctx.fill()

    ctx.beginPath()
    ctx.moveTo(128+s*16,144)
    ctx.lineTo(128+s*56,136)
    ctx.lineTo(128+s*42,158)
    ctx.lineTo(128+s*14,162)
    ctx.closePath();ctx.fill()
  }
  const tex=new T.CanvasTexture(c)
  tex.needsUpdate=true
  return tex
}

// Delicate curling translucent golden flame wisp beneath the Knight's floating torso.
function makeHoverEmberTexture(){
  const c=document.createElement('canvas')
  c.width=64;c.height=96
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,64,96)
  const g=ctx.createRadialGradient(32,58,2,32,48,30)
  g.addColorStop(0,'rgba(255,244,196,0.92)')
  g.addColorStop(0.28,'rgba(255,180,72,0.72)')
  g.addColorStop(0.62,'rgba(220,104,28,0.28)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g
  ctx.beginPath()
  ctx.moveTo(32,8)
  ctx.bezierCurveTo(50,34,54,66,32,88)
  ctx.bezierCurveTo(10,66,14,34,32,8)
  ctx.fill()
  // Thin inner bright filament
  const core=ctx.createLinearGradient(32,16,32,80)
  core.addColorStop(0,'rgba(255,250,210,0.0)')
  core.addColorStop(0.45,'rgba(255,232,152,0.85)')
  core.addColorStop(1,'rgba(255,168,64,0.0)')
  ctx.strokeStyle=core
  ctx.lineWidth=4
  ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(32,78)
  ctx.quadraticCurveTo(22,52,36,34)
  ctx.quadraticCurveTo(42,24,30,16)
  ctx.stroke()
  const tex=new T.CanvasTexture(c)
  tex.needsUpdate=true
  return tex
}

function makeEmberMoteTexture(){
  const c=document.createElement('canvas')
  c.width=32;c.height=32
  const ctx=c.getContext('2d')
  const g=ctx.createRadialGradient(16,16,1,16,16,14)
  g.addColorStop(0,'rgba(255,246,204,1.0)')
  g.addColorStop(0.4,'rgba(255,176,68,0.65)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g
  ctx.fillRect(0,0,32,32)
  const tex=new T.CanvasTexture(c)
  tex.needsUpdate=true
  return tex
}

// Soft radial golden floor glow texture so no hard plane corners appear under the Knight.
function makeFloorGlowTexture(){
  const c=document.createElement('canvas')
  c.width=64;c.height=64
  const ctx=c.getContext('2d')
  const g=ctx.createRadialGradient(32,32,2,32,32,30)
  g.addColorStop(0,'rgba(255,198,92,0.85)')
  g.addColorStop(0.45,'rgba(255,142,48,0.34)')
  g.addColorStop(0.78,'rgba(220,90,28,0.08)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g
  ctx.fillRect(0,0,64,64)
  const tex=new T.CanvasTexture(c)
  tex.needsUpdate=true
  return tex
}

// Build a bolder curved steel chevron brow crown with upward central crest peak & sharp V-point.
function buildBrowCrownGeometry(){
  const segs=28
  const innerR=0.220,outerR=0.250
  const pos=[],idx=[]
  const halfAng=0.94
  function topY(u){
    const a=Math.abs(u)
    // Bold upward central crest peak tapering cleanly toward flared wing tips.
    return 0.068+0.038*(1-Math.min(1,a*2.6))+0.014*Math.max(0,a-0.55)
  }
  function botY(u){
    const a=Math.abs(u)
    // Sharp central downward V-point between the fierce amber eyes.
    return 0.002+0.042*Math.min(1,a*2.1)
  }
  for(let i=0;i<=segs;i++){
    const u=(i/segs)*2-1
    const ang=u*halfAng
    const sa=Math.sin(ang),ca=Math.cos(ang)
    const ty=topY(u),by=botY(u)
    const flareR=outerR+0.006*Math.abs(u)
    pos.push(
      sa*innerR,by,ca*innerR,
      sa*innerR,ty,ca*innerR,
      sa*flareR,by,ca*flareR,
      sa*flareR,ty,ca*flareR
    )
    if(i<segs){
      const k=i*4,n=(i+1)*4
      idx.push(k+2,n+2,n+3,k+2,n+3,k+3)
      idx.push(k,k+1,n+1,k,n+1,n)
      idx.push(k+3,n+3,n+1,k+3,n+1,k+1)
      idx.push(k,n,n+2,k,n+2,k+2)
    }
  }
  idx.push(0,2,3,0,3,1)
  const e=segs*4
  idx.push(e,e+1,e+3,e,e+3,e+2)

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

// High neck-hugging sculpted crimson mantle wrapping +/-1.22 rad over both shoulders right under the head.
function buildHighNeckMantleGeometry(){
  const segs=26
  const pos=[],idx=[]
  const halfAng=1.28
  for(let i=0;i<=segs;i++){
    const u=(i/segs)*2-1
    const ang=Math.PI+u*halfAng // centered on back (-Z), wrapping forward to front lapels
    const sa=Math.sin(ang),ca=Math.cos(ang)
    const pleat=Math.sin(u*Math.PI*3)*0.008
    const rTop=0.145+0.024*(1-Math.abs(u))+0.018*u*u
    const rBot=0.198+0.036*(1-Math.abs(u))+pleat
    const yTop=0.985-0.028*u*u
    const yBot=0.895-0.018*(1-u*u)+pleat*0.5
    // Thick double-layer collar ring: innerTop, outerTop, outerBot, innerBot
    pos.push(
      sa*(rTop-0.016),yTop,ca*(rTop-0.016),
      sa*(rTop+0.016),yTop,ca*(rTop+0.016),
      sa*(rBot+0.024),yBot,ca*(rBot+0.024),
      sa*(rBot-0.010),yBot,ca*(rBot-0.010)
    )
    if(i<segs){
      const k=i*4,n=(i+1)*4
      idx.push(k,k+1,n+1,k,n+1,n)
      idx.push(k+1,k+2,n+2,k+1,n+2,n+1)
      idx.push(k+2,k+3,n+3,k+2,n+3,n+2)
      idx.push(k+3,k,n,k+3,n,n+3)
    }
  }
  idx.push(0,3,2,0,2,1)
  const e=segs*4
  idx.push(e,e+1,e+2,e,e+2,e+3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

// Art-accurate steel Knight sword with dark grip, swept curved crossguard, beveled steel blade & glowing golden fuller.
function restyleKnightSword(swordGroup){
  if(!swordGroup)return ()=>{}
  const keepSockets=new Set(['weapon_base','weapon_mid','weapon_tip','staff_orb'])
  const toRemove=swordGroup.children.filter(c=>!keepSockets.has(c.name))
  for(const c of toRemove)swordGroup.remove(c)

  const steelBright=new T.MeshStandardMaterial({color:0xdce4ee,metalness:0.78,roughness:0.20})
  const steelGuard=new T.MeshStandardMaterial({color:0x828ea0,metalness:0.74,roughness:0.28})
  const gripDark=new T.MeshStandardMaterial({color:0x2a2422,roughness:0.86,metalness:0.08})
  const goldFuller=new T.MeshStandardMaterial({color:0xffbe3d,emissive:0xffaa28,emissiveIntensity:1.9,roughness:0.22,metalness:0.55})
  const inkMat=new T.MeshBasicMaterial({color:0x141822,side:T.BackSide})
  const geos=[]
  const add=(geo,mat,pos,rot,inkScale=null,cast=true)=>{
    geos.push(geo)
    const m=new T.Mesh(geo,mat)
    if(pos)m.position.set(pos[0],pos[1],pos[2])
    if(rot)m.rotation.set(rot[0],rot[1],rot[2])
    m.castShadow=cast
    swordGroup.add(m)
    if(inkScale){
      const ink=new T.Mesh(geo,inkMat)
      if(pos)ink.position.copy(m.position)
      if(rot)ink.rotation.copy(m.rotation)
      ink.scale.set(inkScale[0],inkScale[1],inkScale[2])
      swordGroup.add(ink)
    }
    return m
  }

  // Dark wrapped handle & compact steel teardrop pommel
  const gripGeo=new T.CylinderGeometry(0.018,0.022,0.26,10)
  gripGeo.rotateX(Math.PI*0.5)
  add(gripGeo,gripDark,[0,0.04,-0.02],null,[1.25,1.25,1.06])
  const pomGeo=new T.OctahedronGeometry(0.036,1)
  pomGeo.scale(0.85,0.85,1.25)
  add(pomGeo,steelGuard,[0,0.04,-0.17],null,[1.18,1.18,1.16])

  // Swept curved silver-steel crossguard
  const gShape=new T.Shape()
  gShape.moveTo(0,-0.028)
  gShape.quadraticCurveTo(0.14,-0.018,0.22,0.032)
  gShape.lineTo(0.20,0.056)
  gShape.quadraticCurveTo(0.10,0.024,0,0.034)
  gShape.quadraticCurveTo(-0.10,0.024,-0.20,0.056)
  gShape.lineTo(-0.22,0.032)
  gShape.quadraticCurveTo(-0.14,-0.018,0,-0.028)
  const gGeo=new T.ExtrudeGeometry(gShape,{depth:0.034,bevelEnabled:true,bevelThickness:0.008,bevelSize:0.006,bevelSegments:1})
  gGeo.translate(0,0,-0.017)
  gGeo.rotateX(Math.PI*0.5)
  add(gGeo,steelGuard,[0,0.055,0.12],null,[1.07,1.16,1.12])

  // Broad double-edged silver-steel blade
  const bShape=new T.Shape()
  bShape.moveTo(-0.044,0)
  bShape.lineTo(0.044,0)
  bShape.lineTo(0.036,0.84)
  bShape.lineTo(0,1.02)
  bShape.lineTo(-0.036,0.84)
  bShape.closePath()
  const bGeo=new T.ExtrudeGeometry(bShape,{depth:0.018,bevelEnabled:true,bevelThickness:0.006,bevelSize:0.008,bevelSegments:1})
  bGeo.translate(0,0,-0.009)
  bGeo.rotateX(Math.PI*0.5)
  add(bGeo,steelBright,[0,0.06,0.135],null,[1.16,1.12,1.02])

  // Slim glowing golden-amber central energy fuller along blade core
  const fGeo=new T.BoxGeometry(0.014,0.034,0.74)
  add(fGeo,goldFuller,[0,0.06,0.53],null,null,false)

  swordGroup.scale.setScalar(1.08)
  return ()=>{
    steelBright.dispose();steelGuard.dispose();gripDark.dispose();goldFuller.dispose();inkMat.dispose()
    for(const g of geos)g.dispose()
  }
}

// Art-accurate gunmetal kite shield with raised gold perimeter border, central ridge bar & domed golden boss.
function buildKnightShield(){
  const group=new T.Group()
  group.name='knight_art_shield'
  const outerShape=new T.Shape()
  outerShape.moveTo(0,-0.41)
  outerShape.quadraticCurveTo(0.31,-0.22,0.31,0.19)
  outerShape.lineTo(0.245,0.37)
  outerShape.lineTo(-0.245,0.37)
  outerShape.lineTo(-0.31,0.19)
  outerShape.quadraticCurveTo(-0.31,-0.22,0,-0.41)

  const innerHole=new T.Path()
  innerHole.moveTo(0,-0.34)
  innerHole.quadraticCurveTo(0.255,-0.175,0.255,0.17)
  innerHole.lineTo(0.20,0.315)
  innerHole.lineTo(-0.20,0.315)
  innerHole.lineTo(-0.255,0.17)
  innerHole.quadraticCurveTo(-0.255,-0.175,0,-0.34)

  const borderShape=outerShape.clone()
  borderShape.holes.push(innerHole)

  const plateGeo=new T.ExtrudeGeometry(outerShape,{depth:0.038,bevelEnabled:true,bevelThickness:0.01,bevelSize:0.008,bevelSegments:1})
  const borderGeo=new T.ExtrudeGeometry(borderShape,{depth:0.056,bevelEnabled:true,bevelThickness:0.008,bevelSize:0.006,bevelSegments:1})
  const ridgeGeo=new T.BoxGeometry(0.034,0.62,0.030)
  const collarGeo=new T.TorusGeometry(0.092,0.018,8,18)
  const bossGeo=new T.SphereGeometry(0.088,16,12)
  bossGeo.scale(1,1,0.56)

  const gunmetal=new T.MeshStandardMaterial({color:0x4a5464,metalness:0.55,roughness:0.36})
  const goldMat=new T.MeshStandardMaterial({color:0xe8b848,metalness:0.78,roughness:0.22})
  const bossGold=new T.MeshStandardMaterial({color:0xf0c252,metalness:0.82,roughness:0.18})
  const inkMat=new T.MeshBasicMaterial({color:0x141822,side:T.BackSide})

  const plate=new T.Mesh(plateGeo,gunmetal)
  plate.position.set(0,0.04,0.06)
  plate.castShadow=true
  const ink=new T.Mesh(plateGeo,inkMat)
  ink.position.copy(plate.position)
  ink.scale.set(1.06,1.06,1.25)

  const border=new T.Mesh(borderGeo,goldMat)
  border.position.set(0,0.04,0.068)
  border.castShadow=true

  const ridge=new T.Mesh(ridgeGeo,goldMat)
  ridge.position.set(0,0.04,0.104)

  const collar=new T.Mesh(collarGeo,gunmetal)
  collar.position.set(0,0.05,0.118)

  const boss=new T.Mesh(bossGeo,bossGold)
  boss.position.set(0,0.05,0.125)

  group.add(plate,ink,border,ridge,collar,boss)
  return {
    group,
    dispose(){
      plateGeo.dispose();borderGeo.dispose();ridgeGeo.dispose();collarGeo.dispose();bossGeo.dispose()
      gunmetal.dispose();goldMat.dispose();bossGold.dispose();inkMat.dispose()
    }
  }
}

// Sleek sculpted crescent bat/gargoyle/vampire wing with BackSide ink outline.
function buildWingPair(wingColor,scale=1){
  const s=new T.Shape()
  s.moveTo(0,0.02)
  s.quadraticCurveTo(0.16,0.22,0.42,0.20)
  s.quadraticCurveTo(0.32,0.04,0.34,-0.08)
  s.quadraticCurveTo(0.20,-0.01,0.16,-0.14)
  s.quadraticCurveTo(0.08,-0.04,0,-0.10)
  s.closePath()
  const geo=new T.ExtrudeGeometry(s,{depth:0.018,bevelEnabled:false})
  geo.translate(0,0,-0.009)
  const mat=new T.MeshToonMaterial({color:wingColor,side:T.DoubleSide})
  const inkMat=new T.MeshBasicMaterial({color:0x10131a,side:T.BackSide})

  function makeSide(sign){
    const g=new T.Group()
    const m=new T.Mesh(geo,mat)
    const ink=new T.Mesh(geo,inkMat)
    ink.scale.set(1.06,1.08,1.5)
    m.castShadow=true
    g.add(m,ink)
    g.scale.set(sign*scale,scale,scale)
    return g
  }
  const left=makeSide(-1)
  const right=makeSide(1)
  left.position.set(-0.14,0.68,-0.14)
  right.position.set(0.14,0.68,-0.14)
  return {left,right,geo,mat,inkMat}
}

// Displace geometry along unit vertex normals for crisp BackSide cel outline without poke-through.
function buildNormalOutline(srcGeo,thickness){
  const geo=srcGeo.clone()
  geo.computeVertexNormals()
  const pos=geo.attributes.position
  const norm=geo.attributes.normal
  for(let i=0;i<pos.count;i++){
    pos.setXYZ(
      i,
      pos.getX(i)+norm.getX(i)*thickness,
      pos.getY(i)+norm.getY(i)*thickness,
      pos.getZ(i)+norm.getZ(i)*thickness
    )
  }
  pos.needsUpdate=true
  return geo
}

function attachKnightReferenceDetails(rig){
  const headPivot=rig.group.getObjectByName('dummy_head_pivot')
  const torsoPivot=rig.group.getObjectByName('dummy_torso_pivot')
  const steelMat=new T.MeshStandardMaterial({color:0xd0dae8,metalness:0.62,roughness:0.24})
  const inkMat=new T.MeshBasicMaterial({color:0x141822,side:T.BackSide})
  const crimsonMat=new T.MeshToonMaterial({
    color:0x961c2c,
    polygonOffset:true,
    polygonOffsetFactor:-2,
    polygonOffsetUnits:-2
  })
  const goldMat=new T.MeshStandardMaterial({color:0xebc04c,metalness:0.80,roughness:0.20})
  const disposables=[]

  // 1. Bolder metallic steel chevron brow crown with upward peak & sharp V-point.
  if(headPivot){
    const crownGeo=buildBrowCrownGeometry()
    const crownMesh=new T.Mesh(crownGeo,steelMat)
    crownMesh.name='knight_brow_crown'
    const crownInkGeo=buildNormalOutline(crownGeo,0.008)
    const crownInk=new T.Mesh(crownInkGeo,inkMat)
    const crownGroup=new T.Group()
    crownGroup.add(crownMesh,crownInk)
    headPivot.add(crownGroup)
    disposables.push(crownGeo,crownInkGeo)
  }

  // 2. High neck sculpted crimson mantle, twin gold clasps, gold front lapel trim, chest crest & wispy hover flame.
  const hoverWisps=[]
  const emberMotes=[]
  let hoverGlow=null
  if(torsoPivot){
    const mantleGeo=buildHighNeckMantleGeometry()
    const mantle=new T.Mesh(mantleGeo,crimsonMat)
    mantle.name='knight_high_mantle'
    mantle.castShadow=true
    const mantleInkGeo=buildNormalOutline(mantleGeo,0.011)
    const mantleInk=new T.Mesh(mantleInkGeo,inkMat)
    torsoPivot.add(mantle,mantleInk)

    // Gold trim arc bordering the lower front lapel edge of the mantle
    const lapelGeo=new T.TorusGeometry(0.184,0.011,6,20,Math.PI*1.12)
    const lapel=new T.Mesh(lapelGeo,goldMat)
    lapel.rotation.set(Math.PI*0.5+0.12,0,Math.PI*0.94)
    lapel.position.set(0,0.896,0.015)
    torsoPivot.add(lapel)

    // Twin gold shoulder clasps positioned high on the front neck lapels
    const claspGeo=new T.SphereGeometry(0.030,12,10)
    const bezelGeo=new T.TorusGeometry(0.032,0.008,6,14)
    for(const side of [-1,1]){
      const cx=side*0.118,cy=0.908,cz=0.136
      const clasp=new T.Mesh(claspGeo,goldMat)
      clasp.position.set(cx,cy,cz)
      const bezel=new T.Mesh(bezelGeo,goldMat)
      bezel.position.set(cx,cy,cz-0.002)
      bezel.rotation.y=side*0.42
      const cInk=new T.Mesh(claspGeo,inkMat)
      cInk.position.copy(clasp.position)
      cInk.scale.setScalar(1.24)
      torsoPivot.add(clasp,bezel,cInk)
    }

    // Crisp slate-silver winged chest crest hugging the upper pill torso
    const crestTex=makeChestCrestTexture()
    const crestMat=new T.MeshBasicMaterial({map:crestTex,transparent:true,depthWrite:false,opacity:0.94})
    const crestGeo=new T.CylinderGeometry(0.184,0.198,0.29,18,1,true,-0.58,1.16)
    const crest=new T.Mesh(crestGeo,crestMat)
    crest.position.set(0,0.60,0)
    torsoPivot.add(crest)

    // Wispy dual golden hover flame + 4 tiny rising ember motes directly beneath the pill
    const emberTex=makeHoverEmberTexture()
    for(let i=0;i<2;i++){
      const wMat=new T.SpriteMaterial({map:emberTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0.86-i*0.24})
      const sp=new T.Sprite(wMat)
      sp.position.set((i?0.025:-0.015),-0.06-i*0.03,0)
      sp.scale.set(0.28+i*0.06,0.44+i*0.08,1)
      torsoPivot.add(sp)
      hoverWisps.push(sp)
      disposables.push(wMat)
    }
    const moteTex=makeEmberMoteTexture()
    for(let i=0;i<4;i++){
      const mMat=new T.SpriteMaterial({map:moteTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0.9})
      const mote=new T.Sprite(mMat)
      torsoPivot.add(mote)
      emberMotes.push({sprite:mote,phase:i*0.25,rx:((i%2)?1:-1)*(0.03+i*0.016),rz:(i-1.5)*0.02})
      disposables.push(mMat)
    }

    const floorGlowTex=makeFloorGlowTexture()
    const glowGeo=new T.PlaneGeometry(1.45,1.45).rotateX(-Math.PI*0.5)
    const glowMat=new T.MeshBasicMaterial({map:floorGlowTex,transparent:true,opacity:0.55,depthWrite:false,blending:T.AdditiveBlending})
    hoverGlow=new T.Mesh(glowGeo,glowMat)
    hoverGlow.position.set(0,0.012,0)
    rig.group.add(hoverGlow)

    disposables.push(mantleGeo,mantleInkGeo,lapelGeo,claspGeo,bezelGeo,crestTex,crestMat,crestGeo,emberTex,moteTex,floorGlowTex,glowGeo,glowMat)
  }

  return {
    hoverWisps,
    emberMotes,
    hoverGlow,
    dispose(){
      steelMat.dispose();inkMat.dispose();crimsonMat.dispose();goldMat.dispose()
      for(const d of disposables)d.dispose()
    }
  }
}

const SLASH_CLIPS=['sword_horizontal_slash','sword_rising_cut','sword_overhead_cleave']

export function createKnightActor(scene){
  const motion={clip:'idle_ready',at:[0,1],from:[0,0,0],yaw:0}
  const rig=createActor({
    as:'Knight',
    rig:{
      style:'knight',
      weapon:'sword',
      cloak:false,
      colors:['#242936','#ffb43a','#ffe885'],
      expressions:[{at:[0,1],browAngry:0.90,manaSpark:0.32}],
      motions:[motion]
    }
  },{duration:1})

  const details=attachKnightReferenceDetails(rig)
  const torsoPivot=rig.group.getObjectByName('dummy_torso_pivot')
  const headPivot=rig.group.getObjectByName('dummy_head_pivot')
  const handLNode=rig.group.getObjectByName('dummy_hand_L')
  const handRNode=rig.group.getObjectByName('dummy_hand_R')
  const torsoMesh=rig.group.getObjectByName('dummy_torso')
  const baseBodyColor=torsoMesh?.material?.color?.clone()||new T.Color('#eef2f8')

  // Real stateful world-space Verlet/PBD cloth cape mounted directly to scene.
  const realCape=createRealPhysicsCape(scene)

  // Rebuild sword visuals with swept silver crossguard, beveled steel blade & glowing golden fuller.
  const swordGroup=rig.group.getObjectByName('weapon_sword')
  const disposeSword=restyleKnightSword(swordGroup)

  // Attach art-accurate gold-trimmed gunmetal kite shield to left hand node — HIDDEN until shield_parry ability is unlocked!
  const shieldRig=buildKnightShield()
  shieldRig.group.position.set(-0.08,0.04,0.12)
  shieldRig.group.rotation.set(0,0.35,0)
  shieldRig.group.visible=false
  if(handLNode)handLNode.add(shieldRig.group)
  else rig.sockets.hand_L?.add(shieldRig.group)

  scene.add(rig.group)

  let slashIdx=0,slashTimer=0,slashDur=0.42
  let dashTimer=0,hitFlash=0,walkPhase=0,moveWeight=0
  let castTimer=0,pulseTimer=0,blockRecoil=0,guardWeight=0
  let renderYaw=0,yawReady=false
  let leanPitch=0,leanRoll=0
  const baseOut=new T.Vector3(),tipOut=new T.Vector3(),tmpHand=new T.Vector3()
  const prevTorsoQ=new T.Quaternion(),newTorsoQ=new T.Quaternion(),deltaQ=new T.Quaternion(),headRel=new T.Vector3()

  function triggerSlash(dur=0.40,clipName=null){
    const idx=clipName?SLASH_CLIPS.indexOf(clipName):-1
    slashIdx=idx>=0?idx:(slashIdx+1)%SLASH_CLIPS.length
    slashDur=Math.max(0.16,dur)
    slashTimer=slashDur
    yawReady=false
  }

  function triggerDash(){
    dashTimer=0.34
  }

  function triggerHit(){
    hitFlash=0.24
  }

  function triggerCast(){
    castTimer=0.24
  }

  function triggerGarlicPulse(){
    pulseTimer=0.30
  }

  function triggerShieldBlock(){
    blockRecoil=0.18
  }

  function update({dt,elapsed,x,z,vx,vz,aimAngle,dashing,parryActive,shieldUnlocked,ultimaActive}){
    const speed=Math.hypot(vx,vz)
    const moving=speed>0.22
    const targetWeight=moving?Math.min(1,speed/2.8):0
    moveWeight+=(targetWeight-moveWeight)*Math.min(1,dt*10)
    if(moving)walkPhase=(walkPhase+dt*(1.08+speed*0.28))%1

    dashTimer=Math.max(0,dashTimer-dt)
    slashTimer=Math.max(0,slashTimer-dt)
    hitFlash=Math.max(0,hitFlash-dt)
    castTimer=Math.max(0,castTimer-dt)
    pulseTimer=Math.max(0,pulseTimer-dt)
    blockRecoil=Math.max(0,blockRecoil-dt)
    guardWeight+=((parryActive?1:0)-guardWeight)*Math.min(1,dt*14)

    // Smooth shortest-angle damped facing (snaps cleanly on slash start).
    if(!yawReady){renderYaw=aimAngle;yawReady=true}
    else{
      let diff=aimAngle-renderYaw
      while(diff>Math.PI)diff-=Math.PI*2
      while(diff<-Math.PI)diff+=Math.PI*2
      renderYaw+=diff*Math.min(1,dt*20)
    }

    // Use authored combat clips for combat actions while preserving walk bounce during swings.
    let clip='idle_ready'
    let phase=0.5-0.5*Math.cos(elapsed*Math.PI*0.65)
    let walkBlend=moveWeight>0.03?1.0:0
    if(ultimaActive){
      clip='hover_aura_burst'
      phase=0.5-0.5*Math.cos(elapsed*Math.PI*1.8)
    }else if(parryActive||guardWeight>0.25){
      clip='guard_raise'
      phase=0.22+guardWeight*0.26
      walkBlend=moveWeight>0.03?0.55:0
    }else if(dashing||dashTimer>0){
      clip='dodge_roll_counter'
      phase=Math.min(1,1-dashTimer/0.34)
      walkBlend=0
    }else if(slashTimer>0){
      clip=SLASH_CLIPS[slashIdx]
      phase=Math.min(1,1-slashTimer/slashDur)
      walkBlend=moveWeight>0.03?0.65:0
    }

    motion.clip=clip
    motion.from=[x,0,z]
    motion.yaw=renderYaw
    rig.update(phase,1,0.35+speed*0.09)
    // Cancel baked horizontal clip root-motion offsets so WASD never teleports or snaps.
    rig.group.position.set(x,0,z)
    rig.group.updateMatrixWorld(true)

    // Lean in movement direction, lively up/down hop, head following torso tilt, and micro combat gestures.
    if(torsoPivot){
      const sinA=Math.sin(renderYaw),cosA=Math.cos(renderYaw)
      const fwd=vx*sinA+vz*cosA
      const right=vx*cosA-vz*sinA
      const k=Math.min(1,dt*11)
      leanPitch+=(Math.max(-0.24,Math.min(0.28,fwd*0.065))-leanPitch)*k
      leanRoll+=(Math.max(-0.24,Math.min(0.24,-right*0.065))-leanRoll)*k
      const hop=Math.abs(Math.sin(walkPhase*Math.PI*2))*0.115*moveWeight*walkBlend
      const sway=Math.sin(walkPhase*Math.PI*2)*0.08*moveWeight*walkBlend
      const pulseLift=pulseTimer>0?Math.sin((1-pulseTimer/0.30)*Math.PI)*0.048:0
      const recoilPitch=blockRecoil>0?-Math.sin((1-blockRecoil/0.18)*Math.PI)*0.16:0

      // Capture torso orientation & head offset before applying lean so the head rides rigidly with the tilted body.
      prevTorsoQ.setFromEuler(torsoPivot.rotation)
      if(headPivot)headRel.copy(headPivot.position).sub(torsoPivot.position)

      torsoPivot.position.y+=hop+pulseLift
      torsoPivot.rotation.x+=leanPitch+recoilPitch
      torsoPivot.rotation.z+=leanRoll+sway
      torsoPivot.updateMatrixWorld(true)

      if(headPivot){
        newTorsoQ.setFromEuler(torsoPivot.rotation)
        deltaQ.copy(newTorsoQ).multiply(prevTorsoQ.invert())
        headRel.applyQuaternion(deltaQ)
        headPivot.position.copy(torsoPivot.position).add(headRel)
        headPivot.position.y+=hop*0.05
        headPivot.rotation.x+=(leanPitch+recoilPitch)*0.65
        headPivot.rotation.z+=(leanRoll+sway)*0.65
        headPivot.updateMatrixWorld(true)
      }
      if(handLNode&&handRNode){
        const swing=Math.sin(walkPhase*Math.PI*2)*moveWeight*walkBlend
        const leanX=-Math.sin(leanRoll)*0.22*walkBlend
        const leanZ=Math.sin(leanPitch)*0.22*walkBlend
        const castLift=castTimer>0?Math.sin((1-castTimer/0.24)*Math.PI)*0.14:0
        const shieldKick=blockRecoil>0?-Math.sin((1-blockRecoil/0.18)*Math.PI)*0.10:0
        handLNode.position.x+=leanX
        handLNode.position.z+=swing*0.14+leanZ+shieldKick
        handLNode.position.y+=hop+pulseLift+Math.max(0,swing)*0.055+castLift
        handLNode.updateMatrixWorld(true)
        if(slashTimer<=0){
          handRNode.position.x+=leanX
          handRNode.position.z-=swing*0.08-leanZ
          handRNode.position.y+=hop+pulseLift+Math.max(0,-swing)*0.04
          handRNode.updateMatrixWorld(true)
          if(rig.sockets.hand_R?.parent){
            tmpHand.copy(handRNode.position).applyMatrix4(rig.group.matrixWorld)
            rig.sockets.hand_R.parent.worldToLocal(tmpHand)
            rig.sockets.hand_R.position.copy(tmpHand)
            rig.sockets.hand_R.updateMatrixWorld(true)
          }
        }
      }
    }

    // Solve real world-space Verlet/PBD cloth physics after torso & head matrices are finalized.
    realCape.update(dt,elapsed,torsoPivot,headPivot,vx,vz,dashing)

    shieldRig.group.visible=!!shieldUnlocked
    if(torsoMesh?.material?.color){
      if(hitFlash>0)torsoMesh.material.color.set('#ffb2b2')
      else if(dashing)torsoMesh.material.color.set('#b8f0ff')
      else torsoMesh.material.color.copy(baseBodyColor)
    }
    for(let i=0;i<details.hoverWisps.length;i++){
      const w=details.hoverWisps[i]
      const s=0.92+Math.sin(elapsed*(9.5+i*3.1)+i*1.7)*0.14
      w.scale.set((0.28+i*0.06)*s,(0.44+i*0.08)*(0.9+Math.cos(elapsed*(11.5+i*2.4))*0.15),1)
      w.position.x=(i?0.025:-0.015)+Math.sin(elapsed*6.2+i*2.6)*0.024
    }
    for(let i=0;i<details.emberMotes.length;i++){
      const m=details.emberMotes[i]
      const life=(elapsed*0.9+m.phase)%1
      m.sprite.position.set(m.rx+Math.sin(elapsed*5+i)*0.025,-0.02-life*0.18,m.rz)
      const sz=0.055*(1-life*0.65)
      m.sprite.scale.set(sz,sz,1)
      m.sprite.material.opacity=Math.sin(life*Math.PI)*0.92
    }
    if(details.hoverGlow){
      details.hoverGlow.material.opacity=0.48+Math.sin(elapsed*7.5)*0.08
    }
  }

  function resetCape(){
    realCape.reset(torsoPivot)
  }

  function getWeaponSegment(b=baseOut,t=tipOut){
    rig.group.updateMatrixWorld(true)
    rig.sockets.weapon_base?.getWorldPosition(b)
    rig.sockets.weapon_tip?.getWorldPosition(t)
    return {base:b,tip:t}
  }

  function dispose(){
    realCape.dispose()
    disposeSword()
    shieldRig.dispose()
    details.dispose()
    scene.remove(rig.group)
    rig.dispose()
  }

  return {rig,triggerSlash,triggerDash,triggerHit,triggerCast,triggerGarlicPulse,triggerShieldBlock,resetCape,getWeaponSegment,update,dispose}
}

const ARCHETYPE_SPECS={
  bat:{style:'archmage_dusk',bodyTint:'#463d66',weapon:'none',cloak:false,colors:['#1b162a','#463d66','#ff63b3'],scale:0.50,wings:true,wingColor:0x2c2246,wingScale:1.05,clip:'aerial_glide_chase'},
  zombie:{style:'archmage_dusk',bodyTint:'#7d90b4',weapon:'none',cloak:false,colors:['#1b2030','#7d90b4','#9ef06c'],scale:0.92,clip:'idle_ready'},
  slime:{style:'archmage_dusk',bodyTint:'#48b8e6',weapon:'none',cloak:false,colors:['#143850','#48b8e6','#d6ffff'],scale:0.62,clip:'hover_aura_burst'},
  mini_slime:{style:'archmage_dusk',bodyTint:'#66d2ff',weapon:'none',cloak:false,colors:['#143850','#66d2ff','#e8ffff'],scale:0.44,clip:'hover_aura_burst'},
  skeleton:{style:'archmage_dusk',bodyTint:'#c4c0b6',weapon:'sword',cloak:false,colors:['#2a2f3a','#c4c0b6','#5cf2ff'],scale:0.98,clip:'idle_ready'},
  cultist:{style:'archmage_dusk',bodyTint:'#52447d',weapon:'crescent_staff',cloak:true,colors:['#181226','#52447d','#d380ff'],scale:1.0,clip:'mage_standoff_breath'},
  elite_skeleton:{style:'archmage_dusk',bodyTint:'#d8cbb8',weapon:'axe',cloak:true,colors:['#24171d','#d8cbb8','#ff4d3c'],scale:1.38,clip:'idle_ready'},
  elite_gargoyle:{style:'archmage_dusk',bodyTint:'#58566a',weapon:'hammer',cloak:true,colors:['#191922','#58566a','#ff9838'],scale:1.48,wings:true,wingColor:0x363442,wingScale:1.35,clip:'aerial_glide_chase'},
  boss_count:{style:'archmage_ivory',bodyTint:'#f2edf8',weapon:'scythe',cloak:true,colors:['#2c0b16','#f2edf8','#ff2d4f'],scale:1.72,wings:true,wingColor:0x781428,wingScale:1.65,crown:true,clip:'hover_aura_burst'}
}

function buildEnemyActor(archetype){
  const spec=ARCHETYPE_SPECS[archetype]||ARCHETYPE_SPECS.zombie
  const motion={clip:spec.clip,at:[0,1],from:[0,0,0],yaw:0}
  const rig=createActor({
    as:'enemy_'+archetype,
    rig:{
      style:spec.style,
      weapon:spec.weapon,
      cloak:spec.cloak,
      colors:spec.colors,
      scale:spec.scale,
      expressions:[{at:[0,1],browAngry:0.65}],
      motions:[motion]
    }
  },{duration:1})

  const torsoPivot=rig.group.getObjectByName('dummy_torso_pivot')
  const headPivot=rig.group.getObjectByName('dummy_head_pivot')
  const torsoMesh=rig.group.getObjectByName('dummy_torso')
  const baseColor=new T.Color(spec.bodyTint)
  if(torsoMesh?.material?.color)torsoMesh.material.color.copy(baseColor)

  let wingPair=null
  if(spec.wings&&torsoPivot){
    wingPair=buildWingPair(spec.wingColor||0x2c2246,spec.wingScale||1)
    torsoPivot.add(wingPair.left,wingPair.right)
  }
  if(spec.crown&&headPivot){
    const crown=new T.Mesh(
      new T.TorusGeometry(0.28,0.036,6,18).rotateX(Math.PI*0.5),
      new T.MeshBasicMaterial({color:0xf4c44e})
    )
    crown.position.y=0.33
    headPivot.add(crown)
  }

  return {archetype,rig,motion,torsoPivot,torsoMesh,baseColor,wingPair,inUse:false,assignedId:null,defaultClip:spec.clip}
}

export function createEnemyActorPool(scene){
  const pools=new Map()
  const active=new Map()
  const tmpWarnColor=new T.Color('#ff5a65')

  function acquire(enemy){
    let rec=active.get(enemy.id)
    if(rec)return rec
    let list=pools.get(enemy.archetype)
    if(!list){list=[];pools.set(enemy.archetype,list)}
    rec=list.find(a=>!a.inUse)
    if(!rec){
      rec=buildEnemyActor(enemy.archetype)
      scene.add(rec.rig.group)
      list.push(rec)
    }
    rec.inUse=true
    rec.assignedId=enemy.id
    rec.rig.group.visible=true
    active.set(enemy.id,rec)
    return rec
  }

  function sync(enemies,elapsed){
    const seen=new Set()
    for(const e of enemies){
      seen.add(e.id)
      const rec=acquire(e)
      const speed=e.speed||2.5
      let clip=rec.defaultClip
      let phase=0.5-0.5*Math.cos((elapsed*(0.85+speed*0.16)+e.phase)*Math.PI)
      if(e.stun>0||e.flash>0.03){
        clip='stagger_knockback'
        phase=0.3
      }else if(e.castTimer>0){
        clip='staff_thrust_fire'
        phase=Math.min(1,1-e.castTimer/0.45)
      }
      const enemyY=e.bodyType==='bat'?0.26+Math.sin(elapsed*6.5+e.phase)*0.11:0
      rec.motion.clip=clip
      rec.motion.from=[e.x,enemyY,e.z]
      rec.motion.yaw=e.angle||0
      rec.rig.update(phase,1,0.3)
      rec.rig.group.position.set(e.x,enemyY,e.z)
      rec.rig.group.updateMatrixWorld(true)

      if(rec.torsoPivot){
        if(clip==='idle_ready'&&!(e.windup>0)&&!(e.lungeTimer>0)){
          const hop=Math.abs(Math.sin(elapsed*(2.4+speed*0.35)+e.phase))*0.065
          const wobble=Math.sin(elapsed*(2.4+speed*0.35)+e.phase)*0.09
          rec.torsoPivot.position.y+=hop
          rec.torsoPivot.rotation.z+=wobble
        }
        if(e.windup>0){
          const f=Math.min(1,1-e.windup/Math.max(0.05,e.windupMax||0.62))
          rec.torsoPivot.rotation.x-=0.30*Math.sin(f*Math.PI*0.75)
          rec.torsoPivot.position.y-=0.04*f
          rec.torsoPivot.scale.y=1-0.06*f
        }else if(e.lungeTimer>0){
          const f=Math.min(1,e.lungeTimer/0.24)
          rec.torsoPivot.rotation.x+=0.38*f
          rec.torsoPivot.scale.y=1
        }else{
          rec.torsoPivot.scale.y=1
        }
      }
      if(rec.wingPair){
        const flap=Math.sin(elapsed*(e.bodyType==='bat'?15:6.2)+e.phase)*0.55
        rec.wingPair.left.rotation.y=flap
        rec.wingPair.right.rotation.y=-flap
      }
      if(rec.torsoMesh?.material?.color){
        if(e.flash>0)rec.torsoMesh.material.color.set('#ffffff')
        else if(e.windup>0)rec.torsoMesh.material.color.copy(rec.baseColor).lerp(tmpWarnColor,0.45)
        else rec.torsoMesh.material.color.copy(rec.baseColor)
      }
    }
    for(const [id,rec] of active){
      if(!seen.has(id)){
        rec.inUse=false
        rec.assignedId=null
        rec.rig.group.visible=false
        active.delete(id)
      }
    }
  }

  function dispose(){
    for(const list of pools.values()){
      for(const rec of list){
        if(rec.wingPair){
          rec.wingPair.geo.dispose()
          rec.wingPair.mat.dispose()
          rec.wingPair.inkMat.dispose()
        }
        scene.remove(rec.rig.group)
        rec.rig.dispose()
      }
    }
    pools.clear()
    active.clear()
  }

  return {sync,dispose}
}

export function createChestVisuals(scene){
  const map=new Map()
  const woodMat=new T.MeshToonMaterial({color:0x4a3846})
  const goldMat=new T.MeshToonMaterial({color:0xf3c34d})
  const rubyMat=new T.MeshToonMaterial({color:0x9e2438})
  const inkMat=new T.MeshBasicMaterial({color:0x11131a,side:T.BackSide})
  const boxGeo=new T.BoxGeometry(0.95,0.68,0.68)
  const lidGeo=new T.BoxGeometry(1.02,0.22,0.74)

  function buildMesh(chestType){
    const g=new T.Group()
    const baseMat=chestType==='gold'?goldMat:chestType==='elite'?rubyMat:woodMat
    const body=new T.Mesh(boxGeo,baseMat);body.position.y=0.34;body.castShadow=true;body.receiveShadow=true
    const ink=new T.Mesh(boxGeo,inkMat);ink.position.y=0.34;ink.scale.setScalar(1.08)
    const lid=new T.Mesh(lidGeo,goldMat);lid.position.y=0.72;lid.castShadow=true
    g.add(body,ink,lid)

    const extras={}
    if(chestType==='barrier'){
      const cageMat=new T.MeshBasicMaterial({color:0x52dcff,transparent:true,opacity:0.6,wireframe:true,depthWrite:false,blending:T.AdditiveBlending})
      const shellMat=new T.MeshBasicMaterial({color:0x52dcff,transparent:true,opacity:0.16,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
      const dome=new T.Group();dome.position.y=0.58
      dome.add(new T.Mesh(new T.IcosahedronGeometry(1.22,1),cageMat),new T.Mesh(new T.IcosahedronGeometry(1.12,0),shellMat))
      const ring=new T.Mesh(new T.RingGeometry(1.12,1.3,28).rotateX(-Math.PI*0.5),new T.MeshBasicMaterial({color:0x52dcff,transparent:true,opacity:0.6,side:T.DoubleSide,depthWrite:false}))
      ring.position.y=0.05
      g.add(dome,ring)
      extras.dome=dome;extras.cageMat=cageMat;extras.shellMat=shellMat
    }else if(chestType==='gold'){
      const halo=new T.Mesh(new T.TorusGeometry(0.45,0.05,8,20).rotateX(Math.PI*0.5),new T.MeshBasicMaterial({color:0xffe67a}))
      halo.position.y=1.22
      const ring=new T.Mesh(new T.RingGeometry(1.75,1.98,32).rotateX(-Math.PI*0.5),new T.MeshBasicMaterial({color:0xf4c44e,transparent:true,opacity:0.65,side:T.DoubleSide,depthWrite:false}))
      ring.position.y=0.05
      g.add(halo,ring)
      extras.halo=halo
    }else{
      const beam=new T.Mesh(new T.CylinderGeometry(0.18,0.52,14,12,1,true),new T.MeshBasicMaterial({color:0xff7b5c,transparent:true,opacity:0.28,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
      beam.position.y=7.0
      const halo=new T.Mesh(new T.OctahedronGeometry(0.28,0),new T.MeshBasicMaterial({color:0xffd86b}))
      halo.position.y=1.45
      g.add(beam,halo)
      extras.halo=halo
    }
    return {group:g,extras}
  }

  function sync(chests,elapsed){
    const alive=new Set()
    for(const ch of chests){
      alive.add(ch.id)
      let rec=map.get(ch.id)
      if(!rec){
        rec=buildMesh(ch.chestType)
        scene.add(rec.group)
        map.set(ch.id,rec)
      }
      rec.group.position.set(ch.x,0,ch.z)
      rec.group.rotation.y=ch.rotY||0
      if(ch.chestType==='barrier'&&rec.extras.dome){
        rec.extras.dome.visible=!ch.barrierBroken
        if(!ch.barrierBroken){
          rec.extras.dome.rotation.y=elapsed*1.4
          rec.extras.cageMat.color.setHex(ch.flash>0?0xffffff:0x52dcff)
          const hpFrac=Math.max(0.25,ch.barrierHp/ch.barrierMaxHp)
          rec.extras.shellMat.opacity=0.08+0.14*hpFrac
        }
      }
      if(ch.chestType==='gold'&&rec.extras.halo){
        rec.extras.halo.position.y=1.22+Math.sin(elapsed*3.4)*0.12
        rec.extras.halo.rotation.z=elapsed*1.6
      }
      if(ch.chestType==='elite'&&rec.extras.halo){
        rec.extras.halo.rotation.y=elapsed*2.5
        rec.extras.halo.position.y=1.45+Math.sin(elapsed*4.0)*0.14
      }
    }
    for(const [id,rec] of map){
      if(!alive.has(id)){scene.remove(rec.group);map.delete(id)}
    }
  }

  function dispose(){
    for(const rec of map.values())scene.remove(rec.group)
    map.clear()
    boxGeo.dispose();lidGeo.dispose()
  }

  return {sync,dispose}
}

export function createSurvivalRenderers(scene){
  const shadowTex=makeShadowTex()
  const knight=createKnightActor(scene)
  const enemyPool=createEnemyActorPool(scene)
  const chests=createChestVisuals(scene)

  const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:0.6})
  const shadowGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI*0.5)
  const shadowInst=new T.InstancedMesh(shadowGeo,shadowMat,MAX_SHADOWS)
  shadowInst.frustumCulled=false;shadowInst.renderOrder=1
  scene.add(shadowInst)

  const gemGeo=new T.OctahedronGeometry(0.22,0)
  const gemMat=new T.MeshBasicMaterial({color:0xffffff})
  const gemInst=new T.InstancedMesh(gemGeo,gemMat,MAX_GEMS)
  gemInst.frustumCulled=false;scene.add(gemInst)

  const coinGeo=new T.CylinderGeometry(0.24,0.24,0.06,12).rotateX(Math.PI*0.5)
  const coinMat=new T.MeshBasicMaterial({color:0xffffff})
  const coinInst=new T.InstancedMesh(coinGeo,coinMat,MAX_COINS)
  coinInst.frustumCulled=false;scene.add(coinInst)

  const itemGeo=new T.OctahedronGeometry(0.34,1)
  const itemMat=new T.MeshBasicMaterial({color:0xffffff})
  const itemInst=new T.InstancedMesh(itemGeo,itemMat,MAX_RUN_ITEMS)
  itemInst.frustumCulled=false;scene.add(itemInst)

  // Real dagger meshes from Eteru weapons.js for orbiting Aether Blades.
  const orbitGroup=new T.Group()
  const orbitMeshes=Array.from({length:8},()=>{
    const d=buildWeaponMesh('dagger',['#18304a','#52dcff','#e6ffff'])
    d.group.scale.setScalar(1.9)
    d.group.visible=false
    orbitGroup.add(d.group)
    return d.group
  })
  scene.add(orbitGroup)

  const dummyObj=new T.Object3D()
  const tmpColor=new T.Color()

  // Every createActor already renders its own crisp dummy contact shadows.
  function syncEnemies(enemies,elapsed){
    enemyPool.sync(enemies,elapsed)
    return 0
  }

  function syncPickups(pickups,elapsed,shOffset){
    let gi=0,ci=0,ii=0,sh=shOffset
    for(const p of pickups){
      const y=0.35+Math.sin(elapsed*4.8+p.phase)*0.09
      if(sh<MAX_SHADOWS){
        dummyObj.position.set(p.x,0.015,p.z)
        dummyObj.rotation.set(0,0,0)
        dummyObj.scale.setScalar(p.radius*1.8)
        dummyObj.updateMatrix()
        shadowInst.setMatrixAt(sh++,dummyObj.matrix)
      }
      if(p.category==='coin'){
        if(ci>=MAX_COINS)continue
        dummyObj.position.set(p.x,y,p.z)
        dummyObj.rotation.set(0,elapsed*4.2+p.phase,0)
        dummyObj.scale.setScalar(p.radius*4.0)
        dummyObj.updateMatrix()
        coinInst.setMatrixAt(ci,dummyObj.matrix)
        coinInst.setColorAt(ci,tmpColor.set(p.color))
        ci++
      }else if(p.pickupType.startsWith('xp_')){
        if(gi>=MAX_GEMS)continue
        dummyObj.position.set(p.x,y,p.z)
        dummyObj.rotation.set(0.35,elapsed*3.0+p.phase,0.35)
        dummyObj.scale.setScalar(p.radius*4.2)
        dummyObj.updateMatrix()
        gemInst.setMatrixAt(gi,dummyObj.matrix)
        gemInst.setColorAt(gi,tmpColor.set(p.color))
        gi++
      }else{
        if(ii>=MAX_RUN_ITEMS)continue
        dummyObj.position.set(p.x,y+0.12,p.z)
        dummyObj.rotation.set(0,elapsed*3.2+p.phase,0)
        dummyObj.scale.setScalar(p.radius*3.4)
        dummyObj.updateMatrix()
        itemInst.setMatrixAt(ii,dummyObj.matrix)
        itemInst.setColorAt(ii,tmpColor.set(p.color))
        ii++
      }
    }
    gemInst.count=gi;coinInst.count=ci;itemInst.count=ii
    shadowInst.count=Math.min(MAX_SHADOWS,sh)
    for(const m of [gemInst,coinInst,itemInst,shadowInst]){
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }

  function syncOrbitBlades(px,pz,orbitList){
    for(let i=0;i<orbitMeshes.length;i++){
      const m=orbitMeshes[i]
      if(i<orbitList.length){
        const b=orbitList[i]
        m.visible=true
        m.position.set(px+Math.cos(b.angle)*b.radius,0.88,pz+Math.sin(b.angle)*b.radius)
        m.rotation.y=-b.angle+Math.PI*0.5
      }else m.visible=false
    }
  }

  function dispose(){
    knight.dispose()
    enemyPool.dispose()
    chests.dispose()
    shadowTex.dispose()
    for(const m of [shadowInst,gemInst,coinInst,itemInst,orbitGroup])scene.remove(m)
    for(const g of [shadowGeo,gemGeo,coinGeo,itemGeo])g.dispose()
  }

  return {knight,chests,syncEnemies,syncPickups,syncOrbitBlades,dispose}
}
