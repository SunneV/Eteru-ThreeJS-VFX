// Procedural 18-bone articulated actor rig with 6 visual styles, 13 sockets, 6-segment cloak, and twin 4-segment hair chains.
// Pure deterministic f(t): zero ShaderMaterial usage, full dispose().
import * as T from 'three'
import {BONE_NAMES,solvePose} from './clips.js'
import {attachWeaponSockets,buildWeaponMesh} from './weapons.js'

const DEFAULT_COLORS={
  silhouette:['#0b0e18','#1b243c','#4de2ff'],
  mannequin:['#2b3342','#dad7ce','#6ee7ff'],
  knight:['#1c2330','#8a96aa','#ffb84d'],
  mage:['#16122c','#392a6a','#74e8ff'],
  archmage_ivory:['#1a2234','#f2f5ff','#f5c852'],
  archmage_witch:['#0d1018','#1e2436','#44ff9c'],
  archmage_dusk:['#131020','#231e36','#c070ff']
}

function makePauldronGeo(){
  const pts=[
    new T.Vector2(0.01,0.11),
    new T.Vector2(0.09,0.095),
    new T.Vector2(0.14,0.04),
    new T.Vector2(0.155,-0.04),
    new T.Vector2(0.13,-0.09)
  ]
  const geo=new T.LatheGeometry(pts,14,0,Math.PI*1.35)
  geo.rotateY(-Math.PI*0.18)
  return geo
}

function makeCloakGeo(topW,botW,len){
  const shape=new T.Shape()
  shape.moveTo(-topW*0.5,0)
  shape.lineTo(topW*0.5,0)
  shape.lineTo(botW*0.5,-len)
  shape.lineTo(-botW*0.5,-len)
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:0.014,bevelEnabled:true,bevelThickness:0.004,bevelSize:0.005,bevelSegments:1})
  geo.translate(0,0,-0.007)
  return geo
}

function addLimbCapsule(parent,r,len,yOff,mat,cast=true){
  const mesh=new T.Mesh(new T.CapsuleGeometry(r,Math.max(0.02,len-r*2),6,10),mat)
  mesh.position.set(0,yOff,0)
  mesh.castShadow=cast
  mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}

function addBox(parent,w,h,d,pos,mat,rot){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
  mesh.position.set(pos[0],pos[1],pos[2])
  if(rot)mesh.rotation.set(rot[0],rot[1],rot[2])
  mesh.castShadow=true
  mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}

function addJointRing(parent,r,mat,rotX=Math.PI*0.5){
  const ring=new T.Mesh(new T.TorusGeometry(r,r*0.22,6,14),mat)
  ring.rotation.x=rotX
  parent.add(ring)
  return ring
}

