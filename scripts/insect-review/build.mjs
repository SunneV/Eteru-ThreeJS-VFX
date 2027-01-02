import {build} from 'esbuild'
import {records as animals} from '../../src/packs/insects/list.js'
import {records as flora} from '../../src/packs/meadow/list.js'
import {collection as insects} from './catalogue.js'
import {collection as meadow} from './plants.js'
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
const hash=createHash('sha256').update(source).update(style)
for(const {id} of [...animals,...flora]){
  const thumb=await readFile(path.resolve(here,'../../assets/stills/previews/'+id+'.webp'))
  hash.update(thumb)
  await writeFile(path.join(target,'insects/'+id+'.webp'),thumb)
}
const stamp=hash.digest('hex').slice(0,12)
let html=await read('index.html')
if(!process.argv.includes('--atelier'))html=html.replace(/<a data-atelier [^>]+>[^<]+<\/a>/g,'').replace('href="stan.html"','href="insekty.html"')
await writeFile(path.join(target,'insects/review.js'),source)
await writeFile(path.join(target,'insects/review.css'),style)
const page=html.replace(/insects\/review\.(js|css)/g,url=>url+'?v='+stamp)
const studies=[
  {file:'insekty.html',book:'insects',title:'Insekty',choose:'Wybierz owada',
    heading:'Gatunki',study:'Studium zachowań',collection:insects},
  {file:'kwiaty.html',book:'meadow',title:'Kwiaty i liście',choose:'Wybierz roślinę',
    heading:'Rośliny',study:'Studium ruchu',collection:meadow}
]
for(const entry of studies){
  const count=entry.collection.reduce((sum,row)=>sum+row.length-1,0)
  const vars={...entry,count,stamp,insectsNav:'',meadowNav:'',[entry.book+'Nav']:' aria-current="page"'}
  const result=page.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if(!Object.hasOwn(vars,key))throw Error('Missing study field '+key)
    return vars[key]
  })
  await writeFile(path.join(target,entry.file),result)
}
console.log('Insect and plant studies',stamp,target)
