import * as T from 'three'

// Rivets, trims and blades of an outfit are modelled apart, although many
// share a limb and a material and never move on their own. One mesh for each
// such set looks the same and saves a draw call per part in every frame.
const NAMES=['position','normal','uv','color']
// Half of the parts carry texture coordinates that their plain metal ignores.
const textured=material=>material.isShaderMaterial||Object.values<{isTexture?:boolean}>(material).some(value=>value?.isTexture)
const namesOf=({geometry:{attributes},material})=>
  NAMES.filter(name=>attributes[name]&&(name!=='uv'||textured(material)))
const own=(mesh,root)=>mesh.isMesh&&!mesh.name&&mesh.visible&&mesh.parent!==root&&!mesh.children.length&&
  !mesh.isInstancedMesh&&!mesh.isSkinnedMesh&&!mesh.renderOrder&&!Array.isArray(mesh.material)&&
  mesh.onBeforeRender===T.Object3D.prototype.onBeforeRender&&!Object.keys(mesh.userData).length

export function rigidSets(root){
  const sets=new Map()
  root.traverse(mesh=>{
    if(!own(mesh,root))return
    mesh.updateMatrix()
    if(mesh.matrix.determinant()<=0)return
    const key=[mesh.parent.uuid,mesh.material.uuid,...namesOf(mesh)].join()
    if(!sets.has(key))sets.set(key,[])
    sets.get(key).push(mesh)
  })
  return [...sets.values()].filter(set=>set.length>1)
}

function join(meshes){
  const parts=meshes.map(mesh=>mesh.geometry.clone().applyMatrix4(mesh.matrix))
  const out=new T.BufferGeometry(),index=[]
  for(const name of namesOf(meshes[0])){
    const {itemSize}=parts[0].attributes[name],values=[]
    for(const {attributes} of parts)
      for(let i=0;i<attributes[name].count;i++)for(let k=0;k<itemSize;k++)values.push(attributes[name].getComponent(i,k))
    out.setAttribute(name,new T.Float32BufferAttribute(values,itemSize))
  }
  let base=0
  for(const part of parts){
    const {count}=part.attributes.position,length=part.index?.count??count
    for(let i=0;i<length;i++)index.push(base+(part.index?part.index.getX(i):i))
    base+=count
  }
  out.setIndex(index)
  return out
}

export function fuseRigid(root){
  for(const set of rigidSets(root)){
    const [first]=set,mesh=new T.Mesh(join(set),first.material)
    mesh.castShadow=set.some(part=>part.castShadow)
    first.parent.add(mesh)
    for(const part of set){
      part.removeFromParent()
      if(!part.geometry.userData.shared)part.geometry.dispose()
    }
  }
}
