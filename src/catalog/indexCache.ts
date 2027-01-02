// Keep concurrent requests coalesced even if the bounded ready cache fills.
// A failed request never poisons future retries. Eviction uses both object
// count and an approximate number of rows or posting IDs held in memory.
export function indexCache<T>(maxFiles:number,maxUnits:number,units:(entry:T)=>number){
  const pending=new Map<string,Promise<T>>()
  const ready=new Map<string,{value:T,size:number}>()
  let used=0
  return (key:string,read:()=>Promise<T>):Promise<T>=>{
    const cached=ready.get(key)
    if(cached){
      ready.delete(key)
      ready.set(key,cached)
      return Promise.resolve(cached.value)
    }
    const running=pending.get(key)
    if(running)return running
    const request=Promise.resolve().then(read).then(value=>{
      const size=units(value)
      if(size<=maxUnits&&maxFiles>0){
        while(ready.size&&(ready.size>=maxFiles||used+size>maxUnits)){
          const [oldest,entry]=ready.entries().next().value!
          used-=entry.size
          ready.delete(oldest)
        }
        ready.set(key,{value,size})
        used+=size
      }
      return value
    }).finally(()=>pending.delete(key))
    pending.set(key,request)
    return request
  }
}
