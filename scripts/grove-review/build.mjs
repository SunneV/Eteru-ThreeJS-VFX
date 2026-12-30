import {portraits} from './portraits.mjs'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {entries} from '../../src/packs/grove/garden/list.js'

const here=path.dirname(fileURLToPath(import.meta.url))
const [target='build/grove-review',images]=process.argv.slice(2).filter(s=>s!=='--atelier')
const dst=path.resolve(target,'grove')
const gallery=path.join(dst,'portraits')
await mkdir(gallery,{recursive:true})
const ids=[4928,4929,4930,...entries.map(e=>e.id)]
if(!images)await portraits(gallery,ids)
else for(const [i,id] of ids.entries()){
  await copyFile(path.join(images,String(i).padStart(3,'0')+'.png'),path.join(gallery,id+'.png'))
}
await build({
  entryPoints:[path.join(here,'main.js')],target:'es2022',minify:true,bundle:true,
  format:'iife',outfile:path.join(dst,'review.js')
})
await copyFile(path.join(here,'review.css'),path.join(dst,'review.css'))
const version=createHash('sha256')
for(const name of ['review.js','review.css'])version.update(await readFile(path.join(dst,name)))
let html=await readFile(path.join(here,'index.html'),'utf8')
if(!process.argv.includes('--atelier'))html=html.replace(/<a data-atelier [^>]+>[^<]+<\/a>/g,'')
const rev=version.digest('hex').slice(0,12)
await writeFile(path.resolve(target,'stan.html'),html.replace(/grove\/review\.(js|css)/g,url=>url+'?v='+rev))
console.log('Built the interactive review for',ids.length,'plants in',dst)