function buildSkeleton(weapon='sword'){
  const root=new T.Group()
  root.name='actor_root'
  const bones={}
  const makeBone=(name,parent,pos)=>{
    const n=new T.Group()
    n.name=name
    n.position.set(pos[0],pos[1],pos[2])
    parent.add(n)
    bones[name]=n
    return n
  }

  const pelvis=makeBone('pelvis',root,[0,0.94,0])
  const spine=makeBone('spine',pelvis,[0,0.14,0])
  const chest=makeBone('chest',spine,[0,0.22,0])
  const neck=makeBone('neck',chest,[0,0.21,0])
  const head=makeBone('head',neck,[0,0.12,0])

  const shoulderL=makeBone('shoulderL',chest,[0.18,0.17,0])
  const upperArmL=makeBone('upperArmL',shoulderL,[0.06,-0.02,0])
  const forearmL=makeBone('forearmL',upperArmL,[0,-0.28,0])
  const handL=makeBone('handL',forearmL,[0,-0.26,0])

  const shoulderR=makeBone('shoulderR',chest,[-0.18,0.17,0])
  const upperArmR=makeBone('upperArmR',shoulderR,[-0.06,-0.02,0])
  const forearmR=makeBone('forearmR',upperArmR,[0,-0.28,0])
  const handR=makeBone('handR',forearmR,[0,-0.26,0])

  const thighL=makeBone('thighL',pelvis,[0.105,-0.04,0])
  const shinL=makeBone('shinL',thighL,[0,-0.44,0])
  const footL=makeBone('footL',shinL,[0,-0.44,0])

  const thighR=makeBone('thighR',pelvis,[-0.105,-0.04,0])
  const shinR=makeBone('shinR',thighR,[0,-0.44,0])
  const footR=makeBone('footR',shinR,[0,-0.44,0])

  // 6-segment cape/cloak chain
  const cloak=[]
  let cParent=chest
  for(let i=0;i<6;i++){
    const seg=new T.Group()
    seg.name='cloak_'+i
    seg.position.set(0,i===0?0.17:-0.19,i===0?-0.12:0)
    cParent.add(seg)
    cloak.push(seg)
    cParent=seg
  }

  // Twin 4-segment hair chains parented to head
  const hairL=[],hairR=[]
  let pL=head,pR=head
  for(let i=0;i<4;i++){
    const sL=new T.Group()
    sL.name='hairL_'+i
    sL.position.set(i===0?0.095:0,i===0?0.14:-0.14,i===0?-0.05:0)
    pL.add(sL)
    hairL.push(sL)
    pL=sL

    const sR=new T.Group()
    sR.name='hairR_'+i
    sR.position.set(i===0?-0.095:0,i===0?0.14:-0.14,i===0?-0.05:0)
    pR.add(sR)
    hairR.push(sR)
    pR=sR
  }

  // Named socket markers (13 sockets)
  const makeSocket=(name,parent,pos)=>{
    const n=new T.Object3D()
    n.name=name
    n.position.set(pos[0],pos[1],pos[2])
    parent.add(n)
    return n
  }
  const sockets={
    origin:makeSocket('origin',root,[0,0,0]),
    chest:makeSocket('chest',chest,[0,0.08,0]),
    head:makeSocket('head',head,[0,0.12,0]),
    hand_L:makeSocket('hand_L',handL,[0,-0.04,0]),
    hand_R:makeSocket('hand_R',handR,[0,-0.04,0]),
    foot_L:makeSocket('foot_L',footL,[0,-0.05,0.06]),
    foot_R:makeSocket('foot_R',footR,[0,-0.05,0.06]),
    front_guard:makeSocket('front_guard',chest,[0,0.06,0.56])
  }

  const hilt=new T.Group()
  hilt.name='weapon_hilt'
  hilt.position.set(0,-0.04,0.02)
  handR.add(hilt)
  Object.assign(sockets,attachWeaponSockets(hilt,weapon))

  return {root,bones,cloak,hairL,hairR,sockets,hilt}
}

