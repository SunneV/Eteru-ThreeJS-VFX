import * as T from 'three'
import {releaseResources} from '../core/dispose.js'

// Merge only rigid parts that share a material and pivot. Local coordinates
// let each fractured pillar keep its independent motion and logical anchors.
export function bakeMasonry(root,materials,skip=new Set(),pivots=[]){
  const replaced=new Set<import('three').BufferGeometry>()
  const slots=new Map()
  for(const [index,material] of materials.entries())if(!slots.has(material))slots.set(material,index)
  for(const pivot of pivots)mergeParts(pivot,slots,skip,replaced)
  mergeParts(root,slots,new Set([...skip,...pivots]),replaced)
  // A geometry may be used both in a batch and on an unmerged moving part.
  root.traverse(node=>replaced.delete(node.geometry))
  releaseResources([],replaced)
}

function mergeParts(root,slots,skip,replaced){
  const byMaterial=new Map()
  function collect(node){
    if(node.isInstancedMesh||skip.has(node))return
    if(node.isMesh&&slots.has(node.material)){
      let batch=byMaterial.get(node.material)
      if(!batch){
        batch={parts:[],vertices:0,indices:0,receiveShadow:false,castShadow:false}
        byMaterial.set(node.material,batch)
      }
      batch.parts.push(node)
      batch.vertices+=node.geometry.attributes.position.count
      batch.indices+=node.geometry.index?.count??node.geometry.attributes.position.count
      batch.receiveShadow||=node.receiveShadow
      batch.castShadow||=node.castShadow
    }
    for(const child of node.children)collect(child)
  }
  collect(root)
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const transform=new T.Matrix4(),normalMatrix=new T.Matrix3(),v=new T.Vector3()
  for(const [material,{parts,vertices,indices,receiveShadow,castShadow}] of byMaterial){
    if(parts.length<2)continue
    const positions=new Float32Array(vertices*3),normals=new Float32Array(vertices*3)
    const uv=new Float32Array(vertices*2)
    const triangles=vertices>65535?new Uint32Array(indices):new Uint16Array(indices)
    let offset=0,index=0
    for(const mesh of parts){
      const g=mesh.geometry
      transform.multiplyMatrices(inverse,mesh.matrixWorld)
      normalMatrix.getNormalMatrix(transform)
      const {position,normal}=g.attributes
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(transform).toArray(positions,(i+offset)*3)
        v.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,(i+offset)*3)
      }
      if(g.attributes.uv)uv.set(g.attributes.uv.array,offset*2)
      const count=g.index?.count??position.count
      for(let i=0;i<count;i++)triangles[index++]=(g.index?g.index.getX(i):i)+offset
      offset+=position.count
      mesh.removeFromParent()
      replaced.add(g)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(positions,3))
    geo.setAttribute('normal',new T.BufferAttribute(normals,3))
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    geo.setIndex(new T.BufferAttribute(triangles,1))
    const batch=new T.Mesh(geo,material)
    batch.receiveShadow=receiveShadow
    batch.castShadow=castShadow
    batch.name='masonry_'+slots.get(material)
    root.add(batch)
  }
}

// Moving rubble and slabs keep their own poses, but share one GPU buffer per
// material. The visible count may change in either direction when scrubbing.
export function movingBatch(parent,geometry,material,items){
  if(!items.length){geometry.dispose();return ()=>{}}
  const batch=new T.InstancedMesh(geometry,material,items.length)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.frustumCulled=false
  batch.castShadow=items.some(({mesh})=>mesh.castShadow)
  batch.receiveShadow=items.some(({mesh})=>mesh.receiveShadow)
  parent.add(batch)
  return ()=>{
    let count=0
    for(const {mesh} of items){
      if(!mesh.visible)continue
      mesh.updateMatrix()
      batch.setMatrixAt(count++,mesh.matrix)
    }
    batch.count=count
    batch.visible=count>0
    if(count)batch.instanceMatrix.needsUpdate=true
  }
}
