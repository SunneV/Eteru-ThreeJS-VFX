// Stable spatial coverage for a dense canopy or fragmented repeated detail.
// Keep the original ranking when the layer is small or would be expensive.
export function spread(ids,count,centers,weights?){
  if(count<2||ids.length<=count||weights&&ids.length<Math.max(64,count*1.35)||!centers||ids.length*count>12e6)return ids.slice(0,count)
  const valid=ids.filter(i=>Number.isFinite(centers[3*i]+centers[3*i+1]+centers[3*i+2]))
  if(valid.length<count)return ids.slice(0,count)
  const d=new Float64Array(centers.length/3).fill(Infinity)
  const quality=new Float32Array(d.length)
  const peak=weights?Math.max(1e-6,weights[valid[0]]):1
  for(const i of valid)quality[i]=weights?.08+.92*Math.min(1,weights[i]/peak):1
  let next=valid[0]
  const kept=[]
  while(kept.length<count){
    const j=next*3,x=centers[j],y=centers[j+1],z=centers[j+2]
    kept.push(next)
    d[next]=-1
    let best=-1
    for(const i of valid){
      if(d[i]<0)continue
      const k=3*i,u=centers[k]-x,v=centers[k+1]-y,w=centers[k+2]-z
      d[i]=Math.min(d[i],u*u+v*v+w*w)
      const score=d[i]*quality[i]
      if(score>best){best=score;next=i}
    }
  }
  return kept
}
