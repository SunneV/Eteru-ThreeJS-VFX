import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {mixCues,places,sampleRate} from '../../src/combat/mixer.js'
import {battleCues} from '../../src/combat/space/sound.js'
import {duelCues} from '../../src/combat/duelSound.js'

const banks={space:new Map(),combat:new Map()}
function load(folder,clip){
  const file=fileURLToPath(new URL('../../assets/audio/'+folder+'/'+clip+'.mp3',import.meta.url))
  const r=spawnSync('ffmpeg',['-v','error','-i',file,'-ac','2','-ar',String(sampleRate),'-f','f32le','pipe:1'],
    {windowsHide:true,maxBuffer:6400000})
  if(r.error||r.status)throw r.error||Error(r.stderr.toString())
  const pcm=new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset,r.stdout.byteOffset+r.stdout.byteLength))
  const channels=[0,1].map(k=>Float32Array.from({length:pcm.length/2},(_,i)=>pcm[2*i+k]))
  banks[folder].set(clip,{channels,hz:sampleRate})
}

export function stereo(plan,skin='fire'){
  const space=plan.config.type==='space',folder=space?'space':'combat'
  const cues=space?battleCues(plan):duelCues(plan,skin)
  for(const {clip} of cues)if(!banks[folder].has(clip))load(folder,clip)
  return mixCues(cues,banks[folder],plan.duration,places[space?'space':'field'])
}

export function printMix(plan,file,skin){
  const [left,right]=stereo(plan,skin)
  const pcm=new Float32Array(left.length*2)
  for(let i=0;i<left.length;i++){pcm[2*i]=left[i];pcm[2*i+1]=right[i]}
  writeFileSync(file,pcm)
  return ['-f','f32le','-ar',String(sampleRate),'-ac','2','-i',file,'-c:a','aac','-b:a','160k']
}
