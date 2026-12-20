// Frame the full motion, including launch, impact and any socket history.
// A stable camera avoids pumping during a dash or a rapid turn.
export function sceneFocus(spec,schedule,sample){
  const p=spec.doc?.render?.params??{}
  const points=[],refs=[spec.anchor,p.from,p.to].filter(ref=>typeof ref==='string'&&ref.includes('.'))
  for(let i=0;i<=8;i++){
    const u=spec.at[0]+(spec.at[1]-spec.at[0])*i/8
    const time=schedule.displayToSim(schedule.duration*u)
    for(const ref of refs){
      const pt=sample(ref,time)
      if(pt)points.push(pt)
    }
  }
  if(!points.length)points.push(spec.position)
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
  for(const pt of points){
    for(let i=0;i<3;i++){
      low[i]=Math.min(low[i],pt[i])
      high[i]=Math.max(high[i],pt[i])
    }
  }
  const aim=low.map((v,i)=>(v+high[i])/2)
  const extent=Math.max(1.6,...[p.radius,p.maxRadius,p.span*.6,p.size,p.blastRadius,p.haloRadius,p.height*.6,p.travel*.5]
    .filter(Number.isFinite))*spec.scale
  if(!spec.anchor&&!p.from&&!p.to)aim[1]+=Math.min(.6*extent,1.3*spec.scale)
  const reach=points.reduce((d,pt)=>Math.max(d,Math.hypot(pt[0]-aim[0],pt[1]-aim[1],pt[2]-aim[2])),0)
  const distance=Math.max(5.5,2.1*reach+3.1*extent)
  return {aim,eye:[aim[0]+.18*distance,aim[1]+.28*distance,aim[2]+distance],fov:48,roll:0}
}
