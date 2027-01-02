// Work that takes long and comes out the same for every copy of an effect: a
// flight does not change with the level of detail. Whoever needs a result
// borrows it and gives it back. `clear` frees what the card holds once nobody
// uses it any more, and the last few results wait for the next one.
export function shelf<Item>(most:number,clear:(item:Item)=>void=()=>{}){
  const held=new Map()
  return {
    borrow(key,make){
      const one=held.get(key)??{value:make(),users:0}
      one.users++
      held.delete(key);held.set(key,one)
      for(const [k,{users}] of held)if(held.size>most&&!users)held.delete(k)
      return one.value
    },
    giveBack(key){
      const one=held.get(key)
      if(one&&one.users&&!--one.users)clear(one.value)
    }
  }
}
