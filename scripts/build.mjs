import {mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {deflateRawSync} from 'node:zlib'
import {build,transform} from 'esbuild'
import {zip} from '../src/export/archive.js'
import {bundleEditor,distOptions as common,editorPreloads,makeArchive,makeTemplate,noticeText,release,root} from './assets.mjs'
import {buildCatalogIndex} from './index.mjs'

const distDir=path.join(root,'dist')
const read=name=>readFile(path.join(root,name),'utf8')
const [html,archive,template,indexBuilt]=await Promise.all([read('index.html'),makeArchive(),makeTemplate(),buildCatalogIndex()])
const styles=/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/gi
const module=/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/i
const map=/<script\b[^>]*\btype="importmap"[^>]*>[\s\S]*?<\/script>/gi
const sheets=Array.from(html.matchAll(styles),match=>'@import '+JSON.stringify(match[1])+';')
const entry=html.match(module)?.[1]
if(!entry||!sheets.length)throw Error('Missing module entry or stylesheets in index.html')

const [app,style,licenses]=await Promise.all([
  bundleEditor(entry,distDir,{metafile:true}),
  build({...common,stdin:{contents:sheets.join('\n'),loader:'css',resolveDir:root},loader:{
    '.woff2':'dataurl','.woff':'dataurl','.png':'dataurl','.webp':'dataurl','.svg':'dataurl','.jpg':'dataurl'
  }}),
  noticeText()
])
const appFiles=app.outputFiles.map(f=>({rel:path.relative(distDir,f.path).replaceAll('\\','/'),text:f.text,data:f.contents}))
const entryFile=appFiles.find(f=>f.rel==='app.js')
if(!entryFile)throw Error('Missing split entry dist/app.js')
await transform(entryFile.text,{loader:'js',target:'es2022'})
const css=style.outputFiles[0].text
if(/@import\b|url\(\s*["']?(?!data:|["']|#)/i.test(css))throw Error('External asset in stylesheet')
for(const f of appFiles){
  if(f.text.includes('import.meta.url')||f.text.includes('__eteru_vfx/'))throw Error('Offline asset replacement failed in '+f.rel)
}

let firstStyle=true
const preloads=editorPreloads(app.metafile,distDir)
  .map(file=>'<link rel="modulepreload" href="'+file+'">').join('\n')
const page=html
  .replace(styles,()=>firstStyle?(firstStyle=false,'<link rel="stylesheet" href="./app.css">'):'')
  .replace(map,'')
  .replace('</head>',preloads+'\n</head>')
  .replace(/^[ \t]+$/gm,'')
  .replace(module,'<script type="module" src="./app.js"></script>')

await rm(distDir,{recursive:true,force:true})
await mkdir(distDir,{recursive:true})

const distEntries=[]
async function outDist(rel,data){
  const full=path.join(distDir,rel)
  await mkdir(path.dirname(full),{recursive:true})
  const buf=typeof data==='string'?Buffer.from(data,'utf8'):Buffer.from(data)
  await writeFile(full,buf)
  distEntries.push({rel,data:buf})
}

async function copyTree(srcDir,relBase){
  const items=await readdir(srcDir,{withFileTypes:true}).catch(e=>{if(e.code==='ENOENT')return [];throw e})
  for(const item of items){
    if(item.name.startsWith('.'))continue
    const src=path.join(srcDir,item.name)
    const rel=relBase+'/'+item.name
    if(item.isDirectory())await copyTree(src,rel)
    else if(item.isFile())await outDist(rel,await readFile(src))
  }
}

await Promise.all([
  outDist('index.html',page),
  ...appFiles.map(f=>outDist(f.rel,f.data)),
  outDist('app.css',css),
  outDist('licenses.txt',licenses),
  outDist('effect.mjs',template),
  outDist('source.zip',archive),
  outDist('.nojekyll',''),
  ...[...indexBuilt.files].map(([rel,text])=>outDist('index/'+rel,text)),
  copyTree(path.join(root,'assets'),'assets'),
  copyTree(path.join(root,'scenes'),'scenes')
])

if(process.env.VFX_ATLAS_REFERENCES){
  const {compareFiles}=await import('./atlas-build.mjs')
  await compareFiles(process.env.VFX_ATLAS_REFERENCES,outDist,common)
}

const serverScript=`import {createServer} from 'node:http'
import {readFile,realpath} from 'node:fs/promises'
import {exec} from 'node:child_process'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const dist=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist')
const rootReal=await realpath(dist)
const mime={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8','.zip':'application/zip'}
const server=createServer(async (req,res)=>{
  try{
    const p=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
    const name=p==='/'?'index.html':p.slice(1)
    if(name.includes('\\\\')||name.includes('\\0'))return res.writeHead(400).end()
    const file=await realpath(path.resolve(dist,name))
    const rel=path.relative(rootReal,file)
    if(rel.startsWith('..')||path.isAbsolute(rel))return res.writeHead(404).end()
    const data=await readFile(file)
    res.writeHead(200,{'Content-Type':mime[path.extname(name)]||'application/octet-stream','Content-Length':data.length})
    res.end(data)
  }catch{res.writeHead(404).end()}
})
// A stable origin lets the browser reopen the same local Survival save.
const port=Number(process.env.PORT||8080)
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'?'Port '+port+' is busy. Close the other server or set PORT. Saves are linked to the port.':error.message)
  process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/'
  console.log('Eteru-ThreeJS-VFX · '+url+' · Ctrl+C to stop')
  if(!process.env.NO_OPEN)exec((process.platform==='win32'?'start "" ':process.platform==='darwin'?'open ':'xdg-open ')+url)
})
`
const runBat=`@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node server.mjs
  goto :eof
)
where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8080/
  py -3 -m http.server 8080 --directory dist --bind 127.0.0.1
  goto :eof
)
echo Install Node.js or Python 3 to run the local server.
pause
`
const runSh=`#!/usr/bin/env sh
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null 2>&1; then
  exec node server.mjs
elif command -v python3 >/dev/null 2>&1; then
  (sleep 1; command -v open >/dev/null 2>&1 && open http://127.0.0.1:8080/ || command -v xdg-open >/dev/null 2>&1 && xdg-open http://127.0.0.1:8080/) &
  exec python3 -m http.server 8080 --directory dist --bind 127.0.0.1
else
  echo "Install Node.js or Python 3 to run the local server."
  exit 1
fi
`

const zipEntries=[
  ...distEntries.map(({rel,data})=>({
    name:release+'/dist/'+rel,
    data,
    compressed:rel.endsWith('.webp')||rel.endsWith('.zip')?undefined:deflateRawSync(data,{level:9})
  })),
  ...[['server.mjs',serverScript],['run.bat',runBat],['run.sh',runSh]].map(([name,text])=>{
    const data=Buffer.from(text,'utf8')
    return {name:release+'/'+name,data,compressed:deflateRawSync(data,{level:9})}
  })
].sort((a,b)=>a.name.localeCompare(b.name))

const releaseZip=Buffer.from(await zip(zipEntries).arrayBuffer())
const buildDir=path.join(root,'build')
await mkdir(buildDir,{recursive:true})
await writeFile(path.join(buildDir,release+'.zip'),releaseZip)

const distTotal=distEntries.reduce((s,e)=>s+e.data.length,0)
const chunks=appFiles.filter(f=>f.rel.startsWith('chunks/')).length
console.log('dist/index.html  '+Buffer.byteLength(page).toLocaleString('en-US')+' B')
console.log('dist/app.js      '+entryFile.data.length.toLocaleString('en-US')+' B (+ '+chunks+' split chunks)')
console.log('dist/app.css     '+Buffer.byteLength(css).toLocaleString('en-US')+' B')
console.log('dist/ total      '+distTotal.toLocaleString('en-US')+' B ('+distEntries.length+' files)')
console.log('build/'+release+'.zip  '+releaseZip.length.toLocaleString('en-US')+' B')