function createStyleMaterials(style,colors,isGhost){
  const pal=colors?.length===3?colors:(DEFAULT_COLORS[style]??DEFAULT_COLORS.silhouette)
  const [shadow,body,highlight]=pal
  const opacity=isGhost?0.42:1
  const transparent=isGhost
  if(style==='silhouette'){
    return {
      primary:new T.MeshPhysicalMaterial({color:shadow,emissive:body,emissiveIntensity:0.28,roughness:0.42,metalness:0.25,sheen:0.85,sheenColor:new T.Color(highlight),sheenRoughness:0.35,transparent,opacity}),
      accent:new T.MeshStandardMaterial({color:body,emissive:highlight,emissiveIntensity:0.45,roughness:0.32,metalness:0.5,transparent,opacity}),
      glow:new T.MeshStandardMaterial({color:highlight,emissive:highlight,emissiveIntensity:2.6,roughness:0.12,transparent,opacity}),
      cape:new T.MeshPhysicalMaterial({color:shadow,emissive:body,emissiveIntensity:0.18,roughness:0.65,sheen:0.9,sheenColor:new T.Color(highlight),side:T.DoubleSide,transparent,opacity})
    }
  }
  if(style==='mannequin'){
    return {
      primary:new T.MeshStandardMaterial({color:0xdad7ce,roughness:0.52,metalness:0.08}),
      accent:new T.MeshStandardMaterial({color:0x3a4252,roughness:0.38,metalness:0.65}),
      glow:new T.MeshStandardMaterial({color:highlight,emissive:highlight,emissiveIntensity:1.5,roughness:0.2}),
      cape:new T.MeshPhysicalMaterial({color:body,roughness:0.68,sheen:0.5,sheenColor:new T.Color(highlight),side:T.DoubleSide})
    }
  }
  if(style==='knight'){
    return {
      primary:new T.MeshPhysicalMaterial({color:0x8c98ac,metalness:0.82,roughness:0.26,clearcoat:0.32,clearcoatRoughness:0.25}),
      accent:new T.MeshStandardMaterial({color:0x232936,metalness:0.65,roughness:0.42}),
      trim:new T.MeshStandardMaterial({color:0xd8a84e,metalness:0.85,roughness:0.24}),
      glow:new T.MeshStandardMaterial({color:highlight,emissive:highlight,emissiveIntensity:2.4,roughness:0.15}),
      cape:new T.MeshPhysicalMaterial({color:shadow,emissive:body,emissiveIntensity:0.16,roughness:0.7,sheen:0.75,sheenColor:new T.Color(highlight),side:T.DoubleSide})
    }
  }
  if(style==='archmage_ivory'){
    return {
      primary:new T.MeshPhysicalMaterial({color:0xf2f5ff,emissive:0xdde6ff,emissiveIntensity:0.08,roughness:0.38,metalness:0.08,sheen:0.85,sheenColor:new T.Color(0xffffff),sheenRoughness:0.28,side:T.DoubleSide}),
      accent:new T.MeshStandardMaterial({color:0x1a2234,roughness:0.48,metalness:0.28}),
      boot:new T.MeshStandardMaterial({color:0x5c3622,roughness:0.55,metalness:0.08}),
      gem:new T.MeshStandardMaterial({color:0xd81c30,emissive:0x880c18,emissiveIntensity:0.35,roughness:0.18,metalness:0.12}),
      trim:new T.MeshStandardMaterial({color:0xf5c852,metalness:0.82,roughness:0.24}),
      glow:new T.MeshStandardMaterial({color:0x66e8d8,emissive:0x54d8c8,emissiveIntensity:2.0,roughness:0.15}),
      hair:new T.MeshPhysicalMaterial({color:0xe8eefc,roughness:0.42,sheen:0.8,sheenColor:new T.Color(0xffffff)}),
      cape:new T.MeshPhysicalMaterial({color:0xf2f5ff,emissive:0xc6d4f0,emissiveIntensity:0.08,roughness:0.55,sheen:0.85,sheenColor:new T.Color(0xf5c852),side:T.DoubleSide})
    }
  }
  if(style==='archmage_witch'){
    return {
      primary:new T.MeshPhysicalMaterial({color:0x111520,emissive:0x05070c,emissiveIntensity:0.08,roughness:0.72,metalness:0.12,sheen:0.25,sheenColor:new T.Color(0x3b4a68),sheenRoughness:0.45,side:T.DoubleSide}),
      accent:new T.MeshStandardMaterial({color:0x080b12,roughness:0.76,metalness:0.14}),
      trim:new T.MeshStandardMaterial({color:0x1c2334,metalness:0.45,roughness:0.42}),
      glow:new T.MeshStandardMaterial({color:0x3cf090,emissive:0x3cf090,emissiveIntensity:1.8,roughness:0.16}),
      hair:new T.MeshPhysicalMaterial({color:0xc9ab68,roughness:0.56,sheen:0.32,sheenColor:new T.Color(0xebd8a4)}),
      cape:new T.MeshPhysicalMaterial({color:0x090c14,emissive:0x04060b,emissiveIntensity:0.06,roughness:0.78,sheen:0.22,sheenColor:new T.Color(0x2a3650),side:T.DoubleSide})
    }
  }
  if(style==='archmage_dusk'){
    return {
      primary:new T.MeshPhysicalMaterial({color:0x161424,emissive:0x080612,emissiveIntensity:0.1,roughness:0.62,metalness:0.14,sheen:0.55,sheenColor:new T.Color(0x7c58c4),sheenRoughness:0.36,side:T.DoubleSide}),
      accent:new T.MeshPhysicalMaterial({color:0xe8ecf6,emissive:0xc6cde2,emissiveIntensity:0.06,roughness:0.48,metalness:0.06,side:T.DoubleSide}),
      trim:new T.MeshStandardMaterial({color:0x342854,metalness:0.65,roughness:0.34}),
      glow:new T.MeshStandardMaterial({color:0xc864ff,emissive:0xc864ff,emissiveIntensity:2.1,roughness:0.15}),
      hair:new T.MeshPhysicalMaterial({color:0x4a3578,emissive:0x1e1238,emissiveIntensity:0.18,roughness:0.44,sheen:0.72,sheenColor:new T.Color(0x9a78e8)}),
      cape:new T.MeshPhysicalMaterial({color:0x12101e,emissive:0x090714,emissiveIntensity:0.08,roughness:0.7,sheen:0.45,sheenColor:new T.Color(0x5c3e98),side:T.DoubleSide})
    }
  }
  // mage
  return {
    primary:new T.MeshPhysicalMaterial({color:body,emissive:shadow,emissiveIntensity:0.22,roughness:0.64,sheen:0.82,sheenColor:new T.Color(highlight),sheenRoughness:0.35}),
    accent:new T.MeshStandardMaterial({color:shadow,roughness:0.55,metalness:0.22}),
    trim:new T.MeshStandardMaterial({color:0xcba04a,metalness:0.75,roughness:0.28}),
    glow:new T.MeshStandardMaterial({color:highlight,emissive:highlight,emissiveIntensity:2.5,roughness:0.15}),
    cape:new T.MeshPhysicalMaterial({color:shadow,emissive:body,emissiveIntensity:0.22,roughness:0.62,sheen:0.85,sheenColor:new T.Color(highlight),side:T.DoubleSide})
  }
}

