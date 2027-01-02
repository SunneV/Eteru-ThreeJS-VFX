// An empty EditableMesh reserves client memory even when it contains
// just one spark. Share one allocation per render pass, up to 19,999
// triangles. Keep each source's original vertex order inside the batch.
export function batches(plan){
  const groups=new Map(),layers=[]
  let first=0
  for(const item of plan.layers){
    const {a}=item,key=Number(a.solid)*2+Number(a.additive)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(item)
  }
  for(const entries of groups.values()){
    let parts=[],indices=0,vertices=0
    function flush(){
      const faces=new Uint16Array(indices)
      let k=0,at=0
      for(const row of parts){
        row.first=first+at
        for(const v of row.faces)faces[k++]=v+at
        at+=row.elements
      }
      const {solid,additive}=parts[0].a
      const names=[...new Set(parts.map(p=>p.a.name))]
      const name=names.length===1?names[0]:additive?'Light':solid?'Body':'Veil'
      const spec={name,vertices,triangles:faces.length/3,glow:additive,solid,
        instances:parts.reduce((sum,p)=>sum+p.chosen.length,0),
        originalVertices:[...new Set(parts.map(p=>p.a))].reduce((sum,a)=>sum+a.n*a.peak,0)}
      if(names.length>1)spec.sources=names
      layers.push({faces,spec})
      first+=vertices
      parts=[]
      indices=vertices=0
    }
    for(const row of entries){
      if(indices+row.faces.length>59997)flush()
      parts.push(row)
      indices+=row.faces.length
      vertices+=row.elements
    }
    flush()
  }
  return {layers,total:first}
}
