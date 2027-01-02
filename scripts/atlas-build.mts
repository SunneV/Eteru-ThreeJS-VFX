import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {atlas} from '../src/packs/atlas/pack.js'

// Distance, elevation of the orbit target, pitch, yaw and Z offset.
const cameras={
  'energy-sword-wave':[26,3,.44,1.05,9],
  'watercolor-rose':[11,2],
  'interactive-ground-fog':[16,.5,.75],
  'lightning-fire-tornado':[26,5],
  'starblade-cataclysm':[36,6],
  'starblade-explosion':[21,3],
  'fire-god-sword':[36,6],
  'celestial-arrow-rain':[27,5],
  'dark-pillar-burst':[31,6],
  'arcane-arrow-rain':[23,4],
  'doomsday-meteor':[45,7],
  'stellar-explosion':[36,6],
  'meteor-strike':[24,4],
  'five-thunder-lances':[28,5],
  thunderstorm:[28,5],
  'dark-annihilation-beam':[30,3,.4,1.1,8],
  'hyperdimensional-meteor-arrow':[26,4],
  'rainbow-black-hole':[24,3],
  'dark-gravity-sphere':[21,3],
  'impact-frame':[6,1],
  'impact-frame-2':[6,1]
}

export async function compareFiles(dir,outDist,common){
  const catalog=JSON.parse(await readFile(path.join(dir,'catalog.json'),'utf8'))
  const assets=catalog.assets.filter(a=>a.kind==='effect')
  const manifest=[]
  for(const study of atlas){
    if(!study.source)continue
    const a=assets.find(x=>x.name.en.replace(/^Anime /,'')===study.source)
    if(!a||a.license!=='MIT'||!/^[a-z0-9-]+$/.test(a.id))throw Error('Missing MIT reference for '+study.title)
    const source=await readFile(path.join(dir,'originals',a.id+'.js'))
    if(createHash('sha256').update(source).digest('hex')!==a.download.sha256)throw Error('Checksum mismatch for '+a.id)
    await outDist('compare/effects/'+a.id+'.js',source)
    const {methods,playback,duration,visualDuration}=a.integration
    const continuous=playback==='continuous'
    manifest.push({id:study.id,title:study.title,name:a.name.en,slug:a.id,category:a.category,
      methods,parameters:a.parameters,defaults:a.defaultOptions,continuous,
      duration:visualDuration??duration??(continuous?5:3),
      camera:cameras[a.id]??(a.category==='projectile'?[10,1.3]:[13,1.4])})
  }
  const addon=name=>fileURLToPath(import.meta.resolve('three/addons/'+name+'.js'))
  const outdir=path.join(common.absWorkingDir,'dist/compare')
  const bundle=await build({...common,outdir,format:'esm',splitting:true,
    entryPoints:{compare:'scripts/atlas-compare.js','addons/postprocessing/Pass':addon('postprocessing/Pass'),
      'addons/math/MeshSurfaceSampler':addon('math/MeshSurfaceSampler')},
    plugins:[{name:'shared-three',setup(b){
      b.onResolve({filter:/^three$/},()=>({path:'three',external:true}))
    }}]})
  for(const f of bundle.outputFiles)await outDist('compare/'+path.relative(outdir,f.path).replaceAll('\\','/'),f.contents)
  const html=await readFile(path.join(common.absWorkingDir,'scripts/atlas-compare.html'),'utf8')
  const imports={three:'./three.module.min.js','three/addons/':'./addons/'}
  for(const file of ['three.module.min.js','three.core.min.js']){
    await outDist('compare/'+file,await readFile(path.join(common.absWorkingDir,'vendor',file)))
  }
  await outDist('compare/manifest.json',JSON.stringify(manifest))
  await outDist('compare/index.html',html.replace('</head>','<script type="importmap">'+JSON.stringify({imports})+'</script></head>'))
}
