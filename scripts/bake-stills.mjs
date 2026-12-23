// Re-renders the stills of a set (featured, or redraw for presets whose redraw
// took the place of the original) reproducibly via the headless CDP renderer
// into assets/stills/<set>/ and updates assets/stills/manifest.json.
// Usage:
//   node scripts/bake-stills.mjs [--set redraw] [--ids 44,171] [--all] [--out <dir>] [--width 280] [--height 170] [--look cinematic] [--at <seconds>] [--update-manifest]
// A moment given with --at stays in the manifest for the next time.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {launch,serve} from './cdp.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const args=process.argv.slice(2)
const option=(name,fallback=null)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1]}
const hasFlag=name=>args.includes(name)

const manifestPath=path.resolve(root,option('--manifest','assets/stills/manifest.json'))
const set=option('--set','featured')
const outDir=path.resolve(root,option('--out','assets/stills/'+set))
const defaultOut=outDir===path.resolve(root,'assets/stills/'+set)
const updateManifest=defaultOut||hasFlag('--update-manifest')
const width=Number(option('--width',280))
const height=Number(option('--height',170))
const look=option('--look','cinematic')
const at=option('--at')
const profile=path.resolve(option('--profile',path.join(root,'build','.browser-bake')))

const manifest=JSON.parse(await readFile(manifestPath,'utf8'))
const [{byId},{featuredIds}]=await Promise.all([
  import(pathToFileURL(path.join(root,'src/catalog/collection.js')).href),
  import(pathToFileURL(path.join(root,'src/catalog/groups.js')).href)
])

let ids
if(option('--ids'))ids=option('--ids').split(',').map(Number).filter(n=>byId.has(n))
else if(hasFlag('--all'))ids=featuredIds.filter(n=>byId.has(n))
else ids=Object.keys(manifest.sets[set]||{}).map(Number).filter(n=>byId.has(n))

await mkdir(outDir,{recursive:true})
const server=await serve()
const browser=await launch({profile})
try{
  const page=await browser.page()
  await page.goto(server.origin+'/tests/pixels.html')
  for(let i=0;i<200&&!await page.evaluate('!!window.pixels?.ready');i++)await new Promise(r=>setTimeout(r,50))
  await page.evaluate(`
    window.__bakeWebp = async (id, look, fraction, width, height) => {
      const s = (await import('/tests/pixels.js')).stateFor(id, look, 'cinema')
      const span = s.duration / (s.energy * s.rate)
      const t = Math.min(span - 0.000015, Math.max(0, fraction * span))
      const {createStage} = await import('/src/engine/scene.js')
      window.__bakeStage ??= createStage(document.getElementById('view'), s)
      window.__bakeStage.configure(s)
      const canvas = window.__bakeStage.capture(t, width, height, false)
      const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', 0.85))
      const buf = new Uint8Array(await blob.arrayBuffer())
      let text = ''
      for (let i = 0; i < buf.length; i += 0x8000) text += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000))
      return btoa(text)
    }
  `)
  const baked={}
  for(const id of ids){
    const e=byId.get(id)
    const span=e.duration/(e.energy||1)
    const time=at?Number(at):manifest.sets[set]?.[id]?.time
    const fraction=time!=null?time/span:e.previewAt!=null?e.previewAt/span:e.cine?.hit!=null?e.cine.hit:.42
    const b64=await page.evaluate(`__bakeWebp(${id},${JSON.stringify(look)},${fraction},${width},${height})`)
    const buf=Buffer.from(b64,'base64')
    if(buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP output for #'+id)
    const filePath=path.join(outDir,id+'.webp')
    await writeFile(filePath,buf)
    const rel=path.relative(root,filePath).replaceAll('\\','/')
    baked[id]={file:rel,...(time!=null?{time}:{})}
  }
  if(updateManifest){
    manifest.sets[set]={...manifest.sets[set],...baked}
    await writeFile(manifestPath,JSON.stringify(manifest)+'\n')
  }
  console.log('Baked '+ids.length+' '+set+' WebP stills → '+outDir)
}finally{
  await browser.close()
  server.close()
}
