import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const here=path.dirname(fileURLToPath(import.meta.url))
const target=path.resolve(process.argv[2]??'build/insect-review')
const read=file=>readFile(path.join(here,file),'utf8')
await mkdir(path.join(target,'insects'),{recursive:true})
const {outputFiles}=await build({entryPoints:[path.join(here,'main.js')],target:'es2022',minify:true,
  bundle:true,format:'iife',write:false})
const source=outputFiles[0].contents,style=await read('review.css')
const stamp=createHash('sha256').update(source).update(style).digest('hex').slice(0,12)
let html=await read('index.html')
if(!process.argv.includes('--atelier'))html=html.replace(/<a data-atelier [^>]+>[^<]+<\/a>/g,'').replace('href="stan.html"','href="insekty.html"')
await writeFile(path.join(target,'insects/review.js'),source)
await writeFile(path.join(target,'insects/review.css'),style)
await writeFile(path.join(target,'insekty.html'),html.replace(/insects\/review\.(js|css)/g,url=>url+'?v='+stamp))
console.log('Insect study',stamp,target)
