// Group event references in launch order. Consumers may then sort their
// own buckets by arrival without mutating the plan or copying its payloads.
export function byBeat(plan,events=plan.events){
  const buckets=plan.beats.map(()=>[])
  for(const event of events)buckets[event.beat].push(event)
  return buckets
}

export function byTarget(plan){
  const buckets=plan.enemies.map(()=>[])
  for(const event of plan.events)buckets[event.target].push(event)
  return buckets
}

// Upper bound on sorted contacts, retaining the final tie in the original order.
export function lastContact(hits,t){
  let low=0,high=hits.length
  while(low<high){
    const mid=(low+high)>>1
    if(hits[mid].contact<=t)low=mid+1
    else high=mid
  }
  return low-1
}
