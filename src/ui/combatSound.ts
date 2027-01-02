import {createMix,places,sampleRate} from '../combat/mixer.js'
import {battleCues} from '../combat/space/sound.js'
import {duelCues} from '../combat/duelSound.js'

const breathe=()=>new Promise(done=>setTimeout(done))

// Decode each local recording once per Combat session. Only a speaker
// gesture starts fetching, and a shuffled take reuses the sample bank.
export function combatMixer(){
  const bank=new Map()
  async function load(ctx,fetchAsset,file,signal){
    if(bank.has(file))return
    const response=await fetchAsset('./assets/audio/'+file+'.mp3',{signal})
    if(!response.ok)throw Error('HTTP '+response.status)
    const decoded=await ctx.decodeAudioData(await response.arrayBuffer())
    const channels=Array.from({length:Math.min(2,decoded.numberOfChannels)},(_,i)=>decoded.getChannelData(i))
    bank.set(file,{channels,hz:decoded.sampleRate})
  }
  return (plan,skin)=>({
    async render(ctx,fetchAsset,signal){
      const space=plan.config.type==='space',folder=space?'space/':'combat/'
      const cues=space?battleCues(plan):duelCues(plan,skin)
      const files=[...new Set(cues.map(cue=>folder+cue.clip))]
      await Promise.all(files.map(file=>load(ctx,fetchAsset,file,signal)))
      const mix=createMix(plan.duration,places[space?'space':'field'],cues)
      // The fight keeps playing while it is mixed, a few voices per frame.
      for(const [i,cue] of cues.entries()){
        if(signal.aborted)return null
        mix.add(cue,bank.get(folder+cue.clip))
        if(i%8===7)await breathe()
      }
      const passes=mix.close()
      while(!passes.next().done)await breathe()
      const [left,right]=mix.channels
      const buffer=ctx.createBuffer(2,left.length,sampleRate)
      buffer.copyToChannel(left,0)
      buffer.copyToChannel(right,1)
      return buffer
    }
  })
}
