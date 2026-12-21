import * as T from 'three'
import {crest} from './crests.js'
import {forgeOutfit} from './arsenal.js'
import {OUTFITS} from './outfits.js'
import {regalia} from './regalia.js'
import {dressKnight} from './knight.js'

export {OUTFITS}

// Both soft headpieces are lofted through rings. The mouth of the hood
// is open and the hat's low brim is bent up over the eyes.
function loft(rows,point,material,name){
  const count=24,vertices=[],indices=[]
  for(let i=0;i<rows.length;i++){
    for(let j=0;j<count;j++){
      const a=j/count*Math.PI*2
      vertices.push(...point(rows[i],Math.sin(a),Math.cos(a)))
      if(!i)continue
      const k=i*count+j,next=i*count+(j+1)%count
      indices.push(k-count,k,next,next,next-count,k-count)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const cloth=new T.Mesh(geo,material)
  cloth.name=name
  cloth.castShadow=true
  return cloth
}

function hood({head,torso,outfit}){
  const shell=new T.MeshToonMaterial({color:outfit.hood||0xc2ece4,side:T.DoubleSide})
  const scarf=new T.MeshToonMaterial({color:outfit.fabric})
  const edge=new T.MeshToonMaterial({color:0x295a61,side:T.DoubleSide})
  const trim=new T.MeshBasicMaterial({color:outfit.trim})
  const rows=[
    [.188,.194,0,-.013,.16,.056],[.225,.224,0,.001,.16,.051],
    [.265,.264,0,.004,.046,.026],[.254,.245,-.007,.014,-.102,.008],
    [.201,.19,-.028,.051,-.213,0],[.117,.12,-.079,.106,-.286,0],
    [.071,.072,-.149,.159,-.322,0],[.036,.034,-.225,.184,-.365,0],
    [.001,.001,-.327,.153,-.39,0]
  ]
  function shape([rx,ry,cx,cy,z,fold],s,c){
    return [cx+rx*s,cy+ry*c+fold*Math.max(c,0)**9,z+fold*(c-.6*s*s)]
  }
  const rim=[[.18,.18,0,-.012,.154,.054],rows[0]]
  head.add(loft(rows,shape,shell,'ranger_hood'),loft(rim,shape,edge,'hood_piping'))
  for(let i=0;i<3;i++){
    const layer=new T.Mesh(new T.TorusGeometry(.181,i===1?.014:.036,7,24),i===1?trim:scarf)
    layer.position.set(0,.881+.033*i,.018)
    layer.rotation.set(Math.PI*.5+.14,-.17+i*.18,.1)
    torso.add(layer)
  }
}

function hat({head,outfit}){
  const wool=new T.MeshToonMaterial({color:0x28233e,side:T.DoubleSide})
  const ink=new T.MeshBasicMaterial({color:0x10121f,side:T.DoubleSide})
  const satin=new T.MeshStandardMaterial({color:outfit.trim,emissive:outfit.trim,emissiveIntensity:.32,side:T.DoubleSide})
  const brim=[
    [.181,.134,0,0],[.328,.118,0,0],[.454,.096,0,0],[.464,.105,0,0],
    [.31,.136,0,0],[.207,.155,0,0]
  ]
  const crown=[
    brim.at(-1),[.18,.265,.012,-.018],[.154,.342,.032,-.041],
    [.119,.452,.076,-.073],[.091,.512,.129,-.095],
    [.067,.486,.201,-.112],[.043,.446,.264,-.115],[.002,.472,.344,-.122]
  ]
  function shape([r,y,x,z],s,c){
    return [x+r*s,y+r*(.11*c-.095*s+.061*s*c),z+.93*r*c]
  }
  const band=[[.211,.162,0,0],[.201,.203,.005,-.009],[.192,.243,.009,-.015]]
  head.add(loft(brim,shape,wool,'witch_brim'),loft(crown,shape,wool,'witch_hat'),
    loft(brim.slice(2,4).map(([r,y,x,z])=>[r+.004,y,x,z]),shape,ink,'hat_edge'),
    loft(band,shape,satin,'hat_sash'))
}

function bladeGeometry(path){
  return new T.ExtrudeGeometry(path,{depth:.021,bevelThickness:.006,bevelSize:.005,
    bevelSegments:1,curveSegments:6}).translate(0,0,-.0105)
}

function dressRanger(nodes){
  hood(nodes)
  const {rig,outfit}=nodes
  const arrow=rig.group.getObjectByName('nocked_arrow')
  const string=rig.group.getObjectByName('bow_string')
  const tip=arrow.children.find(c=>c.geometry.type==='ConeGeometry')
  const shaft=arrow.children.find(c=>c!==tip)
  // The grip and shaft initially share a material. Only the projectile glows.
  shaft.material=tip.material
  tip.scale.set(1.33,1.18,1.33)
  string.material.color.set(outfit.trim)
  const bow=rig.group.getObjectByName('weapon_bow')
  const limbs=bow.children.find(c=>c.geometry?.type==='TubeGeometry')
  // Taper both recurved limbs to the actual ends of the moving string.
  const path=new T.Shape()
  path.moveTo(-.22,.76)
  path.bezierCurveTo(-.134,.704,.123,.325,.059,.161)
  path.quadraticCurveTo(-.009,0,.059,-.161)
  path.bezierCurveTo(.123,-.325,-.134,-.704,-.22,-.76)
  path.bezierCurveTo(-.066,-.49,.044,-.297,-.013,-.181)
  path.quadraticCurveTo(-.065,0,-.013,.181)
  path.bezierCurveTo(.044,.297,-.066,.49,-.22,.76)
  limbs.geometry.dispose()
  limbs.geometry=bladeGeometry(path).rotateY(-Math.PI/2)
  limbs.material.metalness=.3
  limbs.material.color.set(0xd0e1e9)
}

function dressWitch(nodes){
  hat(nodes)
  nodes.bladeEdge=temperScythe(nodes.rig.group.getObjectByName('weapon_scythe'))
}

export function temperScythe(scythe){
  const blade=scythe.children.find(c=>c.geometry?.type==='ExtrudeGeometry')
  const path=new T.Shape()
  path.moveTo(-.09,.926)
  path.quadraticCurveTo(.009,1.012,.144,.92)
  path.quadraticCurveTo(.53,.998,.81,.76)
  const edge=new T.CatmullRomCurve3(path.getPoints(8).map(p=>new T.Vector3(p.x,0,p.y)))
  path.quadraticCurveTo(.596,1.119,.288,1.16)
  path.lineTo(.11,1.127)
  path.lineTo(.197,1.082)
  path.lineTo(.041,1.075)
  path.lineTo(-.045,1.135)
  path.lineTo(-.13,1.03)
  path.closePath()
  blade.geometry.dispose()
  blade.geometry=bladeGeometry(path)
  blade.material.color.set(0x65439a)
  blade.material.metalness=.32
  blade.material.emissive.set(0x391957)
  const chrome=new T.MeshStandardMaterial({color:0xffe6ff,emissive:OUTFITS.witch.light,emissiveIntensity:2.1})
  const edgeGeo=new T.TubeGeometry(edge,20,.022,6)
  const gem=new T.Mesh(new T.OctahedronGeometry(.086),chrome)
  gem.position.z=1.04
  scythe.add(new T.Mesh(edgeGeo,chrome),gem)
  return edge
}

function dressMage({rig}){
  const staff=rig.group.getObjectByName('weapon_crystal_staff')
  const gem=staff.getObjectByName('staff_orb_mesh')
  gem.scale.set(1.23,1.23,1.79)
  for(const node of staff.children){
    if(node.material?.metalness>.7)node.material.metalness=.42
    if(node.geometry?.type==='CylinderGeometry'&&node.geometry.parameters.height>1)node.material.color.set(0x8e623f)
    if(node.geometry?.type==='TorusGeometry'){
      const side=node.geometry.parameters.arc<Math.PI*2?-1:1
      node.scale.set(1.24,1.03,1)
      node.rotation.set(.16*side,side*1.22,.38)
      node.position.z=1.48
    }
  }
  rig.sockets.weapon_hilt.scale.setScalar(.91)
}

export function dressHero(nodes){
  const {id,body,outfit}=nodes
  body.material.color.set(outfit.body)
  regalia(nodes)
  if(id==='knight')return dressKnight(nodes)
  if(id==='ranger')dressRanger(nodes)
  else if(id==='witch')dressWitch(nodes)
  else if(id==='mage'){
    dressMage(nodes)
    crest(nodes)
  }
  else{
    if(id==='phantom')dressRanger(nodes)
    forgeOutfit(nodes)
  }
  return null
}
