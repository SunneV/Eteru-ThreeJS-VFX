import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,renameSync,unlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRenderer} from '../../mcp/render/browser.mjs'
import {diagnostic} from '../../mcp/diagnostics.mjs'
import {defaultState} from '../../src/api/state.js'
import {sampleRate} from '../../src/combat/space/sound.js'
import {prepare,reviewDir} from './prepare.mjs'
import {sequence,soundtrack} from './sequence.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const log=diagnostic('Space Combat')
const dir=reviewDir(),media=join(dir,'media')
const edit=sequence(prepare(dir))
const stem=join(media,'90000-reel'),work=stem+'.'+process.pid
const track=work+'.pcm',file=work+'.mp4'
const renderer=createRenderer({root,profiles:join(dir,'profiles'),log})
const settings={...defaultState(),style:'cinematic',mood:'studio'}

// Stream native 1080p samples with backpressure. No frame sequence on disk.
async function exportMovie(){
  const span=edit.duration
  const filter='fade=in:d=0.23,fade=out:st='+(span-.76)+':d=0.75'
  const child=spawn('ffmpeg',['-hide_banner','-v','error','-y','-threads','3',
    '-f','mjpeg','-framerate',String(edit.fps),'-i','pipe:0',
    '-f','f32le','-ar',String(sampleRate),'-ac','2','-i',track,
    '-vf',filter,'-pix_fmt','yuv420p','-preset','fast','-crf','15','-threads','6',
    '-c:v','libx264','-c:a','aac','-b:a','192k','-movflags','+faststart',
    '-metadata','title=Eteru VFX · Space Combat',file],{windowsHide:true,stdio:['pipe','ignore','pipe']})
  let reason='',frames=0
  child.stderr.on('data',bytes=>{reason=(reason+bytes).slice(-1800)})
  child.on('error',err=>{reason=err.message})
  child.stdin.on('error',err=>{reason=reason||err.message})
  const exit=new Promise(resolve=>child.once('close',resolve))
  try{
    for(const cut of edit.cuts){
      const times=Array.from({length:cut.count},(_,i)=>cut.start+i/edit.fps)
      await renderer.render({doc:{combat:cut.combat},settings,times,width:1920,height:1080,shutter:cut.shutter,
        transparent:false,writeJpeg:async bytes=>{
          if(!child.stdin.writable)throw Error(reason||'Encoder closed')
          if(!child.stdin.write(bytes))await once(child.stdin,'drain')
          frames++
        }})
      log('Recorded',cut.id,frames+'/'+edit.frames)
    }
    child.stdin.end()
    if(await exit!==0||frames!==edit.frames)throw Error(reason||'Incomplete recording')
  }catch(error){
    if(reason)throw Error(reason,{cause:error})
    throw error
  }finally{
    if(child.exitCode===null)child.kill()
    await exit
  }
}

try{
  const pcm=soundtrack(edit)
  writeFileSync(track,new Uint8Array(pcm.buffer))
  await exportMovie()
  renameSync(file,stem+'.mp4')
  log('Published',stem+'.mp4',edit.duration+' s')
}finally{
  await renderer.close()
  for(const temp of [track,file])if(existsSync(temp))unlinkSync(temp)
}
