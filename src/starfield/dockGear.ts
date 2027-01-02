import * as T from 'three'
import {forge,steel as s} from './dockForge.js'

function damper(){
  const d=forge()
  d.drum(s.iron,0,0,0,.108,.54,8,.097)
  d.drum(s.alloy,0,.04,0,.123,.051,8)
  d.drum(s.brass,0,.092,0,.108,.26,8)
  d.drum(s.void,0,.41,0,.112,.105,8)
  d.drum(s.gun,0,.51,0,.114,.065,8,.087)
  d.drum(s.ivory,0,.57,0,.049,.43,8)
  d.drum(s.release,0,.53,0,.109,.016,8)
  return d
}

function shoe(){
  const d=forge()
  d.drum(s.void,0,-.11,0,.266,.165,8,.21)
  d.drum(s.gun,0,.055,0,.187,.041,8,.173)
  d.box(s.alloy,0,.094,0,.32,.113,.185)
  d.box(s.brass,0,.15,0,.295,.052,.11)
  return d
}

function head(){
  const d=forge()
  d.drum(s.iron,0,-.148,0,.119,.1,10,.18)
  d.drum(s.release,0,-.062,0,.184,.023,10)
  d.drum(s.alloy,0,-.04,0,.19,.026,10)
  d.drum(s.void,0,-.016,0,.148,.026,10)
  for(const z of [-1,1])d.box(s.brass,0,-.06,z*.163,.079,.12,.064)
  return d
}

function tender(){
  const d=forge()
  d.plate(s.brass,.076,.133,[-.21,-.104],[.134,-.104],[.24,-.05],[.24,.05],[.134,.104],[-.21,.104])
  d.box(s.iron,.079,.089,0,.178,.06,.153)
  d.box(s.glass,.182,.056,0,.026,.034,.107)
  d.box(s.beacon,-.056,.094,0,.046,.039,.037)
  for(const z of [-1,1]){
    d.box(s.alloy,-.078,0,z*.138,.222,.087,.071)
    d.box(s.ice,-.198,0,z*.138,.022,.053,.05)
    d.box(s.void,.08,-.013,z*.109,.12,.056,.067)
    d.box(s.warm,.131,-.011,z*.144,.026,.02,.02)
  }
  return d
}

function instances(group,material,d,count,name){
  const mesh=new T.InstancedMesh(d.geometry(),material,count)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(mesh)
  return mesh
}

// Measure the actual keel rather than the shield. A forked carrier can
// have nothing under its centreline, so also try its outboard ribs.
function contacts(actor,sockets,size){
  const {geometry,material}=actor.armor
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const box=geometry.boundingBox,center=box.getCenter(new T.Vector3())
  box.getSize(size)
  const shell=new T.Mesh(geometry,material)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0)),hits=[]
  for(let i=0;i<4;i++){
    const side=i%2?1:-1,end=i<2?1:-1
    let found=false
    for(const axial of [.176,.09,.26,.012]){
      if(found)break
      for(const wing of [.19,.105,.27,.39,.051,.451]){
        const x=center.x+axial*size.x*end,z=wing*size.z*side
        ray.ray.origin.set(x,box.min.y-1,z)
        hits.length=0
        if(!ray.intersectObject(shell,false,hits).length)continue
        sockets[i].copy(hits[0].point)
        found=true
        break
      }
    }
    if(!found)sockets[i].set(center.x+end*.15*size.x,box.min.y,.15*side*size.z)
  }
  return box.min.y-1.16
}

export function dockGear(group,surface){
  const shoes=instances(group,surface,shoe(),8,'Floor bearings')
  const feet=instances(group,surface,damper(),8,'Telescopic launch pistons')
  const pads=instances(group,surface,head(),4,'Magnetic keel couplers')
  const tugs=instances(group,surface,tender(),5,'Port tenders')
  const sockets=Array.from({length:4},()=>new T.Vector3())
  const up=new T.Vector3(0,1,0),tip=new T.Vector3(),base=new T.Vector3(),size=new T.Vector3()
  const m=new T.Matrix4(),q=new T.Quaternion(),line=new T.Vector3(),scale=new T.Vector3()
  let key
  function services(t,p){
    const leave=T.MathUtils.smoothstep(p,.01,.46)
    for(let i=0;i<5;i++){
      let x,y,z
      if(i<2){
        x=(i?1:-1)*(.51*size.x+.92+leave*3)+.29*Math.sin(t*.82)
        y=.97+.49*i+.17*Math.sin(1.37*t+i)
        z=(i?-1:1)*(.31*size.z+1.23+leave*2.7)+.4*Math.cos(.53*t+i)
      }else{
        const phase=.143*t+i*2.09
        x=6+14*Math.sin(phase)
        z=-8.82+3.1*Math.cos(phase)
        y=.8+.42*i+.54*Math.sin(.53*t+3*i)
      }
      m.makeRotationY(i<2?(i?Math.PI:0):Math.sin(.143*t+i*2.09)*1.58)
      tugs.setMatrixAt(i,m.setPosition(x,y,z))
    }
    tugs.instanceMatrix.needsUpdate=true
  }
  return (actor,time,p)=>{
    if(key!==actor.armor.geometry){
      key=actor.armor.geometry
      group.position.y=contacts(actor,sockets,size)
    }
    services(time,p)
    for(let i=0;i<4;i++){
      const side=i%2?1:-1,anchor=sockets[i]
      const open=T.MathUtils.smoothstep(p,.022+.016*i,.174+.016*i)
      tip.copy(anchor).applyQuaternion(actor.group.quaternion).add(actor.group.position)
      tip.y-=group.position.y
      tip.lerp(base.set(anchor.x,.34,anchor.z+side*1.33),open)
      pads.setMatrixAt(i,m.makeTranslation(tip.x,tip.y,tip.z))
      for(let j=0;j<2;j++){
        base.set(anchor.x+(j?.38:-.38),.03,anchor.z+side*(j?1.86:1.04))
        shoes.setMatrixAt(2*i+j,m.makeTranslation(base.x,base.y,base.z))
        base.y+=.14
        line.subVectors(tip,base)
        scale.set(1,line.length(),1)
        q.setFromUnitVectors(up,line.normalize())
        feet.setMatrixAt(2*i+j,m.compose(base,q,scale))
      }
    }
    pads.instanceMatrix.needsUpdate=feet.instanceMatrix.needsUpdate=true
    shoes.instanceMatrix.needsUpdate=true
  }
}
