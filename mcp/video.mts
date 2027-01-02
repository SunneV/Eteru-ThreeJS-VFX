import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import * as api from '../src/api/index.js'
import {defaultState} from '../src/api/state.js'
import {limits} from './workspace.mjs'

const formats={landscape:[1920,1080,60],portrait:[1080,1920,60],wide720:[1280,720,30],vertical720:[720,1280,30]}
export const videoTool=combat=>({
  name:'vfx_video',title:'Render an MP4 clip',
  description:'Render an effect, composition, scene or Combat recipe to a silent H.264 MP4 using the installed FFmpeg. Use landscape or portrait at 60 fps, wide720 or vertical720 at 30 fps. Maximum 15 seconds per clip.',
  annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,properties:{
    ref:{anyOf:[{type:'string'},{type:'integer'}]},revision:{type:'string'},doc:{type:'object'},combat,
    settings:{type:'object'},format:{enum:Object.keys(formats),default:'landscape'},
    range:{type:'array',items:{type:'number',minimum:0},minItems:2,maxItems:2}
  }}
})

export function clipPlan(format='landscape',range,duration){
  if(typeof format!=='string'||!Object.hasOwn(formats,format))throw Error('Unknown video format')
  if(range===undefined)range=[0,duration]
  if(!Array.isArray(range)||range.length!==2||!range.every(Number.isFinite))throw Error('Expected [start,end] in seconds')
  const [a,b]=range,[width,height,fps]=formats[format]
  if(a<0||b<=a||b>duration+.00001||b-a>15.00001)throw Error('Choose a range within the take, at most 15 seconds')
  const count=Math.ceil((b-a)*fps-.000001)
  if(count<1)throw Error('Empty frame range')
  return {width,height,fps,times:Array.from({length:count},(_,i)=>a+i/fps)}
}

async function encode(renderer,request){
  const child=spawn('ffmpeg',['-hide_banner','-v','error','-f','image2pipe','-framerate',String(request.fps),
    '-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',
    '-movflags','frag_keyframe+empty_moov+default_base_moof','-f','mp4','pipe:1'],{windowsHide:true})
  const bytes=[]
  let total=0,error=''
  const closed=once(child,'close').catch(e=>{error=e.code==='ENOENT'?'Install FFmpeg with libx264 on PATH.':e.message;return [-1]})
  child.stdin.on('error',e=>{error||=e.message})
  child.stderr.on('data',chunk=>{if(error.length<500)error+=chunk.toString()})
  child.stdout.on('data',chunk=>{
    total+=chunk.length
    if(total>limits.file){error='MP4 exceeds the workspace file limit. Shorten the range.';child.kill()}
    else bytes.push(chunk)
  })
  try{
    await once(child,'spawn')
    await renderer.render({...request,writeJpeg:async bytes=>{
      if(error||child.stdin.destroyed)throw Error(error||'Encoder closed')
      const timer=setTimeout(()=>{
        error='Timed out writing a video frame'
        child.stdin.destroy(Error(error))
        child.kill()
      },30000)
      try{await new Promise<void>((ok,fail)=>child.stdin.write(bytes,e=>e?fail(e):ok()))}
      finally{clearTimeout(timer)}
    }})
    child.stdin.end()
    const [exit]=await closed
    if(exit!==0||!total||error)throw Error(error||'FFmpeg produced no clip')
    return Buffer.concat(bytes)
  }catch(e){
    child.kill()
    await closed
    throw Error(error||e.message)
  }
}

export function videoHandler({source,workspace,ctx,renderer}){
  return async args=>{
    if(args.combat&&(args.ref!==undefined||args.doc!==undefined||args.settings!==undefined))throw Error('Pass combat without a project or settings')
    const combat=args.combat?api.combatConfig(args.combat):null
    const {resolved:doc,state:settings}=combat?
      {resolved:{combat},state:{...defaultState(),style:'cinematic',mood:'studio'}}:
      await api.settings(await source(args),args.settings??{},ctx)
    const duration=combat?api.planCombat(combat).duration:settings.duration/(settings.rate*settings.energy)
    const {width,height,fps,times}=clipPlan(args.format,args.range,duration)
    const mp4=await encode(renderer(),{doc,settings,times,width,height,fps,transparent:false})
    const saved=await workspace.writeExport('clip-'+randomUUID(),[{name:'clip.mp4',data:mp4}])
    const data={...saved,width,height,fps,frames:times.length,seconds:times.length/fps,audio:false}
    return {text:JSON.stringify(data),data}
  }
}
