import {readFile,readdir} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {deflateRawSync,gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {zip} from '../src/export/archive.js'
import {placeholder,renderModule} from '../src/export/module.js'
import {formNames} from '../src/core/forms.js'

export const root=fileURLToPath(new URL('../',import.meta.url))
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'))
if(!/^\d{4}\.\d{2}\.\d+$/.test(pkg.version))throw Error('Use YYYY.MM.version in package.json')
export const release='Eteru-VFX-'+pkg.version
const directories=['src','styles','assets','scenes','docs','examples','vendor','scripts','tests','mcp','tools','docker']
const projectNotices=['LICENSE','NOTICE','THIRD_PARTY.md']
const vendorNotices=['three','bree-serif','nunito','nixie-fx','watercolor-plants'].map(name=>'vendor/'+name+'.LICENSE.txt')
const readmeLogos=['docs/media/eteru-on-light.svg','docs/media/eteru-on-dark.svg']
const baseFiles=['index.html','README.md','package.json','package-lock.json','tsconfig.json','tsconfig.strict.json','ids.lock.json','run.bat',
  'run.sh','deploy.bat','compose.yaml','Dockerfile','.dockerignore','.gitignore','ratchet.json',...projectNotices,...readmeLogos]

export async function noticeText(effect=false){
  const files=effect?['NOTICE','LICENSE','vendor/three.LICENSE.txt']:[...projectNotices,...vendorNotices,'assets/flags/LICENSE']
  const sections=await Promise.all(files.map(async file=>file+'\n\n'+await readFile(path.join(root,file),'utf8')))
  return sections.join('\n\n')
}
// Apply one rule to the ZIP and dev server. A build may run while the
// compiler is atomically replacing a module or while a local tool is active.
function publicEntry(name:string){
  return !!name&&!name.startsWith('.')&&!/[\\:\0]/.test(name)&&
    !/^(?:node_modules|target)$/i.test(name)&&
    !/(?:~|\.(?:tmp|pem|key|env|p12|pfx)|token[^/]*\.(?:lock|json))$/i.test(name)
}
export const publicPath=(name:string)=>baseFiles.includes(name)||
  directories.some(dir=>name.startsWith(dir+'/'))&&name.split('/').every(publicEntry)

async function collect(directory:string):Promise<string[]>{
  // An extracted ZIP has no entries for empty optional folders.
  const entries=await readdir(path.join(root,directory),{withFileTypes:true}).catch(error=>{
    if(error.code==='ENOENT'&&['docs','examples','scenes','tests'].includes(directory))return []
    throw error
  })
  const paths=[]
  for(const entry of entries){
    if(!publicEntry(entry.name))continue
    const name=directory+'/'+entry.name
    // Golden fingerprints (about 2 MB) are a repository check, not part of the
    // offline source archive embedded in dist/index.html.
    if(name==='docs/media'||name==='tests/golden')continue
    if(entry.isDirectory())paths.push(...await collect(name))
    if(entry.isFile())paths.push(name)
  }
  return paths
}

export async function makeArchive(){
  const files=(await Promise.all(directories.map(collect))).flat().concat(baseFiles).sort()
  // Keep the output sorted even when files finish out of order. An unbounded
  // Promise.all over sources, compiled modules and media exceeds Windows' FD limit.
  const entries=new Array<{name:string,data:Buffer,compressed:Buffer}>(files.length)
  let next=0
  async function pack(){
    while(next<files.length){
      const index=next++,file=files[index]
      const data=await readFile(path.join(root,file))
      entries[index]={name:release+'/'+file,data,compressed:deflateRawSync(data,{level:9})}
    }
  }
  await Promise.all(Array.from({length:Math.min(files.length,24)},pack))
  return Buffer.from(await zip(entries).arrayBuffer())
}

const packRuntimeImports={
  vault:"./src/packs/vault/runtime.js",spirit:"./src/packs/spirit/runtime.js",
  biome:"./src/packs/biome/runtime.js",frontier:"./src/packs/frontier/runtime.js",
  celestia:"./src/packs/celestia/runtime.js",mythos:"./src/packs/mythos/runtime.js",
  gesture:"./src/packs/gesture/runtime.js",grimoire:"./src/packs/grimoire/runtime.js",
  curse:"./src/packs/curse/runtime.js",pyre:"./src/packs/pyre/runtime.js",
  prism:"./src/packs/prism/runtime.js",breath:"./src/packs/breath/runtime.js",
  tempest:"./src/packs/tempest/runtime.js",psyche:"./src/packs/psyche/runtime.js",
  umbra:"./src/packs/umbra/runtime.js",ritual:"./src/packs/ritual/runtime.js",
  duel:"./src/packs/duel/runtime.js",babylon:"./src/packs/babylon/runtime.js",
  bastion:"./src/packs/bastion/runtime.js",tide:"./src/packs/tide/runtime.js",
  judgment:"./src/packs/judgment/runtime.js",bolide:"./src/packs/bolide/runtime.js",
  siege:"./src/packs/siege/runtime.js",conflux:"./src/packs/conflux/runtime.js",
  fracture:"./src/packs/fracture/runtime.js",aureole:"./src/packs/aureole/runtime.js",
  current:"./src/packs/current/runtime.js",breaker:"./src/packs/current/runtime.js",
  kiln:"./src/packs/kiln/runtime.js",electric:"./src/packs/electric/runtime.js",
  atelier:"./src/packs/atelier/runtime.js",
  legends:"./src/packs/legends/runtime.js",atlas:"./src/packs/atlas/runtime.js",
  ultimates:"./src/packs/ultimates/runtime.js",grove:"./src/packs/grove/runtime.js",
  archmage:"./src/packs/archmage/runtime.js",
  wonder:"./src/packs/wonders/runtime.js",gift:"./src/packs/wonders/runtime.js",midnight:"./src/packs/wonders/runtime.js",
  wish:"./src/packs/wonders/runtime.js",yearfire:"./src/packs/wonders/runtime.js",firewords:"./src/packs/wonders/runtime.js",
  countryflag:"./src/packs/flags/runtime.js",dragon:"./src/packs/dragons/runtime.js",
  refraction:"./src/packs/refraction/runtime.js",
  butterflies:"./src/packs/butterflies/runtime.js",
  insects:"./src/packs/insects/runtime.js",
  meadow:"./src/packs/meadow/runtime.js",
  spacefield:"./src/packs/space/runtime.js",spaceweapon:"./src/packs/space/runtime.js"
}
const collectionRuntimeSpecs={
  volley:`import {volley} from './src/effects/collections/volley.js'
import {volleyCamera} from './src/effects/ballistics/camera.js'
import {drawVolley} from './src/effects/ballistics/combat.js'
import {volleyPick} from './src/effects/ballistics/pick.js'
const rt_volley=definePackRuntime({key:'volley',kinds:[defineRuntime({kind:'volley',render:volley,flat:drawVolley,pick:volleyPick,camera:volleyCamera})]})`,
  plumes:`import {plumes} from './src/effects/collections/plumes.js'
import {drawNature} from './src/engine/flat/nature.js'
const rt_plumes=definePackRuntime({key:'plumes',kinds:[defineRuntime({kind:'plumes',render:plumes,look:{light:2},flat:drawNature,camera:{rig:'smoke',calm:true,slope:1}})]})`,
  cataclysm:`import {cataclysm} from './src/effects/collections/cataclysm.js'
const rt_cataclysm=definePackRuntime({key:'cataclysm',kinds:[defineRuntime({kind:'cataclysm',render:cataclysm,look:{light:19},camera:{rig:'blast',shot:'rise'}})]})`,
  elemental:`import {elemental} from './src/effects/collections/elemental.js'
const rt_elemental=definePackRuntime({key:'elemental',kinds:[defineRuntime({kind:'elemental',render:elemental,camera:{rig:'elemental'},loopRestart:true})]})`,
  blade:`import {blade} from './src/effects/collections/blade.js'
import {drawBlade} from './src/effects/ballistics/combat.js'
const rt_blade=definePackRuntime({key:'blade',kinds:[defineRuntime({kind:'blade',render:blade,flat:drawBlade,camera:{rig:'edge',shot:'track'}})]})`,
  tracks:`import {tracks} from './src/effects/collections/tracks.js'
import {drawNature} from './src/engine/flat/nature.js'
const rt_tracks=definePackRuntime({key:'tracks',kinds:[defineRuntime({kind:'tracks',render:tracks,look:{close:true,light:2.5},flat:drawNature,camera:{rig:'trail',calm:true},loopRestart:true})]})`,
  rift:`import {rift} from './src/effects/collections/rift.js'
import {riftFlat} from './src/engine/flat/portal.js'
const rt_rift=definePackRuntime({key:'rift',kinds:[defineRuntime({kind:'rift',render:rift,look:{light:13},flat:riftFlat,camera:{rig:'portal'}})]})`,
  empower:`import {empower} from './src/effects/collections/empower.js'
const rt_empower=definePackRuntime({key:'empower',kinds:[defineRuntime({kind:'empower',render:empower,camera:{rig:'aura'}})]})`
}
const templateCache=new Map()

// Link either a minimal per-component renderer graph (`kinds` list) or the
// complete renderer graph (`kinds = null`). Three.js remains a peer import.
export async function makeTemplate(kinds=null){
  const list=Array.isArray(kinds)&&kinds.length?[...new Set(kinds.map(k=>String(k||'').trim()).filter(Boolean))].sort():null
  const cacheKey=list?list.join(','):'*'
  if(templateCache.has(cacheKey))return templateCache.get(cacheKey)

  let runtimeSetup
  let needActors=false,needStage=false
  if(!list){
    runtimeSetup=["import './src/runtime.js'"]
    needActors=true;needStage=true
  }else{
    const imports=["import './src/kinds.js'","import {definePackRuntime,defineRuntime,registerForm,registerRuntime} from './src/core/registry.js'"]
    const regNames=[]
    const seenPackFiles=new Set()
    let needClassic=false,needBlocks=false
    const formSetup=[]
    for(const k of list){
      if(k==='__actors__'){needActors=true;continue}
      if(k==='__stage__'){needStage=true;continue}
      if(k.startsWith('blk-')){needBlocks=true;continue}
      if(k.startsWith('form:')){
        const name=k.slice(5)
        if(!formNames.includes(name))throw Error('Unknown form '+name)
        imports.push(`import form_${name} from './src/effects/forms/${name}.js'`)
        formSetup.push(`registerForm('${name}',form_${name})`)
        continue
      }
      if(Object.hasOwn(packRuntimeImports,k)){
        const file=packRuntimeImports[k]
        if(!seenPackFiles.has(file)){
          seenPackFiles.add(file)
          const varName='pk_'+seenPackFiles.size
          if(k==='current'||k==='breaker'){
            imports.push(`import ${varName},{breaker as ${varName}_b} from '${file}'`)
            regNames.push(varName,varName+'_b')
          }else{
            imports.push(`import ${varName} from '${file}'`)
            regNames.push(varName)
          }
        }
      }else if(Object.hasOwn(collectionRuntimeSpecs,k)){
        imports.push(collectionRuntimeSpecs[k])
        regNames.push('rt_'+k)
      }else{
        needClassic=true
      }
    }
    if(needBlocks)imports.push("import './src/blocks/runtime.js'")
    if(needClassic){
      imports.push("import rt_classic from './src/effects/classic/runtime.js'")
      regNames.push('rt_classic')
    }else{
      imports.push("import {atmosphere,supportsAtmosphere} from './src/effects/cinema/atmosphere.js'")
      imports.push("import {transport} from './src/effects/cinema/transport.js'")
      imports.push("const rt_shared=definePackRuntime({key:'*',kinds:[],layers:[{key:'transport',build:transport},{key:'volume',build:atmosphere,main:true,supports:supportsAtmosphere}]})")
      regNames.push('rt_shared')
    }
    runtimeSetup=[...imports,...formSetup,`registerRuntime(${regNames.join(',')})`]
  }

  const runtimeMods=[
    "import {createVFX} from './src/engine/engine.js'",
    "import {createComposition} from './src/core/compose.js'",
    "import {compileScene,instantiateScene} from './src/core/scene.js'",
    ...(needActors?["import {createActor,actorSolver} from './src/actors/index.js'"]:[]),
    ...(needStage?["import {createStage as createStagePreset} from './src/stage/index.js'"]:[])
  ]
  const sceneCompileArg=needActors?'{actorSolver,...options}':'options'
  const sceneInstOpts=needActors||needStage
    ?`{${[needActors?'createActor':'',needStage?'createStage:createStagePreset':''].filter(Boolean).join(',')},...options}`
    :'options'
  const code=[
    ...runtimeSetup,
    ...runtimeMods,
    "export {createDirector,motionAt} from './src/engine/director.js'",
    "export {renderFoley} from './src/engine/foley.js'",
    "export {frameAt,shotList,lightAt} from './src/engine/storyboard.js'",
    "export {createFilm} from './src/engine/film.js'",
    "export {windAt,lodForDistance} from './src/engine/engine.js'",
    'export const preset=JSON.parse('+JSON.stringify(placeholder)+')',
    'export function createEffect(options={}){',
    `  if(preset?.level==="scene")return instantiateScene(compileScene(preset,${sceneCompileArg}),${sceneInstOpts})`,
    '  if(preset?.level==="composition"||preset?.level==="effect"&&preset.render)return createComposition(preset,options)',
    '  return createVFX({...preset,...options})',
    '}',
    'export default createEffect'
  ].join('\n')
  const notices=(await noticeText(true)).replaceAll('*/','* /')
  const intro=[
    '/*! '+release+' | SPDX-License-Identifier: Apache-2.0',
    ' * Generated by Eteru VFX. The editor credits below identify its dependencies.',
    ' * This renderer imports Three.js (MIT) from the host. It contains no font or OrbitControls code.',
    '',
    notices,
    '*/',
    '// '+release+' | Three.js '+pkg.dependencies.three+' | WebGL 2',
    '// const fx = createEffect()',
    '// scene.add(fx.group)',
    '// fx.update(seconds)  // absolute time, optional wind override [x,z] in m/s',
    '// fx.setDistance(camera.position.distanceTo(fx.group.position))',
    '// fx.setLOD(0)  // manual detail levels 0 through 3',
    '// Optional cinematic pass: const film = createFilm(renderer)',
    '// film.draw(scene, camera, seconds, preset) replaces renderer.render()',
    '// Release resources with fx.dispose() and film.dispose().'
  ].join('\n')
  const {outputFiles}=await build({
    absWorkingDir:root,stdin:{contents:code,resolveDir:root,sourcefile:'effect.mjs'},
    bundle:true,external:['three'],format:'esm',target:'es2022',write:false,
    charset:'utf8',banner:{js:intro},legalComments:'inline'
  })
  const template=outputFiles[0].text
  // Fail the build if a compiler update changes the placeholder spelling.
  renderModule(template,{})
  templateCache.set(cacheKey,template)
  return template
}

export const distOptions={absWorkingDir:root,bundle:true,target:'es2022',charset:'utf8',minify:true,write:false,legalComments:'inline'} satisfies import('esbuild').BuildOptions

export function bundleEditor(entry,outdir,{metafile=false}={}){
  return build({...distOptions,entryPoints:[entry],format:'esm',splitting:true,outdir,entryNames:'app',
    chunkNames:'chunks/[name]-[hash]',plugins:[distSources()],metafile})
}

// Prioritize the two modules required for every preview. Classic is loaded
// dynamically by ensureKinds even when the requested effect uses another
// pack. Leave optional packs, workspaces and export encoders on demand.
export function editorPreloads({outputs},outdir){
  const directory=path.resolve(root,outdir)
  const files=Object.keys(outputs)
  const entry=files.find(file=>path.resolve(root,file)===path.join(directory,'app.js'))
  const classic=files.find(file=>outputs[file].entryPoint==='src/effects/classic/runtime.js')
  if(!entry)throw Error('Missing production editor entry')
  const initial=new Set([entry])
  for(const name of initial){
    for(const dep of outputs[name].imports){
      if(!dep.external&&dep.kind==='import-statement')initial.add(dep.path)
    }
  }
  const first=classic?[entry,classic]:[entry]
  for(const name of first)initial.delete(name)
  const rest=[...initial].sort((a,b)=>outputs[b].bytes-outputs[a].bytes)
  return [...first,...rest].map(file=>'./'+path.relative(directory,path.resolve(root,file)).replaceAll('\\','/'))
}

export function distSources(){
  const code=`
    async function asset(name){
      const response=await fetch('./'+name,{cache:'no-store'})
      if(!response.ok)throw Error('Could not load '+name)
      return response
    }
    export async function sourceArchive(){
      return new Uint8Array(await (await asset('source.zip')).arrayBuffer())
    }
    export async function moduleTemplate(_kinds){
      return (await asset('effect.mjs')).text()
    }`
  return {
    name:'dist-sources',
    setup(builder){
      builder.onLoad({filter:/[\\/]src[\\/]export[\\/]source\.js$/},()=>({contents:code,loader:'js'}))
    }
  }
}

export function embeddedSources(archive,template){
  const packed=gzipSync(template,{level:9}).toString('base64')
  const code=`
    function bytes(value){
      if(Uint8Array.fromBase64)return Uint8Array.fromBase64(value)
      const binary=atob(value),data=new Uint8Array(binary.length)
      for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i)
      return data
    }
    export async function sourceArchive(){
      return bytes('${archive.toString('base64')}')
    }
    export async function moduleTemplate(){
      const stream=new Blob([bytes('${packed}')]).stream()
      return new Response(stream.pipeThrough(new DecompressionStream('gzip'))).text()
    }`
  return {
    name:'offline-sources',
    setup(builder){
      builder.onLoad({filter:/[\\/]src[\\/]export[\\/]source\.js$/},()=>({contents:code,loader:'js'}))
    }
  }
}
