import * as T from 'three'
import {uploadChanged} from '../../combat/uploads.js'

// Build one indexed, vertex-coloured mesh from rigid parts. This permits
// batching both hand-authored loot and baked Eteru poses without material
// groups. Mirroring and back-face ink need the opposite winding.
export function createModel(){
  const positions=[],normals=[],colors=[],indices=[]
  const pose=new T.Object3D(),normalMatrix=new T.Matrix3(),point=new T.Vector3(),rgb=new T.Color()
  function append(geometry,matrix,color,side:T.Side=T.FrontSide){
    const {position,normal,color:vc}=geometry.attributes
    const base=positions.length/3,idx=geometry.index?.array
    const reverse=(matrix.determinant()<0)!==(side===T.BackSide)
    normalMatrix.getNormalMatrix(matrix)
    rgb.set(color)
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(matrix)
      positions.push(point.x,point.y,point.z)
      if(normal)point.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
      else point.set(0,1,0)
      normals.push(point.x,point.y,point.z)
      if(vc)colors.push(rgb.r*vc.getX(i),rgb.g*vc.getY(i),rgb.b*vc.getZ(i))
      else colors.push(rgb.r,rgb.g,rgb.b)
    }
    const count=idx?.length??position.count
    for(let i=0;i<count;i+=3){
      const a=base+(idx?idx[i]:i)
      const b=base+(idx?idx[i+1]:i+1)
      const c=base+(idx?idx[i+2]:i+2)
      if(!reverse||side===T.DoubleSide)indices.push(a,b,c)
      if(reverse||side===T.DoubleSide)indices.push(a,c,b)
    }
  }
  function part(geometry,color,x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){
    pose.position.set(x,y,z)
    pose.rotation.set(rx,ry,rz)
    pose.scale.set(sx,sy,sz)
    pose.updateMatrix()
    append(geometry,pose.matrix,color)
    geometry.dispose()
  }
  function box(color,x,y,z,w,h,d,ry=0,rz=0){
    part(new T.BoxGeometry(w,h,d),color,x,y,z,1,1,1,0,ry,rz)
  }
  function build(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setIndex(indices)
    return geometry
  }
  return {append,part,box,build}
}

// Rigid weapons follow the hilt transform, so keep their sockets in place
// and bake just the coloured geometry relative to the weapon root.
export function bakeMeshes(root,simplify=null){
  const model=createModel()
  const color=new T.Color(),local=new T.Matrix4()
  root.updateWorldMatrix(true,true)
  const origin=new T.Matrix4()
  if(!simplify)origin.copy(root.matrixWorld).invert()
  root.traverseVisible(node=>{
    if(!node.isMesh||node.material.side===T.BackSide)return
    const {geometry,material}=node
    const shape=simplify?simplify(geometry):geometry
    color.copy(material.color)
    if(material.emissive)color.add(material.emissive)
    model.append(shape,local.multiplyMatrices(origin,node.matrixWorld),color,material.side)
    if(shape!==geometry)shape.dispose()
  })
  return model
}

const white=new T.Color()
export function createBatch(root,name,geometry,capacity,material:T.Material=new T.MeshLambertMaterial({vertexColors:true})){
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.name=name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,white)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.visible=mesh.frustumCulled=false
  mesh.count=0
  root.add(mesh)
  let count=0
  function put(pose,color=white){
    if(count>=capacity)return
    pose.updateMatrix()
    mesh.setMatrixAt(count,pose.matrix)
    mesh.setColorAt(count++,color)
  }
  function flush(){
    mesh.count=count
    mesh.visible=count>0
    uploadChanged(mesh.instanceMatrix,count)
    uploadChanged(mesh.instanceColor,count)
    count=0
  }
  return {mesh,put,flush}
}
