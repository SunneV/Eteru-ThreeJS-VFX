import {studySail} from './flight/sails.js'
import {beamOrder} from './duel/beams.js'
import {studyStrips} from './strips/topology.js'
import {lightTrack} from './lights/track.js'

// Give pixels no role in LOD. Rank actual source instances by their visible
// extent and material coverage over the take, including short impact poses.
export function survey(items){
  for(const a of items){
    const {world:w,colors:c,n,offset,active}=a
    a.peak=Math.max(a.peak??0,active)
    const lights=a.quad&&a.count>1&&n===9
    if(lights)a.track??=lightTrack(a.count,a.mode==='streak')
    if(!lights&&a.count>=64&&!a.centers)a.centers=new Float32Array(3*a.count).fill(NaN)
    a.track?.begin()
    let live=0
    for(let i=0;i<active;i++){
      const lo=4*(offset+i*n),hi=lo+4*n
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity,coverage=0,energy=0
      for(let j=lo;j<hi;j+=4){
        if(!w[j+3]||!Number.isFinite(w[j]+w[j+1]+w[j+2]))continue
        x=Math.min(x,w[j]);y=Math.min(y,w[j+1]);z=Math.min(z,w[j+2])
        X=Math.max(X,w[j]);Y=Math.max(Y,w[j+1]);Z=Math.max(Z,w[j+2])
        if(c[j+3]>.0001){
          coverage+=Math.min(1,c[j+3])
          if(lights){
            const power=Math.max(a.additive?0:.32,c[j],c[j+1],c[j+2])*c[j+3]
            if(Number.isFinite(power))energy=Math.max(energy,power)
          }
        }
      }
      if(!coverage)continue
      live++
      studySail(a,i,lo)
      if(a.strips)studyStrips(a,lo)
      const extent=Math.hypot(X-x,Y-y,Z-z)
      if(!Number.isFinite(extent))continue
      const score=Math.max(.00001,extent)*Math.pow(coverage/n,.25)
      a.track?.add(i,extent,energy,(x+X)*.5,(y+Y)*.5,(z+Z)*.5)
      if(a.centers&&score>a.weight[i]){
        a.centers[3*i]=(x+X)*.5
        a.centers[3*i+1]=(y+Y)*.5
        a.centers[3*i+2]=(z+Z)*.5
      }
      a.weight[i]=Math.max(a.weight[i],score)
      a.radius[i]=Math.max(a.radius[i],extent)
      if(score>(a.best??0)){
        a.best=score
        a.reference=w.slice(lo,hi)
        a.tint=c.slice(lo,hi)
      }
    }
    a.occupancy=Math.max(a.occupancy??0,live)
    a.track?.finish()
  }
}

function ranks(a){
  const pool=[]
  for(let i=0;i<a.peak;i++)if(a.weight[i]>0)pool.push(i)
  // Keep the entire field in source order when the capacity allows it.
  // Reserve some weight for small satellites, sparks and distant pieces.
  pool.sort((i,j)=>a.weight[j]-a.weight[i]||i-j)
  return beamOrder(a,pool)
}

export function budgets(items,limit){
  const rows=[]
  const glyphs=items.some(a=>a.best&&a.mode==='max')
  const sparks=items.some(a=>a.best&&a.mode==='streak')
  for(const a of items){
    a.pool=ranks(a)
    if(!a.pool.length)continue
    a.unit=a.primitives?a.primitives*6:a.quad&&a.count>1?6:a.strips?a.n/3*4:a.n
    const lights=a.quad&&a.count>1
    const cap=a.pool.length<=96?a.pool.length:12
    a.cores=lights?a.pool.slice(0,cap).filter(i=>a.weight[i]>.09*a.best).length:0
    a.cost=a.pool.length*a.unit+a.cores*26
    const strength=Math.sqrt(a.best)
    const shape=a.fade?1.18:a.solid?3.5:a.quad?.76:1
    // A trail may follow every element in a field. Give the primary
    // lettering and emitter heads priority over redundant tails.
    const wakes=a.strips&&a.count>=96
    const weight=wakes?(glyphs?.16:sparks?.31:1):1
    a.importance=strength*shape*a.cost**.57*weight*(a.volume?.importance??1)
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
