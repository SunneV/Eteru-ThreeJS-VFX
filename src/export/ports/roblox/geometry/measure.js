// Give pixels no role in LOD. Rank actual source instances by their visible
// extent and material coverage over the take, including short impact poses.
export function survey(items){
  for(const a of items){
    const {world:w,colors:c,n,offset,active}=a
    a.peak=Math.max(a.peak??0,active)
    for(let i=0;i<active;i++){
      const lo=4*(offset+i*n),hi=lo+4*n
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity,coverage=0
      for(let j=lo;j<hi;j+=4){
        if(!w[j+3]||!Number.isFinite(w[j]+w[j+1]+w[j+2]))continue
        x=Math.min(x,w[j]);y=Math.min(y,w[j+1]);z=Math.min(z,w[j+2])
        X=Math.max(X,w[j]);Y=Math.max(Y,w[j+1]);Z=Math.max(Z,w[j+2])
        if(c[j+3]>.0001)coverage+=Math.min(1,c[j+3])
      }
      if(!coverage)continue
      const extent=Math.hypot(X-x,Y-y,Z-z)
      if(!Number.isFinite(extent))continue
      const score=Math.max(.00001,extent)*Math.pow(coverage/n,.25)
      a.weight[i]=Math.max(a.weight[i],score)
      a.radius[i]=Math.max(a.radius[i],extent)
      if(score>(a.best??0)){
        a.best=score
        a.reference=w.slice(lo,hi)
        a.tint=c.slice(lo,hi)
      }
    }
  }
}

function ranks(a){
  const pool=[]
  for(let i=0;i<a.peak;i++)if(a.weight[i]>0)pool.push(i)
  // Keep the entire field in source order when the capacity allows it.
  // Reserve some weight for small satellites, sparks and distant pieces.
  pool.sort((i,j)=>a.weight[j]-a.weight[i]||i-j)
  return pool
}

export function budgets(items,limit){
  const rows=[]
  for(const a of items){
    a.pool=ranks(a)
    if(!a.pool.length)continue
    a.unit=a.primitives?a.primitives*6:a.quad&&a.count>1?6:a.n
    const lights=a.quad&&a.count>1
    const cap=a.pool.length<=96?a.pool.length:12
    a.cores=lights?a.pool.slice(0,cap).filter(i=>a.weight[i]>.09*a.best).length:0
    a.cost=a.pool.length*a.unit+a.cores*26
    const strength=Math.sqrt(a.best)
    const shape=a.solid?3.5:a.quad?.76:1
    a.importance=strength*shape*a.cost**.57
    rows.push(a)
  }
  let remaining=limit,weight=rows.reduce((n,a)=>n+a.importance,0)
  rows.sort((a,b)=>a.cost/a.importance-b.cost/b.importance)
  for(const a of rows){
    a.budget=Math.min(a.cost,Math.max(0,Math.round(a.importance/weight*remaining)))
    remaining-=a.budget
    weight-=a.importance
  }
  return rows
}
