import * as T from 'three'
import {disposeChildren} from '../../core/dispose.js'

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

function restyleKnightSword(swordGroup){
  disposeChildren(swordGroup)
  const steelBright=new T.MeshStandardMaterial({color:0xdce4ee,metalness:0.42,roughness:0.20})
  const steelGuard=new T.MeshStandardMaterial({color:0x828ea0,metalness:0.46,roughness:0.28})
  const gripDark=new T.MeshStandardMaterial({color:0x2a2422,roughness:0.86,metalness:0.08})
  const goldFuller=new T.MeshStandardMaterial({color:0xffbe3d,emissive:0xffaa28,emissiveIntensity:1.9,roughness:0.22,metalness:0.55})
  const inkMat=new T.MeshBasicMaterial({color:0x141822,side:T.BackSide})
  const add=(geo,mat,pos,rot,inkScale=null,cast=true)=>{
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

}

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
  const goldMat=new T.MeshStandardMaterial({color:0xe8b848,metalness:0.39,roughness:0.22})
  const bossGold=new T.MeshStandardMaterial({color:0xf0c252,metalness:0.43,roughness:0.18})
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
  group.scale.setScalar(.87)
  group.position.set(.03,0,.085)
  group.rotation.set(-.06,.47,-.09)
  group.visible=false
  return group
}

function chestCrest(){
  const positions=[],indices=[]
  function inlay(points){
    const first=positions.length/3
    for(const [x,y] of points){
      const radius=.224-.046*T.MathUtils.smoothstep(y,.218,.835)
      const theta=x/radius
      positions.push(radius*Math.sin(theta),y,radius*Math.cos(theta))
    }
    for(let i=1;i<points.length-1;i++)indices.push(first,first+i,first+i+1)
  }
  inlay([[0,.824],[.018,.785],[0,.752],[-.018,.785]])
  inlay([[0,.735],[.013,.701],[0,.522],[-.013,.701]])
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const y=.732-i*.033
      const length=.095-i*.019
      inlay([[side*.016,y],[side*length,y+.039],[side*(length-.014),y+.008],[side*.018,y-.019]])
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  return new T.Mesh(geo,new T.MeshBasicMaterial({color:0x96a6bd,side:T.DoubleSide}))
}

export function dressKnight({rig,head,torso,left}){
  const steel=new T.MeshStandardMaterial({color:0xd0dae8,metalness:.45,roughness:.24})
  const ink=new T.MeshBasicMaterial({color:0x141822,side:T.BackSide})
  const crimson=new T.MeshToonMaterial({color:0x961c2c})
  const gold=new T.MeshStandardMaterial({color:0xebc04c,metalness:.45,roughness:.2})
  const crown=new T.Mesh(buildBrowCrownGeometry(),steel)
  crown.name='knight_brow_crown'
  const outline=new T.Mesh(crown.geometry,ink)
  outline.scale.set(1.035,1.08,1.035)
  head.add(crown,outline)

  const mantle=new T.Mesh(buildHighNeckMantleGeometry(),crimson)
  mantle.name='knight_high_mantle'
  mantle.castShadow=true
  const mantleInk=new T.Mesh(mantle.geometry,ink)
  mantleInk.scale.set(1.035,1.008,1.035)
  const lapel=new T.Mesh(new T.TorusGeometry(.184,.011,6,20,Math.PI*1.12),gold)
  lapel.rotation.set(Math.PI*.5+.12,0,Math.PI*.94)
  lapel.position.set(0,.896,.015)
  torso.add(mantle,mantleInk,lapel,chestCrest())

  const claspGeo=new T.SphereGeometry(.035,12,10)
  const bezelGeo=new T.TorusGeometry(.036,.008,6,14)
  for(const side of [-1,1]){
    const clasp=new T.Mesh(claspGeo,gold)
    clasp.position.set(side*.118,.908,.136)
    const bezel=new T.Mesh(bezelGeo,ink)
    bezel.position.copy(clasp.position)
    bezel.rotation.y=side*.42
    torso.add(clasp,bezel)
  }
  const shield=buildKnightShield()
  left.add(shield)
  restyleKnightSword(rig.group.getObjectByName('weapon_sword'))
  rig.sockets.weapon_hilt.scale.setScalar(1.04)
  return shield
}