function populateHairChain(chain,mat,isBraid=false){
  const radii=[0.028,0.023,0.018,0.013]
  for(let i=0;i<chain.length;i++){
    const r=radii[i]??0.015
    const seg=new T.Mesh(new T.CapsuleGeometry(isBraid?r*0.92:r*0.82,0.11,5,8),mat)
    seg.position.set(0,-0.075,0)
    seg.castShadow=true
    chain[i].add(seg)
  }
}

function decorateActor(skel,style,hasCloak,weapon,colors,isGhost,hasHair){
  const {bones,cloak,hairL,hairR,hilt}=skel
  const mats=createStyleMaterials(style,colors,isGhost)
  const trimMat=mats.trim??mats.accent
  const isArchmage=style==='archmage_ivory'||style==='archmage_witch'||style==='archmage_dusk'

  // Base articulated torso & limbs shared across styles, then specialized armor/garments
  addLimbCapsule(bones.pelvis,0.11,0.18,0.03,mats.accent)
  addLimbCapsule(bones.spine,0.105,0.24,0.1,mats.primary)
  if(isArchmage){
    const torso=new T.Mesh(new T.CylinderGeometry(0.135,0.102,0.26,12),mats.primary)
    torso.scale.set(1.06,1,0.72)
    torso.position.set(0,0.1,0)
    torso.castShadow=true
    torso.receiveShadow=true
    bones.chest.add(torso)
  }else{
    addBox(bones.chest,0.29,0.24,0.175,[0,0.1,0],mats.primary)
  }
  addLimbCapsule(bones.neck,0.044,0.12,0.05,isArchmage?mats.primary:mats.accent)

  const headMesh=new T.Mesh(new T.SphereGeometry(0.108,16,12),isArchmage?(mats.hair??mats.primary):mats.primary)
  headMesh.scale.set(0.92,1.1,1.0)
  headMesh.position.set(0,0.11,0)
  headMesh.castShadow=true
  bones.head.add(headMesh)

  for(const side of ['L','R']){
    const sgn=side==='L'?1:-1
    addLimbCapsule(bones['upperArm'+side],0.046,0.28,-0.14,mats.primary)
    addLimbCapsule(bones['forearm'+side],0.04,0.26,-0.13,mats.primary)
    addBox(bones['hand'+side],0.062,0.082,0.062,[0,-0.035,0],mats.accent)
    addLimbCapsule(bones['thigh'+side],0.062,0.44,-0.22,isArchmage?mats.accent:mats.primary)
    addLimbCapsule(bones['shin'+side],0.048,0.44,-0.22,style==='archmage_ivory'?(mats.boot??mats.accent):(isArchmage?mats.accent:mats.primary))
    addBox(bones['foot'+side],0.09,0.072,0.205,[0,-0.036,0.055],style==='archmage_ivory'?(mats.boot??mats.accent):mats.accent)

    if(style==='mannequin'){
      const j=new T.Mesh(new T.SphereGeometry(0.055,10,8),mats.accent)
      bones['upperArm'+side].add(j)
      const e=new T.Mesh(new T.SphereGeometry(0.048,10,8),mats.accent)
      bones['forearm'+side].add(e)
      const k=new T.Mesh(new T.SphereGeometry(0.058,10,8),mats.accent)
      bones['shin'+side].add(k)
      addJointRing(bones['upperArm'+side],0.06,mats.glow)
      addJointRing(bones['thigh'+side],0.074,mats.accent)
    }else if(style==='knight'){
      const pGeo=makePauldronGeo()
      const pauldron=new T.Mesh(pGeo,mats.primary)
      pauldron.position.set(sgn*0.03,0.02,0)
      pauldron.rotation.z=sgn*-0.22
      if(side==='R')pauldron.scale.x=-1
      pauldron.castShadow=true
      bones['shoulder'+side].add(pauldron)
      addBox(bones['forearm'+side],0.11,0.22,0.11,[0,-0.13,0],mats.primary)
      addBox(bones['shin'+side],0.125,0.34,0.135,[0,-0.21,0.01],mats.primary)
      const tasset=new T.Mesh(new T.BoxGeometry(0.14,0.18,0.04),mats.primary)
      tasset.position.set(sgn*0.06,-0.07,0.09)
      tasset.rotation.x=-0.18
      bones['thigh'+side].add(tasset)
    }else if(style==='mage'||isArchmage){
      const cuff=new T.Mesh(new T.ConeGeometry(0.112,0.25,14,1,true),mats.primary)
      cuff.position.set(0,-0.14,0)
      cuff.castShadow=true
      bones['forearm'+side].add(cuff)
      const trim=new T.Mesh(new T.TorusGeometry(0.11,0.01,6,16),trimMat)
      trim.position.set(0,-0.26,0)
      trim.rotation.x=Math.PI*0.5
      bones['forearm'+side].add(trim)
      if(style==='mage'){
        const robePanel=new T.Mesh(new T.CylinderGeometry(0.12,0.19,0.46,10,1,true),mats.primary)
        robePanel.position.set(0,-0.23,0)
        bones['thigh'+side].add(robePanel)
      }
    }else if(style==='silhouette'){
      const rim=new T.Mesh(new T.TorusGeometry(0.056,0.008,6,12),mats.glow)
      rim.rotation.x=Math.PI*0.5
      rim.position.set(0,-0.02,0)
      bones['shoulder'+side].add(rim)
    }
  }

  // Style-specific head & torso details
  if(style==='silhouette'){
    const visor=new T.Mesh(new T.BoxGeometry(0.16,0.024,0.05),mats.glow)
    visor.position.set(0,0.115,0.095)
    bones.head.add(visor)
    for(let i=0;i<5;i++){
      const spike=new T.Mesh(new T.ConeGeometry(0.045,0.17,5),mats.primary)
      spike.position.set((i-2)*0.045,0.19,-0.04-Math.abs(i-2)*0.015)
      spike.rotation.x=-0.55-Math.abs(i-2)*0.12
      spike.rotation.z=(i-2)*-0.18
      bones.head.add(spike)
    }
    const chestCore=new T.Mesh(new T.BoxGeometry(0.04,0.14,0.19),mats.glow)
    chestCore.position.set(0,0.11,0.01)
    bones.chest.add(chestCore)
    if(hasHair){
      populateHairChain(hairL,mats.primary,false)
      populateHairChain(hairR,mats.primary,false)
    }
  }else if(style==='mannequin'){
    for(let i=0;i<3;i++){
      const rib=new T.Mesh(new T.TorusGeometry(0.14-i*0.012,0.012,6,16),mats.accent)
      rib.rotation.x=Math.PI*0.5
      rib.position.set(0,0.03+i*0.065,0)
      bones.chest.add(rib)
    }
    const eyeLine=new T.Mesh(new T.BoxGeometry(0.13,0.015,0.04),mats.glow)
    eyeLine.position.set(0,0.11,0.095)
    bones.head.add(eyeLine)
  }else if(style==='knight'){
    const plate=new T.Mesh(new T.CylinderGeometry(0.18,0.14,0.28,10),mats.primary)
    plate.scale.set(1,1,0.72)
    plate.position.set(0,0.11,0.015)
    plate.castShadow=true
    bones.chest.add(plate)
    const gorget=new T.Mesh(new T.TorusGeometry(0.11,0.024,8,16),trimMat)
    gorget.rotation.x=Math.PI*0.5
    gorget.position.set(0,0.22,0)
    bones.chest.add(gorget)
    const helm=new T.Mesh(new T.CylinderGeometry(0.125,0.13,0.24,10),mats.primary)
    helm.position.set(0,0.12,0)
    bones.head.add(helm)
    const crest=new T.Mesh(new T.BoxGeometry(0.03,0.11,0.24),trimMat)
    crest.position.set(0,0.24,-0.02)
    bones.head.add(crest)
    const visorSlit=new T.Mesh(new T.BoxGeometry(0.15,0.024,0.06),mats.glow)
    visorSlit.position.set(0,0.125,0.1)
    bones.head.add(visorSlit)
  }else if(style==='mage'){
    const hood=new T.Mesh(new T.ConeGeometry(0.165,0.3,12),mats.primary)
    hood.position.set(0,0.16,-0.03)
    hood.rotation.x=-0.25
    bones.head.add(hood)
    for(const sgn of [-1,1]){
      const eye=new T.Mesh(new T.SphereGeometry(0.016,8,6),mats.glow)
      eye.position.set(sgn*0.038,0.11,0.1)
      bones.head.add(eye)
      const stole=new T.Mesh(new T.BoxGeometry(0.065,0.44,0.025),mats.glow)
      stole.position.set(sgn*0.095,0.02,0.105)
      stole.rotation.z=sgn*0.06
      bones.chest.add(stole)
    }
    const skirt=new T.Mesh(new T.CylinderGeometry(0.15,0.28,0.42,14,1,true),mats.primary)
    skirt.position.set(0,-0.16,0)
    bones.pelvis.add(skirt)
  }else if(style==='archmage_ivory'){
    // Frieren silhouette: ivory mantle w/ gold trim & shoulder crimson gems, red teardrop earrings, black stripe tunic, twin ponytails
    const collar=new T.Mesh(new T.TorusGeometry(0.115,0.022,8,18),trimMat)
    collar.rotation.x=Math.PI*0.5
    collar.position.set(0,0.22,0)
    bones.chest.add(collar)
    const belt=new T.Mesh(new T.CylinderGeometry(0.112,0.116,0.042,14),mats.accent)
    belt.scale.set(1.06,1,0.75)
    belt.position.set(0,0.02,0)
    bones.chest.add(belt)
    const stripe=new T.Mesh(new T.CylinderGeometry(0.125,0.122,0.028,14),mats.accent)
    stripe.scale.set(1.06,1,0.75)
    stripe.position.set(0,0.11,0)
    bones.chest.add(stripe)
    for(const sgn of [-1,1]){
      const sGem=new T.Mesh(new T.OctahedronGeometry(0.024,0),mats.gem??trimMat)
      sGem.position.set(sgn*0.145,0.2,0.06)
      bones.chest.add(sGem)
      const earring=new T.Mesh(new T.ConeGeometry(0.013,0.042,6),mats.gem??trimMat)
      earring.position.set(sgn*0.104,0.065,0.015)
      earring.rotation.x=Math.PI
      bones.head.add(earring)
    }
    const eyeSlit=new T.Mesh(new T.BoxGeometry(0.13,0.018,0.04),mats.glow)
    eyeSlit.position.set(0,0.115,0.096)
    bones.head.add(eyeSlit)
    const skirt=new T.Mesh(new T.CylinderGeometry(0.135,0.34,0.52,18,1,true),mats.primary)
    skirt.position.set(0,-0.19,0)
    skirt.castShadow=true
    bones.pelvis.add(skirt)
    const hemRing=new T.Mesh(new T.TorusGeometry(0.335,0.01,6,24),trimMat)
    hemRing.rotation.x=Math.PI*0.5
    hemRing.position.set(0,-0.445,0)
    bones.pelvis.add(hemRing)
    populateHairChain(hairL,mats.hair,false)
    populateHairChain(hairR,mats.hair,false)
  }else if(style==='archmage_witch'){
    // Wide-brimmed pointed witch hat + luminous emerald eye glint + flared dark skirt + golden twin braids
    const hatGroup=new T.Group()
    hatGroup.position.set(0,0.2,0)
    hatGroup.rotation.x=-0.16
    const brim=new T.Mesh(new T.ConeGeometry(0.38,0.05,18,1,true),mats.accent)
    brim.castShadow=true
    hatGroup.add(brim)
    const spire=new T.Mesh(new T.ConeGeometry(0.14,0.42,14),mats.accent)
    spire.position.set(0,0.2,-0.04)
    spire.rotation.x=-0.22
    spire.castShadow=true
    hatGroup.add(spire)
    const band=new T.Mesh(new T.TorusGeometry(0.138,0.012,6,18),trimMat)
    band.rotation.x=Math.PI*0.5
    band.position.set(0,0.025,-0.01)
    hatGroup.add(band)
    bones.head.add(hatGroup)
    for(const sgn of [-1,1]){
      const eye=new T.Mesh(new T.SphereGeometry(0.016,8,6),mats.glow)
      eye.position.set(sgn*0.036,0.11,0.102)
      bones.head.add(eye)
    }
    const skirt=new T.Mesh(new T.CylinderGeometry(0.14,0.36,0.54,18,1,true),mats.primary)
    skirt.position.set(0,-0.2,0)
    skirt.castShadow=true
    bones.pelvis.add(skirt)
    populateHairChain(hairL,mats.hair,true)
    populateHairChain(hairR,mats.hair,true)
  }else if(style==='archmage_dusk'){
    // Fern silhouette: wide open dark wizard coat over cream-white inner gown + neck jabot, glowing violet eyes, white butterfly hairclip
    const collar=new T.Mesh(new T.TorusGeometry(0.118,0.024,8,18),mats.accent)
    collar.rotation.x=Math.PI*0.5
    collar.position.set(0,0.22,0)
    bones.chest.add(collar)
    const jabot=new T.Mesh(new T.ConeGeometry(0.065,0.14,10),mats.accent)
    jabot.position.set(0,0.15,0.088)
    jabot.rotation.x=Math.PI
    bones.chest.add(jabot)
    for(const sgn of [-1,1]){
      const eye=new T.Mesh(new T.SphereGeometry(0.017,8,6),mats.glow)
      eye.position.set(sgn*0.036,0.112,0.102)
      bones.head.add(eye)
      const lapel=new T.Mesh(new T.BoxGeometry(0.048,0.32,0.028),mats.primary)
      lapel.position.set(sgn*0.09,0.04,0.095)
      lapel.rotation.z=sgn*0.08
      bones.chest.add(lapel)
      const clipWing=new T.Mesh(new T.BoxGeometry(0.042,0.032,0.012),mats.accent)
      clipWing.position.set(sgn*0.026,0.145,-0.106)
      clipWing.rotation.z=sgn*0.32
      bones.head.add(clipWing)
    }
    const innerGown=new T.Mesh(new T.CylinderGeometry(0.12,0.29,0.48,16,1,true),mats.accent)
    innerGown.position.set(0,-0.17,0)
    bones.pelvis.add(innerGown)
    const coatSkirt=new T.Mesh(new T.CylinderGeometry(0.145,0.37,0.54,18,1,true,0.42,Math.PI*1.76),mats.primary)
    coatSkirt.position.set(0,-0.2,0)
    coatSkirt.castShadow=true
    bones.pelvis.add(coatSkirt)
    populateHairChain(hairL,mats.hair,false)
    populateHairChain(hairR,mats.hair,false)
  }

  // Flowing 6-segment cloak
  if(hasCloak){
    const widths=[[0.32,0.36],[0.36,0.41],[0.41,0.47],[0.47,0.53],[0.53,0.6],[0.6,0.68]]
    for(let i=0;i<6;i++){
      const [tw,bw]=widths[i]
      const panel=new T.Mesh(makeCloakGeo(tw,bw,0.21),mats.cape)
      panel.castShadow=true
      cloak[i].add(panel)
      if(i===5&&mats.glow){
        const hem=new T.Mesh(new T.BoxGeometry(bw,0.02,0.018),trimMat)
        hem.position.set(0,-0.205,0)
        cloak[i].add(hem)
      }
    }
  }

  // Attach visual weapon mesh to hilt
  const wBuilt=buildWeaponMesh(weapon,colors??(style==='archmage_dusk'?DEFAULT_COLORS.archmage_dusk:null))
  hilt.add(wBuilt.group)
}

