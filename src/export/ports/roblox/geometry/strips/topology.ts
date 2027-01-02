import {flareShape} from './flares.js'

// Select entire independent paths. A missing path is preferable to a
// triangle bridging the end of one stroke and the start of another.
export function studyStrips(a,lo){
  const {world:w,colors:c,strips}=a
  const peaks=strips.peaks??=new Float32Array(strips.ends.length)
  let start=0
  for(let id=0;id<peaks.length;id++){
    const end=strips.ends[id]
    let length=0,light=0,last=-1
    for(let i=start;i<end;i++){
      const k=lo+12*i+4
      if(!w[k+3]){last=-1;continue}
      const brightness=Math.max(c[k],c[k+1],c[k+2])*c[k+3]
      if(Number.isFinite(brightness))light+=Math.min(3,brightness)
      if(last>=0){
        const d=Math.hypot(w[k]-w[last],w[k+1]-w[last+1],w[k+2]-w[last+2])
        if(Number.isFinite(d))length+=d
      }
      last=k
    }
    const power=light/Math.max(1,end-start)
    peaks[id]=Math.max(peaks[id],Math.sqrt(length*power))
    start=end
  }
}

function sections({ends,peaks,flares},capacity){
  const paths=ends.map((end,i)=>{
    const start=i?ends[i-1]:0,n=end-start
    return {start,n,score:(peaks?.[i]??1)*Math.pow(n,.25),steps:0}
  })
  let remaining=capacity
  const ranked=paths.filter(p=>!flares?.has(p.start)).sort((a,b)=>b.score-a.score)
  let weight=0
  for(const path of ranked){
    const floor=Math.min(path.n,3)
    if(remaining<floor||!path.score&&weight)continue
    path.steps=floor
    remaining-=floor
    weight+=path.score
  }
  if(remaining&&weight){
    // Fill short paths first so longer curves can use the remaining detail.
    ranked.sort((a,b)=>(a.n-a.steps)*b.score-(b.n-b.steps)*a.score)
    for(const p of ranked){
      if(!p.steps||!p.score)continue
      const extra=Math.min(p.n-p.steps,remaining,Math.round(p.score*remaining/weight))
      p.steps+=extra
      remaining-=extra
      weight-=p.score
    }
  }
  return paths
}

// Every section is a closed diamond with the authored left and right edge
// plus two copies of the bright centre, separated later along the normal.
export function tubes(strips,limit){
  const vertices=[],indices=[],ends=[]
  const flares=[]
  let cost=0
  if(strips.flares)for(const [start,loop] of strips.flares){
    const shape=flareShape(loop)
    if(cost+shape.points.length>limit*.27)continue
    flares.push({shape,start})
    cost+=shape.points.length
  }
  for(const {start,n,steps} of sections(strips,Math.floor((limit-cost)/4))){
    if(steps<2)continue
    const base=vertices.length
    for(let i=0;i<steps;i++){
      const f=i/(steps-1),k=3*(start+Math.round((n-1)*f))
      const here=vertices.length
      vertices.push(k,k+1,k+2,k+1)
      if(!i)continue
      for(let j=0;j<4;j++){
        const a=here+j,b=here+(j+1)%4
        indices.push(a-4,b-4,a,a,b-4,b)
      }
    }
    const k=vertices.length-4
    indices.push(base,base+2,base+1,base,base+3,base+2,k,k+1,k+2,k,k+2,k+3)
    ends.push(vertices.length)
  }
  for(const row of flares){
    row.first=vertices.length
    for(const i of row.shape.indices)indices.push(i+row.first)
    for(const _ of row.shape.points)vertices.push(row.start*3+4)
  }
  return {vertices,indices,ends,flares:flares.length?flares:null}
}
