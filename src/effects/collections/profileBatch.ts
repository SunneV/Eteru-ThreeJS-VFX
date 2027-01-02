import * as T from 'three'

export const glslFloat=value=>Number(value).toFixed(4)
export const uniform=value=>({value})

// Consume six consecutive draws per instance. Plumes sample the interval
// midpoint, while empowerment ribbons start at the left endpoint.
export function profileSamples(count,random,bias){
  const jitter=new Float32Array(count*4),samples=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const offset=i*4
    jitter[offset]=random()
    jitter[offset+1]=random()
    jitter[offset+2]=random()
    jitter[offset+3]=random()
    samples[offset]=random()
    samples[offset+1]=random()
    samples[offset+2]=(i+bias)/count
    samples[offset+3]=i
  }
  return {jitter:[jitter,4],samples:[samples,4]}
}

export function mountProfile(group,geometry,material,name,order){
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=order
  mesh.name=name
  group.add(mesh)
}