function applyPose(skel,pose){
  skel.root.position.set(pose.rootPosition[0],pose.rootPosition[1],pose.rootPosition[2])
  skel.root.rotation.set(pose.rootRotation[0],pose.rootRotation[1],pose.rootRotation[2])
  skel.root.scale.setScalar(pose.scale??1)
  for(const name of BONE_NAMES){
    const b=skel.bones[name],r=pose.bones[name]
    if(b&&r)b.rotation.set(r[0],r[1],r[2])
  }
  for(let i=0;i<skel.cloak.length;i++){
    const c=pose.cloak[i]
    if(c)skel.cloak[i].rotation.set(c[0],c[1],c[2])
  }
  for(let i=0;i<skel.hairL.length;i++){
    const hl=pose.hairL?.[i],hr=pose.hairR?.[i]
    if(hl)skel.hairL[i].rotation.set(hl[0],hl[1],hl[2])
    if(hr)skel.hairR[i].rotation.set(hr[0],hr[1],hr[2])
  }
  skel.root.updateMatrixWorld(true)
}

function readSocketWorld(skel,socketName,outVec){
  const node=skel.sockets[socketName]??skel.sockets.origin
  node.getWorldPosition(outVec)
  return [outVec.x,outVec.y,outVec.z]
}

const sampleSkelCache=new Map()
function getKinematicRig(weapon){
  const key=weapon||'sword'
  let skel=sampleSkelCache.get(key)
  if(!skel){
    skel=buildSkeleton(key)
    sampleSkelCache.set(key,skel)
  }
  return skel
}

