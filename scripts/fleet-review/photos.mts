import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import {launch} from '../cdp.mjs'
import {ships} from './roster.js'

const source=fileURLToPath(new URL('./snapshots.js',import.meta.url))
export const reviewPath=()=>resolve(process.env.VFX_FLEET_REVIEW||'build/fleet-review')

export async function photographs(dir){
  mkdirSync(dir,{recursive:true})
  const js=(await build({entryPoints:[source],bundle:true,format:'iife',globalName:'Studio',write:false})).outputFiles[0].contents
  const server=createServer((req,res)=>{
    if(req.url==='/preview.js')return res.writeHead(200,{'Content-Type':'text/javascript'}).end(js)
    res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><script src="/preview.js"></script>')
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  let browser
  try{
    browser=await launch({profile:join(dir,'profiles','models')})
    const page=await browser.page()
    await page.goto('http://127.0.0.1:'+(server.address() as import('node:net').AddressInfo).port+'/')
    await page.evaluate('window.bench=Studio.photography();true')
    const library={}
    for(const row of ships){
      const frames=await page.evaluate('bench.frames('+JSON.stringify(row)+')')
      if(page.errors.length)throw Error(page.errors.join(' | '))
      if(!frames.every(s=>s.startsWith('data:image/webp;base64,')))throw Error('Invalid image '+row.key)
      library[row.key]=frames
      console.log(row.key,frames[0].length,frames[1].length)
    }
    await page.evaluate('bench.dispose()')
    const filename=join(dir,'ships.json')
    writeFileSync(filename+'.tmp',JSON.stringify(library))
    renameSync(filename+'.tmp',filename)
    return library
  }finally{
    server.close()
    await browser?.close()
  }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await photographs(reviewPath())
