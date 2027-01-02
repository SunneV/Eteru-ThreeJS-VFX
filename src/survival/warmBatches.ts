import {Scene} from 'three'

// Present only the tagged pools and existing lights to the renderer. A
// read-only view keeps all parent links, matrices, fog and shader variants
// identical to play, even when a whole pool is hidden behind the menu.
export function warmBatches(scene,prepare){
  const sample=new Scene()
  sample.matrixWorldAutoUpdate=false
  sample.fog=scene.fog
  scene.traverseVisible(node=>{
    if(node.isLight)sample.children.push(node)
  })
  const restore=[]
  try{
    scene.traverse(mesh=>{
      if(!mesh.userData.warmBatch)return
      const pool=mesh.isInstancedMesh?mesh:mesh.geometry
      const key=mesh.isInstancedMesh?'count':'instanceCount'
      const visible=mesh.visible,count=pool[key]
      restore.push(()=>{
        mesh.visible=visible
        pool[key]=count
      })
      mesh.visible=true
      pool[key]=1
      sample.children.push(mesh)
    })
    prepare(sample)
  }finally{
    for(const reset of restore)reset()
  }
}
