// A posting contains deltas, not absolute row numbers. Single-token searches
// can stop at the end of the page. Intersections need an exact total but never
// need a full decompressed copy or writes to the shared cached posting lists.
export function postingWindow(lists:readonly number[][],offset:number,limit:number){
  const rows:number[]=[]
  if(!lists.length||lists.some(list=>!list.length))return {rows,total:0}
  const end=offset+limit
  if(lists.length===1){
    const first=lists[0],stop=Math.min(end,first.length)
    let row=0
    if(limit>0)for(let i=0;i<stop;i++){
      row+=first[i]
      if(i>=offset)rows.push(row)
    }
    return {rows,total:first.length}
  }

  const [shortest,...others]=[...lists].sort((a,b)=>a.length-b.length)
  const cursors=new Uint32Array(others.length)
  const positions=others.map(post=>post[0])
  let total=0,row=0
  next:for(const delta of shortest){
    row+=delta
    for(let i=0;i<others.length;i++){
      const post=others[i]
      let p=cursors[i],position=positions[i]
      while(position<row){
        if(++p>=post.length)break next
        position+=post[p]
      }
      cursors[i]=p
      positions[i]=position
      if(position!==row)continue next
    }
    if(total>=offset&&total<end)rows.push(row)
    total++
  }
  return {rows,total}
}
