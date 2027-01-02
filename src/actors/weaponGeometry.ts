import * as T from 'three'

function bendBlade(geo,bladeLen,curve){
  const pos=geo.attributes.position
  const length=Math.max(1e-4,bladeLen)
  for(let i=0;i<pos.count;i++){
    const f=Math.max(0,pos.getZ(i)/length)
    pos.setY(i,pos.getY(i)+curve*f*f)
  }
  geo.computeVertexNormals()
}

export function makeBladeGeo(length,width,thickness,curve=0){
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
  if(curve!==0)bendBlade(geo,length,curve)
  return geo
}

export function makeCurvedFullerGeo(length,bladeLen,curve){
  const geo=new T.BoxGeometry(0.008,0.011,length,1,1,12)
  geo.translate(0,0,length*0.5)
  bendBlade(geo,bladeLen,curve)
  return geo
}

// Weapon shafts and fittings always point along local +Z.
export function addCylinder(parent,material,{top,bottom=top,length,segments,y,z}){
  const part=new T.Mesh(new T.CylinderGeometry(top,bottom,length,segments),material)
  part.castShadow=true
  part.position.set(0,y,z)
  part.rotation.x=Math.PI*.5
  parent.add(part)
}

// A continuous turned housing bridges the ferrule, floating gemstone and
// finial. The two curved arms cradle the outer ring without hiding its face.
export function addStaffSetting(group,metal,[,y,z]:readonly number[],collar,finial){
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
