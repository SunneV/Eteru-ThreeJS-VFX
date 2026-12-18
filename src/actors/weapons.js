// Procedural weapon builders and socket markers for every supported tool.
// Zero ShaderMaterial usage: uses MeshStandardMaterial / MeshPhysicalMaterial / MeshBasicMaterial.
import * as T from 'three'

export const ACTOR_WEAPONS=Object.freeze([
  'sword','katana','greatsword','axe','spear','staff','crescent_staff','crystal_staff','dagger','shield','none','bow','scythe','hammer','wand'
])

const SOCKET_LAYOUTS={
  hammer:{base:[0,0,.2],mid:[0,0,.75],tip:[0,0,1.18],orb:[0,0,1]},
  wand:{base:[0,0,.05],mid:[0,0,.3],tip:[0,0,.62],orb:[0,0,.57]},
  bow:{base:[0,0,-.16],mid:[0,0,0],tip:[0,0,.74],orb:[0,0,0]},
  scythe:{base:[0,0,.99],mid:[.41,0,1.04],tip:[.81,0,.76],orb:[.81,0,.76]},
  sword:{hilt:[0,0,0],base:[0,0.06,0.16],mid:[0,0.06,0.62],tip:[0,0.06,1.12],orb:[0,0.06,1.12]},
  katana:{hilt:[0,0,0],base:[0,0.05,0.18],mid:[0,0.065,0.68],tip:[0,0.095,1.2],orb:[0,0.095,1.2]},
  greatsword:{hilt:[0,0,0],base:[0,0.07,0.22],mid:[0,0.07,0.88],tip:[0,0.07,1.56],orb:[0,0.07,1.56]},
  axe:{hilt:[0,0,0],base:[0,0.04,0.38],mid:[0,0.05,0.72],tip:[0,0.18,0.92],orb:[0,0.18,0.92]},
  spear:{hilt:[0,0,0],base:[0,0.02,0.12],mid:[0,0.02,0.78],tip:[0,0.02,1.58],orb:[0,0.02,1.58]},
  staff:{hilt:[0,0,0],base:[0,0.02,0.24],mid:[0,0.02,0.88],tip:[0,0.02,1.56],orb:[0,0.02,1.42]},
  crescent_staff:{hilt:[0,0,0],base:[0,0.02,0.22],mid:[0,0.02,0.92],tip:[0,0.02,1.66],orb:[0,0.02,1.48]},
  crystal_staff:{hilt:[0,0,0],base:[0,0.02,0.22],mid:[0,0.02,0.95],tip:[0,0.02,1.68],orb:[0,0.02,1.52]},
  dagger:{hilt:[0,0,0],base:[0,0.04,0.11],mid:[0,0.04,0.28],tip:[0,0.04,0.48],orb:[0,0.04,0.48]},
  shield:{hilt:[0,0,0],base:[0,0,0.12],mid:[0,0.22,0.14],tip:[0,0.42,0.12],orb:[0,0,0.12]},
  none:{hilt:[0,0,0],base:[0,0.03,0.08],mid:[0,0.03,0.18],tip:[0,0.03,0.28],orb:[0,0.03,0.18]}
}

export function getWeaponSocketOffsets(weapon='sword'){
  return SOCKET_LAYOUTS[weapon]??SOCKET_LAYOUTS.sword
}

export function attachWeaponSockets(hiltNode,weapon='sword'){
  const lay=getWeaponSocketOffsets(weapon)
  const makeNode=(name,pt)=>{
    const n=new T.Object3D()
    n.name=name
    n.position.set(pt[0],pt[1],pt[2])
    hiltNode.add(n)
    return n
  }
  const base=makeNode('weapon_base',lay.base)
  const mid=makeNode('weapon_mid',lay.mid)
  const tip=makeNode('weapon_tip',lay.tip)
  const orb=makeNode('staff_orb',lay.orb)
  return {weapon_hilt:hiltNode,weapon_base:base,weapon_mid:mid,weapon_tip:tip,staff_orb:orb}
}