function parseRigSpec(spec){
  const rig=spec?.rig??spec??{}
  const rawStyle=rig.style??rig.type??spec?.style??spec?.type??'silhouette'
  const isHidden=rawStyle==='hidden'
  const isGhost=rawStyle==='ghost'
  const style=isHidden||isGhost?'silhouette':(DEFAULT_COLORS[rawStyle]?rawStyle:'silhouette')
  const weapon=rig.weapon??spec?.weapon??'sword'
  const hasCloak=rig.cloak!==undefined?Boolean(rig.cloak):(style==='knight'||style==='mage'||style==='archmage_ivory'||style==='archmage_witch'||style==='archmage_dusk')
  const hasHair=Boolean(rig.hair??spec?.hair)
  const colors=rig.colors??spec?.colors??null
  const motions=rig.motions??spec?.motions??[]
  const rootPos=spec?.position??rig.position??[0,0,0]
  const rootRot=spec?.rotation??rig.rotation??[0,0,0]
  const scale=spec?.scale??rig.scale??1
  return {style,weapon,hasCloak,hasHair,colors,motions,rootPos,rootRot,scale,isHidden,isGhost}
}

export function sampleSocket(spec,socketName,tSec=0,duration=4){
  const cfg=parseRigSpec(spec)
  const dur=Math.max(1e-5,duration)
  const tNorm=Math.max(0,Math.min(1,tSec/dur))
  const pose=solvePose(cfg.motions,tNorm,cfg.rootPos,cfg.rootRot,cfg.scale,cfg.weapon)
  const kin=getKinematicRig(cfg.weapon)
  applyPose(kin,pose)
  return readSocketWorld(kin,socketName,new T.Vector3())
}

