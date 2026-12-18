// Frame the full motion, including launch, impact and any socket history.
// A stable camera avoids pumping during a dash or a rapid turn.
export function sceneFocus(spec,schedule,sample){
  const p=spec.doc?.render?.params??{}
  const points=[]
  for(let i=0;i<=8;i++){
    const u=spec.at[0]+(spec.at[1]-spec.at[0])*i/8
    const time=schedule.displayToSim(schedule.duration*u)
    for(const ref of [spec.anchor,p.from,p.to]){
      if(typeof ref!=='string'||!ref.includes('.'))continue
      const pt=sample(ref,time)
      if(pt)points.push(pt)
    }
  }
  if(!points.length)points.push(spec.position)
  const low=[0,1,2].map(i=>Math.min(...points.map(pt=>pt[i])))
  const high=[0,1,2].map(i=>Math.max(...points.map(pt=>pt[i])))
  const aim=low.map((v,i)=>(v+high[i])/2)
  const extent=Math.max(1.6,...[p.radius,p.maxRadius,p.span*.6,p.size,p.blastRadius,p.haloRadius,p.height*.6,p.travel*.5]
    .filter(Number.isFinite))*spec.scale
  if(!spec.anchor&&!p.from&&!p.to)aim[1]+=Math.min(.6*extent,1.3*spec.scale)
  const reach=points.reduce((d,pt)=>Math.max(d,Math.hypot(...pt.map((v,i)=>v-aim[i]))),0)
  const distance=Math.max(5.5,2.1*reach+3.1*extent)
  return {aim,eye:[aim[0]+.18*distance,aim[1]+.28*distance,aim[2]+distance],fov:48,roll:0}
}
