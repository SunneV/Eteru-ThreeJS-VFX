import {createServer} from 'node:http'
import {appendFileSync,createReadStream,existsSync,lstatSync,readdirSync,readFileSync,statSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {diagnostic} from '../../mcp/diagnostics.mjs'
import {variants} from './model.js'

const host='127.0.0.1',log=diagnostic('Review')
const pages={'/':'text/html','/board.css':'text/css','/board.js':'text/javascript','/feedback.js':'text/javascript','/model.js':'text/javascript','/player.js':'text/javascript','/cards.js':'text/javascript'}
const formats={jpg:'image/jpeg',gif:'image/gif',mp4:'video/mp4'}
const basename=fileURLToPath(new URL('.',import.meta.url))
const read=file=>readFileSync(file,'utf8').replace(/^\uFEFF/,'')
const readJSON=file=>JSON.parse(read(file))
const roles={lead:'Tarcze i przegląd',space:'Space Game',combat:'Space Combat',brand:'Bastion i edytor'}

function library(dir,editor){
  const media=join(dir,'media'),notes=join(dir,'notes.jsonl')
  const rows=()=>readJSON(join(dir,'list.json'))
  const status=()=>readJSON(join(dir,'status.json'))
  let clips={},stamp=-1
  function videos(){
    // Recordings publish the GIF last, by rename. When the folder did not
    // change, avoid hundreds of stat calls on every browser heartbeat.
    const next=statSync(media).mtimeMs
    if(stamp!==next){
      const files=readdirSync(media,{withFileTypes:true})
      const found:Record<string,number>={}
      for(const file of files)if(file.isFile()&&/^\d+-[a-z]+\.gif$/.test(file.name)){
        found[file.name.slice(0,-4)]=Math.floor(statSync(join(media,file.name)).mtimeMs)
      }
      const reel=join(media,'90000-reel.mp4')
      if(existsSync(reel)&&lstatSync(reel).isFile())found.reel=Math.floor(statSync(reel).mtimeMs)
      clips=found
      stamp=next
    }
    return clips
  }
  function agents(){
    return Object.entries(roles).map(([key,title])=>{
      const file=join(dir,'agents',key+'.json')
      try{return {key,title,...readJSON(file),at:statSync(file).mtimeMs}}
      catch{return {key,title,stage:'Czekam na raport',detail:'',total:1,done:0}}
    })
  }
  function snapshot(){
    const history=existsSync(notes)?read(notes).split(/\r?\n/).filter(Boolean).map(s=>JSON.parse(s)):[]
    return {...status(),list:rows(),agents:agents(),media:videos(),notes:history,editor}
  }
  function record(data){
    const {id,mode,body,frame,after}=data??{}
    if(!rows().some(r=>r.id===id)||!Object.hasOwn(variants,mode)||
      typeof body!=='string'||!body.trim()||body.length>1200)return 400
    if(after!==undefined&&after!==(status().reviewAt?.[id]||0))return 409
    const note={key:randomUUID(),id,mode,body:body.trim(),at:Date.now(),
      frame:Number.isFinite(frame)&&frame>=0&&frame<=1?frame:null}
    appendFileSync(notes,JSON.stringify(note)+'\n')
    log('Saved',id,mode,note.key)
    return 201
  }
  return {snapshot,record}
}

async function post(req,res,db){
  const origin='http://'+req.headers.host
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
  const chunks=[]
  let size=0
  for await(const c of req){
    if((size+=c.length)>8192)return res.writeHead(413).end()
    chunks.push(c)
  }
  let data
  try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}
  catch{return res.writeHead(400).end()}
  res.writeHead(db.record(data)).end()
}

function stream(req,res,file){
  const info=lstatSync(file,{throwIfNoEntry:false})
  if(!info?.isFile())return res.writeHead(404).end()
  const size=info.size
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
  const start=range?+range[1]:0,end=Math.min(size-1,range?.[2]?+range[2]:size-1)
  if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
  res.setHeader('Accept-Ranges','bytes')
  res.setHeader('Content-Type',formats[file.split('.').pop()])
  if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
  res.writeHead(range?206:200,{'Content-Length':end-start+1})
  if(req.method==='HEAD')return res.end()
  const data=createReadStream(file,{start,end})
  res.on('close',()=>data.destroy())
  data.on('error',()=>res.destroy()).pipe(res)
}

export function reviewServer(dir,editorPort=8731){
  if(!Number.isInteger(editorPort)||editorPort<1||editorPort>65535)throw Error('Invalid editor port')
  const db=library(dir,'http://'+host+':'+editorPort)
  return createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    if(req.headers.host!==host+':'+req.socket.localPort)return res.writeHead(403).end()
    try{
      const path=new URL(req.url,'http://'+host).pathname
      if(path==='/note'&&req.method==='POST')return await post(req,res,db)
      if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end()
      if(path==='/state')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(db.snapshot()))
      if(/^\/media\/\d+-[a-z]+\.(jpg|mp4|gif)$/.test(path))return stream(req,res,join(dir,path.slice(1)))
      if(!Object.hasOwn(pages,path))return res.writeHead(404).end()
      const contents=read(join(basename,path==='/'?'index.html':path.slice(1)))
      res.writeHead(200,{'Content-Type':pages[path]+';charset=utf-8'}).end(contents)
    }catch(error){log('Request failed',error.code||error.name);res.writeHead(500).end()}
  })
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const dir=resolve(process.env.VFX_REVIEW||'build/review')
  const port=Number(process.env.PORT??8732)
  if(!existsSync(join(dir,'list.json')))throw Error('Run npm run review:prepare before starting a review.')
  const server=reviewServer(dir,Number(process.env.VFX_EDITOR_PORT||8731))
  server.listen(port,host,()=>log('Listening on http://'+host+':'+(server.address() as import('node:net').AddressInfo).port))
}
