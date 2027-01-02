// Procedural weapon builders and socket markers for every supported tool.
import * as T from 'three'
import {addCylinder,addStaffSetting,makeBladeGeo,makeCurvedFullerGeo} from './weaponGeometry.js'
import {weaponColors,steel,darkSteel,goldTrim,handle,accent,bowString,crescentMaterials,crystalMaterials} from './weaponMaterials.js'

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

// Construct only the finishes each builder will mount. The order among
// those finishes stays stable for opaque sorting in WebGL.
const BUILDERS={
  sword(g,colors){
    const metal=steel(),trim=goldTrim(),gripMat=handle(colors),glow=accent(colors)
    addCylinder(g,gripMat,{top:0.017,bottom:0.02,length:0.24,segments:10,y:0.04,z:-0.02})
    const pommel=new T.Mesh(new T.OctahedronGeometry(0.032,0),trim)
    pommel.position.set(0,0.04,-0.15)
    g.add(pommel)
    const guard=new T.Mesh(new T.BoxGeometry(0.24,0.032,0.036),trim)
    guard.position.set(0,0.055,0.12)
    guard.castShadow=true
    g.add(guard)
    const blade=new T.Mesh(makeBladeGeo(0.98,0.068,0.014,0),metal)
    blade.position.set(0,0.06,0.14)
    blade.castShadow=true
    g.add(blade)
    const fuller=new T.Mesh(new T.BoxGeometry(0.012,0.018,0.72),glow)
    fuller.position.set(0,0.06,0.54)
    g.add(fuller)
  },
  katana(g,colors){
    const metal=steel(),trim=goldTrim(),gripMat=handle(colors),glow=accent(colors)
    addCylinder(g,gripMat,{top:0.015,bottom:0.017,length:0.28,segments:10,y:0.04,z:-0.02})
    addCylinder(g,trim,{top:0.048,length:0.014,segments:16,y:0.05,z:0.15})
    const blade=new T.Mesh(makeBladeGeo(1.04,0.042,0.01,0.045),metal)
    blade.position.set(0,0.05,0.16)
    blade.castShadow=true
    g.add(blade)
    const fuller=new T.Mesh(makeCurvedFullerGeo(0.84,1.04,0.045),glow)
    fuller.position.set(0,0.052,0.22)
    g.add(fuller)
  },
  greatsword(g,colors){
    const metal=steel(),darkMetal=darkSteel(),gripMat=handle(colors),glow=accent(colors)
    addCylinder(g,gripMat,{top:0.022,bottom:0.024,length:0.38,segments:10,y:0.05,z:-0.04})
    const pommel=new T.Mesh(new T.SphereGeometry(0.04,10,10),darkMetal)
    pommel.position.set(0,0.05,-0.25)
    g.add(pommel)
    const guard=new T.Mesh(new T.BoxGeometry(0.36,0.046,0.052),darkMetal)
    guard.position.set(0,0.068,0.17)
    guard.castShadow=true
    g.add(guard)
    const blade=new T.Mesh(makeBladeGeo(1.36,0.125,0.022,0),metal)
    blade.position.set(0,0.07,0.2)
    blade.castShadow=true
    g.add(blade)
    const core=new T.Mesh(new T.BoxGeometry(0.024,0.026,1.02),glow)
    core.position.set(0,0.07,0.78)
    g.add(core)
  },
  axe(g,colors){
    const metal=steel(),darkMetal=darkSteel(),gripMat=handle(colors)
    addCylinder(g,gripMat,{top:0.019,bottom:0.022,length:1.08,segments:10,y:0.04,z:0.38})
    const collar=new T.Mesh(new T.BoxGeometry(0.07,0.08,0.14),darkMetal)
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
    const head=new T.Mesh(headGeo,metal)
    head.position.set(0,0.06,0.82)
    head.castShadow=true
    g.add(head)
  },
  spear(g,colors){
    const metal=steel(),trim=goldTrim(),gripMat=handle(colors)
    addCylinder(g,gripMat,{top:0.016,bottom:0.018,length:1.52,segments:10,y:0.02,z:0.48})
    addCylinder(g,trim,{top:0.026,length:0.07,segments:12,y:0.02,z:1.24})
    const tip=new T.Mesh(makeBladeGeo(0.34,0.075,0.016,0),metal)
    tip.position.set(0,0.02,1.26)
    tip.castShadow=true
    g.add(tip)
  },
  staff(g,colors){
    const darkMetal=darkSteel(),trim=goldTrim(),glow=accent(colors)
    addCylinder(g,darkMetal,{top:0.022,bottom:0.018,length:1.48,segments:12,y:0.02,z:0.52})
    const ring=new T.Mesh(new T.TorusGeometry(0.068,0.014,8,20),trim)
    ring.position.set(0,0.02,1.32)
    g.add(ring)
    // Crown prongs holding crystal orb
    for(let i=0;i<3;i++){
      const ang=i*Math.PI*2/3
      const prong=new T.Mesh(new T.ConeGeometry(0.016,0.18,6),trim)
      prong.position.set(Math.cos(ang)*0.055,0.02+Math.sin(ang)*0.055,1.42)
      prong.rotation.x=Math.PI*0.5
      g.add(prong)
    }
    const orbMesh=new T.Mesh(new T.OctahedronGeometry(0.078,1),glow)
    orbMesh.position.set(0,0.02,1.42)
    orbMesh.name='staff_orb_mesh'
    g.add(orbMesh)
  },
  crescent_staff(g){
    const {shaftMat,goldMat,rubyMat,ribbonMat}=crescentMaterials()
    addCylinder(g,shaftMat,{top:0.018,bottom:0.014,length:1.52,segments:12,y:0.02,z:0.54})
    // Gold collar ferrules
    for(const [zPos,rad] of [[-0.22,0.02],[0.22,0.022],[0.92,0.023],[1.32,0.027]]){
      addCylinder(g,goldMat,{top:rad,length:0.045,segments:12,y:0.02,z:zPos})
    }
    addStaffSetting(g,goldMat,SOCKET_LAYOUTS.crescent_staff.orb,1.32,1.596)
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
    const ribCurve=new T.CatmullRomCurve3([
      new T.Vector3(0,0.01,1.3),
      new T.Vector3(-0.04,-0.12,1.18),
      new T.Vector3(0.05,-0.26,1.02),
      new T.Vector3(-0.02,-0.38,0.88)
    ])
    const ribbon=new T.Mesh(new T.TubeGeometry(ribCurve,10,0.012,5,false),ribbonMat)
    g.add(ribbon)
  },
  crystal_staff(g,colors){
    const {isViolet,ironMat,silverMat,crystalMat}=crystalMaterials(colors)
    addCylinder(g,ironMat,{top:0.019,bottom:0.013,length:1.56,segments:12,y:0.02,z:0.56})
    for(const zPos of [-0.22,0.22,0.95,1.34]){
      addCylinder(g,silverMat,{top:0.024,length:0.042,segments:12,y:0.02,z:zPos})
    }
    if(isViolet){
      // Purple grip wrap + leather hanging strap matching Fern's wooden staff
      addCylinder(g,silverMat,{top:0.023,length:0.24,segments:10,y:0.02,z:0.06})
      const strap=new T.Mesh(new T.BoxGeometry(0.014,0.18,0.022),ironMat)
      strap.position.set(0,-0.07,1.32)
      strap.rotation.x=-0.35
      g.add(strap)
    }
    addStaffSetting(g,silverMat,SOCKET_LAYOUTS.crystal_staff.orb,1.34,1.625)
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
  dagger(g,colors){
    const metal=steel(),trim=goldTrim(),gripMat=handle(colors)
    addCylinder(g,gripMat,{top:0.013,bottom:0.015,length:0.16,segments:8,y:0.035,z:0})
    const guard=new T.Mesh(new T.BoxGeometry(0.14,0.022,0.024),trim)
    guard.position.set(0,0.04,0.09)
    g.add(guard)
    const blade=new T.Mesh(makeBladeGeo(0.38,0.042,0.01,0),metal)
    blade.position.set(0,0.04,0.1)
    blade.castShadow=true
    g.add(blade)
  },
  shield(g){
    const darkMetal=darkSteel(),trim=goldTrim()
    const s=new T.Shape()
    s.moveTo(0,-0.38)
    s.quadraticCurveTo(0.28,-0.2,0.28,0.18)
    s.lineTo(0.22,0.34)
    s.lineTo(-0.22,0.34)
    s.lineTo(-0.28,0.18)
    s.quadraticCurveTo(-0.28,-0.2,0,-0.38)
    const plate=new T.Mesh(new T.ExtrudeGeometry(s,{depth:0.036,bevelEnabled:true,bevelThickness:0.01,bevelSize:0.01,bevelSegments:2}),darkMetal)
    plate.position.set(0,0.04,0.08)
    plate.castShadow=true
    g.add(plate)
    const boss=new T.Mesh(new T.SphereGeometry(0.085,12,8),trim)
    boss.scale.set(1,1,0.5)
    boss.position.set(0,0.04,0.12)
    g.add(boss)
  },
  hammer(g,colors){
    const darkMetal=darkSteel(),trim=goldTrim(),gripMat=handle(colors)
    addCylinder(g,gripMat,{top:.04,bottom:.031,length:1.24,segments:10,y:0,z:.4})
    const head=new T.Mesh(new T.BoxGeometry(.61,.26,.34),darkMetal)
    head.position.z=1.01
    g.add(head)
    for(const x of [-.26,0,.26]){
      const band=new T.Mesh(new T.BoxGeometry(.047,.285,.35),trim)
      band.position.set(x,0,1.01)
      g.add(band)
    }
  },
  wand(g,colors){
    const trim=goldTrim(),gripMat=handle(colors),glow=accent(colors)
    addCylinder(g,gripMat,{top:.014,bottom:.026,length:.68,segments:10,y:0,z:.2})
    const gem=new T.Mesh(new T.OctahedronGeometry(.052),glow)
    gem.position.z=.57
    g.add(gem)
    addCylinder(g,trim,{top:.032,bottom:.019,length:.082,segments:10,y:0,z:.49})
  },
  scythe(g,colors){
    const metal=steel(),trim=goldTrim(),gripMat=handle(colors)
    addCylinder(g,gripMat,{top:.025,bottom:.02,length:1.63,segments:10,y:0,z:.32})
    for(const z of [-.45,.15,.91,1.07])addCylinder(g,trim,{top:.033,length:.055,segments:10,y:0,z})
    const edge=new T.Shape()
    edge.moveTo(-.09,.94)
    edge.quadraticCurveTo(.47,1.04,.81,.76)
    edge.quadraticCurveTo(.52,1.22,-.09,1.08)
    edge.closePath()
    const blade=new T.Mesh(new T.ExtrudeGeometry(edge,{depth:.014,bevelThickness:.006,bevelSize:.008,bevelSegments:2}),metal)
    blade.rotation.x=Math.PI/2
    g.add(blade)
  },
  bow(g,colors){
    const metal=steel(),gripMat=handle(colors),glow=accent(colors)
    const curve=new T.CatmullRomCurve3([
      [0,-.76,-.22],[0,-.62,-.09],[0,-.34,.04],[0,0,0],
      [0,.34,.04],[0,.62,-.09],[0,.76,-.22]
    ].map(p=>new T.Vector3(...p)))
    const limbs=new T.Mesh(new T.TubeGeometry(curve,32,.024,7,false),metal)
    g.add(limbs)
    const gripMesh=new T.Mesh(new T.CylinderGeometry(.036,.036,.25,8),gripMat)
    g.add(gripMesh)
    const cord=new T.BufferGeometry().setFromPoints([
      new T.Vector3(0,-.76,-.22),new T.Vector3(0,0,-.22),new T.Vector3(0,.76,-.22)
    ])
    const string=new T.Line(cord,bowString())
    string.name='bow_string'
    string.frustumCulled=false
    g.add(string)
    const arrow=new T.Group()
    arrow.name='nocked_arrow'
    const shaft=new T.Mesh(new T.CylinderGeometry(.012,.012,.88,7),gripMat)
    shaft.rotation.x=Math.PI/2
    shaft.position.z=.44
    const tip=new T.Mesh(new T.ConeGeometry(.04,.14,6),glow)
    tip.rotation.x=Math.PI/2
    tip.position.z=.89
    arrow.add(shaft,tip)
    g.add(arrow)
  },
  none(){}
}

export function buildWeaponMesh(weapon='sword',colors?){
  const g=new T.Group()
  g.name='weapon_'+weapon
  const build=BUILDERS[weapon]??BUILDERS.sword
  build(g,weaponColors(colors))
  const sockets=attachWeaponSockets(g,weapon)
  return {group:g,sockets}
}
