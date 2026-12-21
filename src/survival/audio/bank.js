const root='./assets/audio/survival/'
export const ambience='forest_night'
const first=['select','wind_slash','impact_staff',ambience,'incant_chime','block']

function queue(files){
  const clips=[]
  for(const {file} of files){
    const match=/^([a-z_]+)_([1-9])\.ogg$/.exec(file)
    if(!match)continue
    const name=match[1],take=Number(match[2]),rank=first.indexOf(name)
    clips.push({name,file,order:take*(first.length+1)+(rank<0?first.length:rank)})
  }
  return clips.sort((a,b)=>a.order-b.order)
}

// Use the same manifest as the distributed game. Keep the download pool
// small and make the first take playable while alternates are decoding.
export async function loadBank(ctx,fetchAsset,signal,accept){
  async function get(name){
    const response=await fetchAsset(root+name,{signal})
    if(!response.ok)throw Error('HTTP '+response.status+' for '+name)
    return response
  }
  const response=await get('source.json')
  const clips=queue((await response.json()).files)
  let cursor=0,failed=0
  async function worker(){
    while(!signal.aborted&&cursor<clips.length){
      const {name,file}=clips[cursor++]
      let buffer
      try{
        const data=await (await get(file)).arrayBuffer()
        if(signal.aborted)return
        buffer=await ctx.decodeAudioData(data)
      }catch{
        // A missing take or unsupported codec must not disable the rest.
        failed++
        continue
      }
      if(!signal.aborted)accept(name,buffer)
    }
  }
  await Promise.all(Array.from({length:4},worker))
  if(failed&&!signal.aborted)console.warn('Survival audio unavailable clips:',failed)
}
