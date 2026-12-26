import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {battleCues,mixBattle,sampleRate} from '../../src/combat/space/sound.js'

const bank=new Map()
function load(id){
  const file=fileURLToPath(new URL('../../assets/audio/space/'+id+'.mp3',import.meta.url))
  const r=spawnSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar',String(sampleRate),'-f','f32le','pipe:1'],
    {windowsHide:true,maxBuffer:1600000})
  if(r.error||r.status)throw r.error||Error(r.stderr.toString())
  const {buffer,byteOffset,byteLength}=r.stdout
  bank.set(id,{samples:new Float32Array(buffer,byteOffset,byteLength/4),hz:sampleRate})
}

export function stereo(plan){
  const cues=battleCues(plan)
  for(const {id} of cues)if(!bank.has(id))load(id)
  return mixBattle(cues,bank,plan.duration)
}

export function printMix(plan,file){
  const [left,right]=stereo(plan)
  const pcm=new Float32Array(left.length*2)
  for(let i=0;i<left.length;i++){pcm[2*i]=left[i];pcm[2*i+1]=right[i]}
  writeFileSync(file,pcm)
  return ['-f','f32le','-ar',String(sampleRate),'-ac','2','-i',file,'-c:a','aac','-b:a','160k']
}
