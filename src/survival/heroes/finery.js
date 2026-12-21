import * as T from 'three'
import {createModel} from '../enemies/batch.js'

export const half=Math.PI*.5
export const gold=0xffc767,steel=0x65768d,ink=0x1b2135,porcelain=0xfff1de
export const pair=[-1,1]

function crescent(){
  const s=new T.Shape()
  s.moveTo(.54,.91)
  s.bezierCurveTo(-1.32,1.05,-1.34,-1.15,.62,-.89)
  s.bezierCurveTo(-.45,-.58,-.54,.56,.54,.91)
  return new T.ExtrudeGeometry(s,{curveSegments:12,depth:.11,bevelSegments:1,
    bevelThickness:.036,bevelSize:.038}).translate(0,0,-.055)
}

// Each rigid attachment has one mesh, including all of its inlays.
export function ornament(parent,name,outfit){
  const m=createModel()
  const {trim,fabric}=outfit
  const glow=new T.Color(outfit.light).multiplyScalar(2.24)
  function ring(color,x,y,z,r,w,rx=0,ry=0,rz=0,span=2*Math.PI){
    m.part(new T.TorusGeometry(r,w,5,24,span),color,x,y,z,1,1,1,rx,ry,rz)
  }
  function gem(color,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0){
    m.part(new T.OctahedronGeometry(1),color,x,y,z,w,h,d,rx,ry,rz)
  }
  function moon(color,x,y,z,r,rz=0,rx=0,ry=0){
    m.part(crescent(),color,x,y,z,r,r,r,rx,ry,rz)
  }
  function spike(color,x,y,z,w,h,rz=0,rx=0){
    m.part(new T.ConeGeometry(w,h,5),color,x,y,z,1,1,1,rx,0,rz)
  }
  function rod(color,from,to,r){
    const a=new T.Vector3(...from),b=new T.Vector3(...to)
    const length=a.distanceTo(b),axis=b.sub(a).normalize()
    const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis)
    a.addScaledVector(axis,length*.5)
    m.part(new T.CylinderGeometry(r*.74,r,length,6).applyQuaternion(turn),color,a.x,a.y,a.z)
  }
  function cap(color,arc=1.16){
    m.part(new T.SphereGeometry(.24,22,10,0,Math.PI*2,0,arc),color,0,.002,0,1,1,.99)
    ring(trim,0,.24*Math.cos(arc),0,.24*Math.sin(arc),.014,half)
  }
  function build(){
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    const mesh=new T.Mesh(m.build(),mat)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {...m,glow,trim,fabric,ring,gem,moon,spike,rod,cap,build}
}
