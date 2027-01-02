import {build,transform} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {photographs,reviewPath} from './photos.mjs'
import {ships} from './roster.js'
import {thumbnails} from './thumbnails.mjs'
import {packShaderText} from './shaderText.mjs'

const file=path=>fileURLToPath(new URL(path,import.meta.url))
const read=path=>readFileSync(file(path),'utf8').replaceAll('\r\n','\n')

export async function library(dir){
  const filename=join(dir,'ships.json')
  if(existsSync(filename)){
    const images=JSON.parse(readFileSync(filename,'utf8'))
    if(ships.every(({key})=>images[key]?.length===2))return images
  }
  return photographs(dir)
}

export function withOriginals(dir,images){
  const filename=join(dir,'before.json')
  if(!existsSync(filename))return images
  const originals=JSON.parse(readFileSync(filename,'utf8'))
  return Object.fromEntries(ships.map(({key})=>{
    const before=originals[key]?.[0]
    return [key,before?[...images[key],before]:images[key]]
  }))
}

// Compare the two current views at full resolution, independent of the
// optional reference image and the size of the conversation thumbnails.
export function imageVersions(images){
  return Object.fromEntries(ships.filter(({key})=>images[key]).map(({key})=>{
    const stamp=createHash('sha256').update(images[key].slice(0,2).join('|')).digest('hex').slice(0,20)
    return [key,stamp]
  }))
}

export async function panel(images,mode='conversation',progress={},versions=imageVersions(images)){
  const inline=mode==='conversation'
  const {outputFiles}=await build({
    entryPoints:[file(inline?'conversation.js':'local.js')],charset:'utf8',
    format:'iife',bundle:true,write:false,minify:true,legalComments:'inline'
  })
  const source=outputFiles[0].text
  const client=inline?packShaderText(source):source
  const {code}=await transform(read('panel.css'),{loader:'css',minify:true})
  const notice='/*! Eteru VFX · SunneV · Apache-2.0\n'+read('../../node_modules/three/LICENSE')+'*/'
  const content=read('panel.html')
    .replace('/* fleet-theme */',()=>code)
    .replace('data-images>{}',()=> 'data-images>'+JSON.stringify(images).replaceAll('<','\\u003c'))
    .replace('data-versions>{}',()=> 'data-versions>'+JSON.stringify(versions))
    .replace('data-progress>{}',()=> 'data-progress>'+JSON.stringify(progress).replaceAll('<','\\u003c'))
    .replace('/* fleet-client */',()=>notice+'\n'+client)
  if(!inline)return read('page.html').replace('<!-- fleet-panel -->',()=>content)
  const size=Buffer.byteLength(content)
  if(size>=1000000)throw Error('Inline review too large: '+size)
  return content
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const target=process.argv[2]||join(reviewPath(),'fleet-review.html')
  const dir=reviewPath()
  const path=join(dir,'progress.json')
  const progress=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{}
  const images=withOriginals(dir,await library(dir))
  const versions=imageVersions(images)
  const bytes=Buffer.byteLength(await panel({},'conversation',progress,versions))
  const stills=await thumbnails(dir,images,995000-bytes)
  const content=await panel(stills,'conversation',progress,versions)
  writeFileSync(target,content)
  console.log(target,Buffer.byteLength(content),'bytes')
}
