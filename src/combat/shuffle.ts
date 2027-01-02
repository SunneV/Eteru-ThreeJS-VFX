// A bag, not a series of independent rolls: each selected variant appears
// once per pass. Do not start a new pass on the attack that just finished.
export function attackBag(random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296){
  let pending=[],key=''
  return (entries,current)=>{
    if(!entries.length)return null
    const signature=entries.map(e=>e.id).join('|')
    if(!pending.length||key!==signature){
      key=signature
      pending=entries.slice()
      for(let i=pending.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1)),temp=pending[i]
        pending[i]=pending[j];pending[j]=temp
      }
    }
    const last=pending.length-1
    if(pending[last].id===current){
      if(last===0&&entries.length>1){
        pending=[]
        return entries.find(e=>e.id!==current)
      }
      const tmp=pending[last];pending[last]=pending[0];pending[0]=tmp
    }
    return pending.pop()
  }
}