export function createActor(spec,opts={}){
  const cfg=parseRigSpec(spec)
  const colors=cfg.colors??opts.palette??null
  const visual=buildSkeleton(cfg.weapon)
  visual.root.name=spec?.as??'actor'
  decorateActor(visual,cfg.style,cfg.hasCloak,cfg.weapon,colors,cfg.isGhost,cfg.hasHair)
  if(cfg.isHidden)visual.root.visible=false

  // Dedicated lightweight kinematic clone for pure non-mutating sampleSocket(socket, t)
  const kinematic=buildSkeleton(cfg.weapon)
  const scratch=new T.Vector3()
  let defaultDuration=Math.max(1e-5,opts.duration??4)
  let curT=0

  function update(tSec=0,duration=defaultDuration){
    curT=Math.max(0,tSec)
    const dur=Math.max(1e-5,duration||defaultDuration)
    const tNorm=Math.max(0,Math.min(1,curT/dur))
    const pose=solvePose(cfg.motions,tNorm,cfg.rootPos,cfg.rootRot,cfg.scale,cfg.weapon)
    applyPose(visual,pose)
    return pose
  }

  function getSocket(socketName){
    visual.root.updateMatrixWorld(true)
    return readSocketWorld(visual,socketName,scratch)
  }

  function sampleActorSocket(socketName,tSec=curT,duration=defaultDuration){
    const dur=Math.max(1e-5,duration||defaultDuration)
    const tNorm=Math.max(0,Math.min(1,Math.max(0,tSec)/dur))
    const pose=solvePose(cfg.motions,tNorm,cfg.rootPos,cfg.rootRot,cfg.scale,cfg.weapon)
    applyPose(kinematic,pose)
    return readSocketWorld(kinematic,socketName,scratch)
  }

  update(0,defaultDuration)

  return {
    group:visual.root,
    style:cfg.style,
    weapon:cfg.weapon,
    cloak:cfg.hasCloak,
    sockets:visual.sockets,
    update,
    getSocket,
    sampleSocket:sampleActorSocket,
    dispose(){
      const resources=new Set()
      visual.root.traverse(obj=>{
        if(obj.geometry)resources.add(obj.geometry)
        if(!obj.material)return
        for(const m of [].concat(obj.material)){
          resources.add(m)
          for(const field of Object.values(m))if(field?.isTexture)resources.add(field)
        }
      })
      resources.forEach(r=>r.dispose())
      visual.root.removeFromParent()
    }
  }
}
