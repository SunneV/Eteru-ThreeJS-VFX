// An atmospheric pass may draw the same skinned surface again above fog.
// Its second draw has distinct visibility but the same source vertices.
// If a caller ever moves a twin independently, restore independent buffers.
export function flightReader(renderer,camera,items,create){
  const first=new Map(),copies=[]
  const selected=items.filter(a=>{
    const m=a.material,u=m.uniforms
    if(!u?.uPose||!u.uSkin||!u.uPane||!u.uPaneWay||!m.fragmentShader.includes('inTheOpen()'))return true
    const base=first.get(u)
    if(!base){first.set(u,a);return true}
    if(a.geometry!==base.geometry||a.object.parent!==base.object.parent||
       !m.transparent||a.n!==base.n||a.count!==base.count||
       m.vertexShader!==base.material.vertexShader||m.fragmentShader!==base.material.fragmentShader||
       JSON.stringify(m.defines)!==JSON.stringify(base.material.defines))return true
    copies.push([a,base])
    return false
  })
  let gpu=create(renderer,camera,selected)
  if(!copies.length)return gpu
  for(const [a,base] of copies)a.offset=base.offset
  return {
    read(){
      for(const [a,base] of copies){
        if(!a.active||a.active<=base.active&&a.material.uniforms===base.material.uniforms&&
          a.object.matrixWorld.equals(base.object.matrixWorld))continue
        gpu.dispose()
        gpu=create(renderer,camera,items)
        copies.length=0
        break
      }
      return gpu.read()
    },
    dispose(){gpu.dispose()}
  }
}
