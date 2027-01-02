// Stateful only during chronological baking. The serialized clip remains
// random-access. Keep the same IDs until death, never join two different
// IDs across consecutive interpolated frames. Freshly retired slots remain
// completely transparent for one output frame before they are recycled.
export function occupants({n,ids,a},fallback=true){
  const choices=new Int32Array(n).fill(-1)
  const taken=new Uint8Array(a.count)
  const observed=new Uint8Array(a.count)
  for(const id of ids)observed[id]=1
  const free=new Uint32Array(n)
  function frame(alive){
    if(a.mode){
      for(let j=0;j<n;j++)choices[j]=alive(ids[j])?ids[j]:-1
      return choices
    }
    let total=0
    for(let slot=n-1;slot>=0;slot--){
      const i=choices[slot]
      if(i<0){free[total++]=slot;continue}
      if(alive(i))continue
      taken[i]=0
      choices[slot]=-1
    }
    for(let j=0;j<ids.length&&total;j++){
      const i=ids[j]
      if(taken[i]||!alive(i))continue
      choices[free[--total]]=i
      taken[i]=1
    }
    // Short flashes may fall between all discovery samples.
    if(fallback&&total&&ids.length<a.count)for(let i=0;i<a.count&&total;i++){
      if(observed[i]||taken[i]||!alive(i))continue
      taken[i]=1
      choices[free[--total]]=i
    }
    return choices
  }
  return {frame}
}


// Reuse a triangle or strip between non-overlapping beats. Never change
// ownership in two adjacent frames. Export is sequential, playback is not.
export function bindPool(a,ids,parts,live,fallback=true){
  const n=parts.reduce((sum,row)=>sum+row.chosen.length,0)
  const slots=occupants({a,ids,n},fallback)
  return ()=>{
    const now=slots.frame(live)
    let k=0
    for(const row of parts)for(let j=0;j<row.chosen.length;j++){
      const id=now[k++]
      row.chosen[j]=id<0?a.count:id
    }
  }
}

export function visibleSurface(a,i){
  if(i>=a.active)return false
  const k=4*(a.offset+a.n*i)
  const w=a.world
  let first=-1,lit=false,extent=false
  for(let j=k;j<k+4*a.n;j+=4)if(w[j+3]){
    if(a.colors[j+3]>.002)lit=true
    if(first<0)first=j
    else if(Math.abs(w[j]-w[first])+Math.abs(w[j+1]-w[first+1])+Math.abs(w[j+2]-w[first+2])>1e-6)extent=true
    if(lit&&extent)return true
  }
  return false
}
