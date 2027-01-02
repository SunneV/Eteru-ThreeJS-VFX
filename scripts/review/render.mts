import {spawnSync} from 'node:child_process'
import {copyFileSync,existsSync,readFileSync,renameSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {createRenderer} from '../../mcp/render/browser.mjs'
import {diagnostic} from '../../mcp/diagnostics.mjs'
import {planCombat,readCombat} from '../../src/api/index.js'
import {applyBarriers} from '../../src/combat/defenses.js'
import {applyGroupWard} from '../../src/combat/groupWard.js'
import {defaultState} from '../../src/api/state.js'
import {initialState} from '../../src/ui/editorSettings.js'
import {previewLink,variants} from './model.js'
import {printMix} from './sound.mjs'
import {prepare,publish,readStatus,reviewDir} from './prepare.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const log=diagnostic('Capture')
const extensions=['jpg','mp4','gif']
const list=value=>value?.split(',').map(s=>s.trim())

export function jobs(rows,options,baseline?){
  const ids=list(options.ids)?.map(Number)
  const modes=list(options.modes)
  for(const id of ids||[])if(!rows.some(r=>r.id===id))throw Error('Unknown preview '+id)
  for(const m of modes||[])if(m!=='before'&&!Object.hasOwn(variants,m))throw Error('Unknown mode '+m)
  if(modes?.includes('before')&&!baseline)throw Error('Set VFX_REVIEW_BEFORE to a reference checkout.')
  if(options.description&&ids?.length!==1)throw Error('Give one ID for a description.')
  const result=[]
  for(const row of rows){
    if(ids&&!ids.includes(row.id))continue
    for(const mode of row.modes){
      if(mode==='before'&&!baseline)continue
      if(!modes||modes.includes(mode))result.push({row,mode})
    }
  }
  if(!result.length)throw Error('No matching clips. Use default for a preset’s main mode.')
  return result
}

async function scene(row,mode,baseline){
  if(mode==='before'){
    const original=await import(pathToFileURL(join(baseline,'src/api/index.js')).href)
    const {state:settings}=await original.settings(await original.get(row.id),{})
    if(row.seed!=null)settings.seed=row.seed
    return {settings}
  }
  const params=new URLSearchParams(previewLink(row,mode))
  if(!row.query)return {settings:initialState(null,params,row.id,false)}
  const combat=readCombat(params)
  return {settings:{...defaultState(),style:'cinematic',mood:'studio'},doc:{combat}}
}

function encode(output,data,args,fps){
  const p=spawnSync('ffmpeg',['-hide_banner','-v','error','-y','-threads','3',
    '-f','mjpeg','-framerate',String(fps),'-i','pipe:0',...args,output],
    {windowsHide:true,input:data,maxBuffer:160000000})
  if(p.error||p.status)throw p.error||Error(p.stderr.toString())
}
// Keep the first published take so a revised fleet can be compared at the
// same seed. The GIF is the last file and marks a complete recording.
export function publishRecording(file,temp,before){
  const changed=existsSync(file+'.mp4')&&!readFileSync(file+'.mp4').equals(readFileSync(temp+'mp4'))
  if(changed&&before&&!existsSync(before+'.gif')&&extensions.every(ext=>existsSync(file+'.'+ext))){
    for(const ext of extensions)copyFileSync(file+'.'+ext,before+'.'+ext)
  }
  for(const ext of extensions)renameSync(temp+ext,file+'.'+ext)
  return changed
}

async function capture(renderer,source,file,poster,before){
  const {settings:s,doc}=source
  const plan=doc&&planCombat(doc.combat)
  const fleet=doc?.combat?.type==='space'
  const [width,height,fps]=fleet?[960,540,36]:[640,400,20]
  const seconds=plan?plan.duration:s.duration/(s.energy*s.rate)
  const count=Math.max(1,Math.round(seconds*fps))
  const still=!doc&&s.shieldMode==='still'
  const times=Array.from({length:still?1:count},(_,i)=>seconds*i/count)
  const bytes=[]
  await renderer.render({...source,times,width,height,transparent:false,writeJpeg:async b=>bytes.push(b)})
  if(bytes.length!==times.length)throw Error('Missing frames in '+file)
  const data=Buffer.concat(bytes),temp=file+'.'+process.pid+'.tmp.'
  const track=temp+'pcm'
  try{
    // A barrier that cracks or breaks has to be heard as well as seen.
    const heard=plan&&(fleet?plan:applyBarriers(applyGroupWard(plan)))
    const audio=plan?printMix(heard,track,doc.combat.skin):[]
    const loop=still?['-vf','loop=loop='+count+':size=1:start=0','-frames:v',String(count)]:[]
    encode(temp+'mp4',data,[...audio,...loop,'-pix_fmt','yuv420p','-preset','veryfast','-crf','15',
      '-c:v','libx264','-threads','4','-movflags','+faststart'],fps)
  }finally{if(existsSync(track))unlinkSync(track)}
  const palette=(fleet?'fps=18,':'')+'scale=416:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff:max_colors=192[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle'
  encode(temp+'gif',data,['-filter_complex',palette,'-loop','0'],fps)
  const index=poster===undefined?Math.floor(times.length*.425):Math.round(poster*count/seconds)
  writeFileSync(temp+'jpg',bytes[Math.min(bytes.length-1,index)])
  return publishRecording(file,temp,fleet?before:null)
}

export function revised(dir,id,description,at=Date.now()){
  const state=readStatus(dir)
  if(description)state.descriptions[id]=description
  state.reviewAt={...state.reviewAt,[id]:at}
  publish(dir,'status.json',state)
}

async function run(){
  const {values}=parseArgs({options:{ids:{type:'string'},modes:{type:'string'},
    refresh:{type:'boolean'},description:{type:'string'}}})
  const dir=reviewDir(),rows=prepare(dir)
  const before=process.env.VFX_REVIEW_BEFORE&&resolve(process.env.VFX_REVIEW_BEFORE)
  if(before&&before===resolve(root))throw Error('Use an independent checkout for the reference.')
  const work=jobs(rows,values,before)
  const renderers=new Map()
  try{
    for(const {row,mode} of work){
      const file=join(dir,'media',row.id+'-'+mode)
      const reference=mode==='before'
      const exists=existsSync(file+'.gif')
      if(exists&&(reference||!values.refresh))continue
      const origin=reference?before:root
      if(!renderers.has(origin))renderers.set(origin,createRenderer({root:origin,profiles:join(dir,'profiles'),log}))
      const source=await scene(row,mode,before)
      const poster=row.id===4412&&!reference?row.seconds*.73:row.poster
      const original=mode==='default'?join(dir,'media',row.id+'-before'):null
      const changed=await capture(renderers.get(origin),source,file,poster,original)
      if(changed)revised(dir,row.id,values.description)
      else if(!reference&&values.description){
        const status=readStatus(dir)
        status.descriptions[row.id]=values.description
        publish(dir,'status.json',status)
      }
      log('Published',row.id,mode,changed?'· review reopened':'')
    }
  }finally{for(const r of renderers.values())await r.close()}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await run()
