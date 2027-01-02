// Exactly one candidate per vertex. A collapse updates only its one-ring.
const before=(a,b)=>a.cost<b.cost||a.cost===b.cost&&a.id<b.id

export function queue(){
  const nodes=[]
  function move(i,node){
    nodes[i]=node
    node.slot=i
  }
  function restore(i,node){
    while(i>0){
      const parent=(i-1)>>1
      if(!before(node,nodes[parent]))break
      move(i,nodes[parent])
      i=parent
    }
    while(2*i+1<nodes.length){
      let next=2*i+1
      if(next+1<nodes.length&&before(nodes[next+1],nodes[next]))next++
      if(!before(nodes[next],node))break
      move(i,nodes[next])
      i=next
    }
    move(i,node)
  }
  function remove(node){
    const i=node.slot
    if(i<0)return
    node.slot=-1
    const last=nodes.pop()
    if(i<nodes.length)restore(i,last)
  }
  function update(node){
    if(node.cost===Infinity)remove(node)
    else restore(node.slot<0?nodes.length:node.slot,node)
  }
  return {update,remove,first:()=>nodes[0]}
}