function makeBladeGeo(length,width,thickness,curve=0){
  const shape=new T.Shape()
  const hw=width*0.5
  shape.moveTo(0,0)
  shape.lineTo(hw,length*0.84)
  shape.lineTo(0,length)
  shape.lineTo(-hw,length*0.84)
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{
    depth:thickness,
    bevelEnabled:true,
    bevelThickness:thickness*0.35,
    bevelSize:hw*0.22,
    bevelSegments:2,
    curveSegments:6
  })
  geo.translate(0,0,-thickness*0.5)
  // Orient along +Z (blade flat in XZ or XY vertical edge)
  geo.rotateX(Math.PI*0.5)
  if(curve!==0){
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const z=pos.getZ(i)
      const f=Math.max(0,z/Math.max(1e-4,length))
      pos.setY(i,pos.getY(i)+curve*f*f)
    }
    geo.computeVertexNormals()
  }
  return geo
}

function makeCurvedFullerGeo(length,bladeLen,curve){
  const geo=new T.BoxGeometry(0.008,0.011,length,1,1,12)
  geo.translate(0,0,length*0.5)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const z=pos.getZ(i)
    const f=Math.max(0,z/Math.max(1e-4,bladeLen))
    pos.setY(i,pos.getY(i)+curve*f*f)
  }
  geo.computeVertexNormals()
  return geo
}

function createMaterials(colors){
  const [shadow,body,highlight]=colors??['#1b2234','#8fa8c8','#ffd888']
  const metal=new T.MeshStandardMaterial({color:0xc8d2e2,metalness:0.86,roughness:0.24})
  const darkMetal=new T.MeshStandardMaterial({color:0x2a3140,metalness:0.75,roughness:0.38})
  const trim=new T.MeshStandardMaterial({color:0xd8a64e,metalness:0.82,roughness:0.28})
  const grip=new T.MeshStandardMaterial({color:shadow,metalness:0.15,roughness:0.78})
  const glow=new T.MeshStandardMaterial({
    color:highlight,
    emissive:body,
    emissiveIntensity:2.2,
    roughness:0.15,
    metalness:0.1
  })
  return {metal,darkMetal,trim,grip,glow}
}

function addCylinder(parent,rTop,rBot,len,seg,mat,pos,rot){
  const m=new T.Mesh(new T.CylinderGeometry(rTop,rBot,len,seg),mat)
  m.castShadow=true
  if(pos)m.position.set(pos[0],pos[1],pos[2])
  if(rot)m.rotation.set(rot[0],rot[1],rot[2])
  parent.add(m)
  return m
}

// A continuous turned housing bridges the ferrule, floating gemstone and
// finial. The two curved arms cradle the outer ring without hiding its face.
function addStaffSetting(group,metal,weapon,collar,finial){
  const [,y,z]=SOCKET_LAYOUTS[weapon].orb
  const profile=[[.017,collar],[.027,collar+.023],[.019,collar+.032],[.034,collar+.05],
    [.031,collar+.059],[.014,z-.048],[.011,z+.047],[.017,finial]]
  const stem=new T.Mesh(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),16),metal)
  stem.rotation.x=Math.PI*.5
  stem.position.y=y
  stem.name='staff_setting'
  group.add(stem)
  for(const sign of [-1,1]){
    const path=new T.CatmullRomCurve3([
      new T.Vector3(0,y,collar+.025),
      new T.Vector3(.025*sign,y+.05*sign,collar+.078),
      new T.Vector3(.036*sign,y+.097*sign,z-.055),
      new T.Vector3(.048*sign,y+.098*sign,z)
    ])
    const arm=new T.Mesh(new T.TubeGeometry(path,12,.008,6,false),metal)
    group.add(arm)
  }
}

