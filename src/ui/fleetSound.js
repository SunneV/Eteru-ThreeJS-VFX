import {battleCues,mixBattle,sampleRate} from '../combat/space/sound.js'

// Decode each local recording once per Combat session. Only a speaker
// gesture starts fetching, and a shuffled take reuses the sample bank.
export function fleetMixer(){
  const bank=new Map()
  async function clip(ctx,fetchAsset,id,signal){
    if(bank.has(id))return
    const response=await fetchAsset('./assets/audio/space/'+id+'.mp3',{signal})
    if(!response.ok)throw Error('HTTP '+response.status)
    const decoded=await ctx.decodeAudioData(await response.arrayBuffer())
    const samples=decoded.getChannelData(0).slice()
    if(decoded.numberOfChannels>1){
      const other=decoded.getChannelData(1)
      for(let i=0;i<samples.length;i++)samples[i]=(samples[i]+other[i])*.5
    }
    bank.set(id,{samples,hz:decoded.sampleRate})
  }
  return plan=>({
    async render(ctx,fetchAsset,signal){
      const cues=battleCues(plan)
      const ids=[...new Set(cues.map(cue=>cue.id))]
      await Promise.all(ids.map(id=>clip(ctx,fetchAsset,id,signal)))
      if(signal.aborted)return null
      const [left,right]=mixBattle(cues,bank,plan.duration)
      const buffer=ctx.createBuffer(2,left.length,sampleRate)
      buffer.copyToChannel(left,0)
      buffer.copyToChannel(right,1)
      return buffer
    }
  })
}
