// Offline production step. The editor only plays local files.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {parseEnv} from 'node:util'
import {join} from 'node:path'

const [secretPath,arena,out,...ids]=process.argv.slice(2)
if(arena!=='space'&&arena!=='combat')throw Error('Use <private .env path> <space|combat> <output folder> <effect ids...>')
const {engine,effects}=JSON.parse(await readFile(new URL('../assets/audio/'+arena+'/source.json',import.meta.url),'utf8'))
if(!ids.length||ids.some(id=>!effects.some(row=>row.id===id)))throw Error('Use effect ids of the '+arena+' manifest')
const key=parseEnv(await readFile(secretPath,'utf8')).ELEVENLABS_API_KEY
if(!key)throw Error('Missing ElevenLabs credential')
await mkdir(out,{recursive:true})
for(const id of new Set(ids)){
  const {duration,prompt}=effects.find(row=>row.id===id)
  const file=join(out,id+'.mp3')
  if(await readFile(file).catch(()=>null))continue
  const response=await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',{
    method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},
    redirect:'error',signal:AbortSignal.timeout(90000),
    body:JSON.stringify({model_id:engine,text:prompt,duration_seconds:duration,prompt_influence:.44})
  })
  if(!response.ok||!response.headers.get('content-type')?.startsWith('audio/')){
    const error=await response.json().catch(()=>({}))
    const status=error.detail?.status
    throw Error('SFX '+id+' HTTP '+response.status+(/^[a-z_]{1,60}$/.test(status)?' '+status:''))
  }
  const bytes=new Uint8Array(await response.arrayBuffer())
  if(bytes.length<3000)throw Error('Incomplete clip '+id)
  await writeFile(file,bytes,{flag:'wx'})
  console.log(id,bytes.length,'bytes',response.headers.get('character-cost')??'unknown','credits')
}