const BUILDERS={
  sword(g,mats){
    addCylinder(g,0.017,0.02,0.24,10,mats.grip,[0,0.04,-0.02],[Math.PI*0.5,0,0])
    const pommel=new T.Mesh(new T.OctahedronGeometry(0.032,0),mats.trim)
    pommel.position.set(0,0.04,-0.15)
    g.add(pommel)
    const guard=new T.Mesh(new T.BoxGeometry(0.24,0.032,0.036),mats.trim)
    guard.position.set(0,0.055,0.12)
    guard.castShadow=true
    g.add(guard)
    const blade=new T.Mesh(makeBladeGeo(0.98,0.068,0.014,0),mats.metal)
    blade.position.set(0,0.06,0.14)
    blade.castShadow=true
    g.add(blade)
    const fuller=new T.Mesh(new T.BoxGeometry(0.012,0.018,0.72),mats.glow)
    fuller.position.set(0,0.06,0.54)
    g.add(fuller)
  },
  katana(g,mats){
    addCylinder(g,0.015,0.017,0.28,10,mats.grip,[0,0.04,-0.02],[Math.PI*0.5,0,0])
    addCylinder(g,0.048,0.048,0.014,16,mats.trim,[0,0.05,0.15],[Math.PI*0.5,0,0])
    const blade=new T.Mesh(makeBladeGeo(1.04,0.042,0.01,0.045),mats.metal)
    blade.position.set(0,0.05,0.16)
    blade.castShadow=true
    g.add(blade)
    const fuller=new T.Mesh(makeCurvedFullerGeo(0.84,1.04,0.045),mats.glow)
    fuller.position.set(0,0.052,0.22)
    g.add(fuller)
  },
  greatsword(g,mats){
    addCylinder(g,0.022,0.024,0.38,10,mats.grip,[0,0.05,-0.04],[Math.PI*0.5,0,0])
    const pommel=new T.Mesh(new T.SphereGeometry(0.04,10,10),mats.darkMetal)
    pommel.position.set(0,0.05,-0.25)
    g.add(pommel)
    const guard=new T.Mesh(new T.BoxGeometry(0.36,0.046,0.052),mats.darkMetal)
    guard.position.set(0,0.068,0.17)
    guard.castShadow=true
    g.add(guard)
    const blade=new T.Mesh(makeBladeGeo(1.36,0.125,0.022,0),mats.metal)
    blade.position.set(0,0.07,0.2)
    blade.castShadow=true
    g.add(blade)
    const core=new T.Mesh(new T.BoxGeometry(0.024,0.026,1.02),mats.glow)
    core.position.set(0,0.07,0.78)
    g.add(core)
  },
  axe(g,mats){
    addCylinder(g,0.019,0.022,1.08,10,mats.grip,[0,0.04,0.38],[Math.PI*0.5,0,0])
    const collar=new T.Mesh(new T.BoxGeometry(0.07,0.08,0.14),mats.darkMetal)
    collar.position.set(0,0.05,0.8)
    g.add(collar)
    const headShape=new T.Shape()
    headShape.moveTo(0,-0.04)
    headShape.lineTo(0.24,-0.12)
    headShape.quadraticCurveTo(0.3,0.03,0.22,0.2)
    headShape.lineTo(0,0.1)
    headShape.closePath()
    const headGeo=new T.ExtrudeGeometry(headShape,{depth:0.028,bevelEnabled:true,bevelThickness:0.008,bevelSize:0.008,bevelSegments:2})
    headGeo.translate(0,0,-0.014)
    headGeo.rotateY(Math.PI*0.5)
    const head=new T.Mesh(headGeo,mats.metal)
    head.position.set(0,0.06,0.82)
    head.castShadow=true
    g.add(head)
  },
  spear(g,mats){
    addCylinder(g,0.016,0.018,1.52,10,mats.grip,[0,0.02,0.48],[Math.PI*0.5,0,0])
    addCylinder(g,0.026,0.026,0.07,12,mats.trim,[0,0.02,1.24],[Math.PI*0.5,0,0])
    const tip=new T.Mesh(makeBladeGeo(0.34,0.075,0.016,0),mats.metal)
    tip.position.set(0,0.02,1.26)
    tip.castShadow=true
    g.add(tip)
  },
  staff(g,mats){
    addCylinder(g,0.022,0.018,1.48,12,mats.darkMetal,[0,0.02,0.52],[Math.PI*0.5,0,0])
    const ring=new T.Mesh(new T.TorusGeometry(0.068,0.014,8,20),mats.trim)
    ring.position.set(0,0.02,1.32)
    g.add(ring)
    // Crown prongs holding crystal orb
    for(let i=0;i<3;i++){
      const ang=i*Math.PI*2/3
      const prong=new T.Mesh(new T.ConeGeometry(0.016,0.18,6),mats.trim)
      prong.position.set(Math.cos(ang)*0.055,0.02+Math.sin(ang)*0.055,1.42)
      prong.rotation.x=Math.PI*0.5
      g.add(prong)
    }
    const orbMesh=new T.Mesh(new T.OctahedronGeometry(0.078,1),mats.glow)
    orbMesh.position.set(0,0.02,1.42)
    orbMesh.name='staff_orb_mesh'
    g.add(orbMesh)
  },
  crescent_staff(g){
    const shaftMat=new T.MeshPhysicalMaterial({color:0x6c1424,roughness:0.24,metalness:0.28,clearcoat:0.75,clearcoatRoughness:0.2})
    const goldMat=new T.MeshStandardMaterial({color:0xf0be4a,metalness:0.86,roughness:0.22})
    const rubyMat=new T.MeshStandardMaterial({color:0xff4d6d,emissive:0xff1a3c,emissiveIntensity:2.6,roughness:0.12,metalness:0.1})
    addCylinder(g,0.018,0.014,1.52,12,shaftMat,[0,0.02,0.54],[Math.PI*0.5,0,0])
    // Gold collar ferrules
    for(const [zPos,rad] of [[-0.22,0.02],[0.22,0.022],[0.92,0.023],[1.32,0.027]]){
      addCylinder(g,rad,rad,0.045,12,goldMat,[0,0.02,zPos],[Math.PI*0.5,0,0])
    }
    addStaffSetting(g,goldMat,'crescent_staff',1.32,1.596)
    // Iconic open crescent golden moon-ring curving around ruby-crimson orb
    const crescent=new T.Mesh(new T.TorusGeometry(0.11,0.015,8,20,Math.PI*1.35),goldMat)
    crescent.position.set(0,0.02,1.48)
    crescent.rotation.z=-Math.PI*0.18
    crescent.castShadow=true
    g.add(crescent)
    const orbMesh=new T.Mesh(new T.SphereGeometry(0.068,12,10),rubyMat)
    orbMesh.position.set(0,0.02,1.48)
    orbMesh.name='staff_orb_mesh'
    g.add(orbMesh)
    // Gold tip finial
    const finial=new T.Mesh(new T.ConeGeometry(0.018,0.085,8),goldMat)
    finial.position.set(0,0.02,1.63)
    finial.rotation.x=Math.PI*0.5
    g.add(finial)
    // Flowing crimson cloth wind ribbon below crescent ferrule
    const ribbonMat=new T.MeshStandardMaterial({color:0xd81c2e,emissive:0x4a0810,emissiveIntensity:0.25,roughness:0.55,side:T.DoubleSide})
    const ribCurve=new T.CatmullRomCurve3([
      new T.Vector3(0,0.01,1.3),
      new T.Vector3(-0.04,-0.12,1.18),
      new T.Vector3(0.05,-0.26,1.02),
      new T.Vector3(-0.02,-0.38,0.88)
    ])
    const ribbon=new T.Mesh(new T.TubeGeometry(ribCurve,10,0.012,5,false),ribbonMat)
    g.add(ribbon)
  },
  crystal_staff(g,mats){
    const isViolet=mats?.glow?.color?.getHexString?.()==='c070ff'
    const ironMat=new T.MeshStandardMaterial({color:isViolet?0x3a261c:0x323b4d,metalness:isViolet?0.2:0.84,roughness:isViolet?0.68:0.28})
    const silverMat=new T.MeshStandardMaterial({color:isViolet?0x7b4fc8:0xc9d6ea,metalness:isViolet?0.3:0.9,roughness:isViolet?0.5:0.2})
    const crystalMat=new T.MeshPhysicalMaterial({color:isViolet?0xb89cff:0x78f0ff,emissive:isViolet?0x7250ff:0x1cb5ff,emissiveIntensity:2.3,roughness:0.1,metalness:0.15,clearcoat:0.9})
    addCylinder(g,0.019,0.013,1.56,12,ironMat,[0,0.02,0.56],[Math.PI*0.5,0,0])
    for(const zPos of [-0.22,0.22,0.95,1.34]){
      addCylinder(g,0.024,0.024,0.042,12,silverMat,[0,0.02,zPos],[Math.PI*0.5,0,0])
    }
    if(isViolet){
      // Purple grip wrap + leather hanging strap matching Fern's wooden staff
      addCylinder(g,0.023,0.023,0.24,10,silverMat,[0,0.02,0.06],[Math.PI*0.5,0,0])
      const strap=new T.Mesh(new T.BoxGeometry(0.014,0.18,0.022),ironMat)
      strap.position.set(0,-0.07,1.32)
      strap.rotation.x=-0.35
      g.add(strap)
    }
    addStaffSetting(g,silverMat,'crystal_staff',1.34,1.625)
    // Ornate double silver scroll-ring head cradling the crystal
    const ringA=new T.Mesh(new T.TorusGeometry(0.105,0.012,8,20),silverMat)
    ringA.position.set(0,0.02,1.52)
    ringA.rotation.set(0.35,0.45,0)
    g.add(ringA)
    const ringB=new T.Mesh(new T.TorusGeometry(0.118,0.011,8,20,Math.PI*1.55),silverMat)
    ringB.position.set(0,0.02,1.52)
    ringB.rotation.set(-0.35,-0.5,0.4)
    g.add(ringB)
    const orbMesh=new T.Mesh(new T.OctahedronGeometry(0.082,0),crystalMat)
    orbMesh.position.set(0,0.02,1.52)
    orbMesh.scale.set(0.88,0.88,1.28)
    orbMesh.name='staff_orb_mesh'
    g.add(orbMesh)
    const spire=new T.Mesh(new T.ConeGeometry(0.016,0.09,6),silverMat)
    spire.position.set(0,0.02,1.66)
    spire.rotation.x=Math.PI*0.5
    g.add(spire)
  },
  dagger(g,mats){
    addCylinder(g,0.013,0.015,0.16,8,mats.grip,[0,0.035,0],[Math.PI*0.5,0,0])
    const guard=new T.Mesh(new T.BoxGeometry(0.14,0.022,0.024),mats.trim)
    guard.position.set(0,0.04,0.09)
    g.add(guard)
    const blade=new T.Mesh(makeBladeGeo(0.38,0.042,0.01,0),mats.metal)
    blade.position.set(0,0.04,0.1)
    blade.castShadow=true
    g.add(blade)
  },
  shield(g,mats){
    const s=new T.Shape()
    s.moveTo(0,-0.38)
    s.quadraticCurveTo(0.28,-0.2,0.28,0.18)
    s.lineTo(0.22,0.34)
    s.lineTo(-0.22,0.34)
    s.lineTo(-0.28,0.18)
    s.quadraticCurveTo(-0.28,-0.2,0,-0.38)
    const plate=new T.Mesh(new T.ExtrudeGeometry(s,{depth:0.036,bevelEnabled:true,bevelThickness:0.01,bevelSize:0.01,bevelSegments:2}),mats.darkMetal)
    plate.position.set(0,0.04,0.08)
    plate.castShadow=true
    g.add(plate)
    const boss=new T.Mesh(new T.SphereGeometry(0.085,12,8),mats.trim)
    boss.scale.set(1,1,0.5)
    boss.position.set(0,0.04,0.12)
    g.add(boss)
  },
  hammer(g,mats){
    addCylinder(g,.04,.031,1.24,10,mats.grip,[0,0,.4],[Math.PI*.5,0,0])
    const head=new T.Mesh(new T.BoxGeometry(.61,.26,.34),mats.darkMetal)
    head.position.z=1.01
    g.add(head)
    for(const x of [-.26,0,.26]){
      const band=new T.Mesh(new T.BoxGeometry(.047,.285,.35),mats.trim)
      band.position.set(x,0,1.01)
      g.add(band)
    }
  },
  wand(g,mats){
    addCylinder(g,.014,.026,.68,10,mats.grip,[0,0,.2],[Math.PI*.5,0,0])
    const gem=new T.Mesh(new T.OctahedronGeometry(.052),mats.glow)
    gem.position.z=.57
    g.add(gem)
    addCylinder(g,.032,.019,.082,10,mats.trim,[0,0,.49],[Math.PI*.5,0,0])
  },
  scythe(g,mats){
    addCylinder(g,.025,.02,1.63,10,mats.grip,[0,0,.32],[Math.PI*.5,0,0])
    for(const z of [-.45,.15,.91,1.07])addCylinder(g,.033,.033,.055,10,mats.trim,[0,0,z],[Math.PI*.5,0,0])
    const edge=new T.Shape()
    edge.moveTo(-.09,.94)
    edge.quadraticCurveTo(.47,1.04,.81,.76)
    edge.quadraticCurveTo(.52,1.22,-.09,1.08)
    edge.closePath()
    const blade=new T.Mesh(new T.ExtrudeGeometry(edge,{depth:.014,bevelThickness:.006,bevelSize:.008,bevelSegments:2}),mats.metal)
    blade.rotation.x=Math.PI/2
    g.add(blade)
  },
  bow(g,mats){
    const curve=new T.CatmullRomCurve3([
      [0,-.76,-.22],[0,-.62,-.09],[0,-.34,.04],[0,0,0],
      [0,.34,.04],[0,.62,-.09],[0,.76,-.22]
    ].map(p=>new T.Vector3(...p)))
    const limbs=new T.Mesh(new T.TubeGeometry(curve,32,.024,7,false),mats.metal)
    g.add(limbs)
    const handle=new T.Mesh(new T.CylinderGeometry(.036,.036,.25,8),mats.grip)
    g.add(handle)
    const cord=new T.BufferGeometry().setFromPoints([
      new T.Vector3(0,-.76,-.22),new T.Vector3(0,0,-.22),new T.Vector3(0,.76,-.22)
    ])
    const string=new T.Line(cord,new T.LineBasicMaterial({color:0xffe7ac}))
    string.name='bow_string'
    string.frustumCulled=false
    g.add(string)
    const arrow=new T.Group()
    arrow.name='nocked_arrow'
    const shaft=new T.Mesh(new T.CylinderGeometry(.012,.012,.88,7),mats.grip)
    shaft.rotation.x=Math.PI/2
    shaft.position.z=.44
    const tip=new T.Mesh(new T.ConeGeometry(.04,.14,6),mats.glow)
    tip.rotation.x=Math.PI/2
    tip.position.z=.89
    arrow.add(shaft,tip)
    g.add(arrow)
  },
  none(){}
}

export function buildWeaponMesh(weapon='sword',colors){
  const g=new T.Group()
  g.name='weapon_'+weapon
  const mats=createMaterials(colors)
  const build=BUILDERS[weapon]??BUILDERS.sword
  build(g,mats)
  const sockets=attachWeaponSockets(g,weapon)
  return {group:g,sockets}
}
