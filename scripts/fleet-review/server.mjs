import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {appendFileSync,existsSync,mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {library,panel,withOriginals} from './build.mjs'
import {reviewPath} from './photos.mjs'
import {ships,shipByKey} from './roster.js'
import {limit,isVote} from './state.js'

const host='127.0.0.1'

function ballots(dir,images){
  const filename=join(dir,'notes.jsonl')
  const versions=Object.fromEntries(ships.map(({key})=>{
    const stamp=createHash('sha256').update(images[key].join('|')).digest('hex').slice(0,20)
    return [key,stamp]
  }))
  const shipReviews={}
  let separator=''
  function valid({key,vote,note}){
    return shipByKey.has(key)&&(vote===null||typeof vote==='string'&&isVote(vote))
      &&typeof note==='string'&&note.length<=limit
  }
  function apply({key,version,vote,note}){
    if(version!==versions[key])return
    if(vote===null)delete shipReviews[key]
    else shipReviews[key]={vote,note}
  }
  if(existsSync(filename)){
    const log=readFileSync(filename,'utf8')
    // Keep an interrupted final record intact. A subsequent append starts
    // on a fresh line so the new review survives the next restart.
    if(log&&!log.endsWith('\n'))separator='\n'
    let skipped=0
    for(const line of log.split('\n')){
      const text=line.trim()
      if(!text)continue
      let event
      try{event=JSON.parse(text)}catch{skipped++;continue}
      if(!event||!valid(event)){skipped++;continue}
      apply(event)
    }
    if(skipped)console.warn('Fleet review: skipped invalid history records:',skipped)
  }
  function record(data){
    if(!data||!valid(data))return 400
    const {key,vote,note,version}=data
    if(versions[key]!==version)return 409
    const event={at:new Date().toISOString(),key,version,vote,note:vote?note.trim():''}
    appendFileSync(filename,separator+JSON.stringify(event)+'\n',{encoding:'utf8',flush:true})
    separator=''
    apply(event)
    return 201
  }
  return {record,state:{shipReviews,versions}}
}

async function submit(req,book){
  if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return 403
  if(Number(req.headers['content-length'])>4096)return 413
  const body=[]
  let bytes=0
  for await(const part of req){
    if((bytes+=part.length)>4096)return 413
    body.push(part)
  }
  let data
  try{
    const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(body))
    data=JSON.parse(text)
  }catch{return 400}
  return book.record(data)
}

export async function fleetServer(dir,images){
  mkdirSync(dir,{recursive:true})
  const book=ballots(dir,images)
  // Pin ballots to the models embedded in this page, even if the server
  // publishes a newer revision between the page and its /state request.
  const html=(await panel(withOriginals(dir,images),'local'))
    .replace('data-versions>{}',()=> 'data-versions>'+JSON.stringify(book.state.versions))
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'")
    const address=server.address()
    if(!address)return res.writeHead(503).end()
    if(req.headers.host!==host+':'+address.port)return res.writeHead(403).end()
    try{
      if(req.method==='GET'){
        if(req.url==='/'||req.url.startsWith('/?'))return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(html)
        if(req.url==='/progress'){
          const file=join(dir,'progress.json')
          return res.writeHead(200,{'Content-Type':'application/json'}).end(existsSync(file)?readFileSync(file):'{}')
        }
        if(req.url==='/state')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(book.state))
        if(req.url==='/favicon.ico')return res.writeHead(204).end()
      }
      if(req.method==='POST'&&req.url==='/note')return res.writeHead(await submit(req,book)).end()
      res.writeHead(404).end()
    }catch(error){
      console.error('Fleet review request failed:',error.message)
      res.writeHead(500).end()
    }
  })
  return server
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const dir=reviewPath()
  const server=await fleetServer(dir,await library(dir))
  server.listen(Number(process.env.PORT??8733),host,()=>{
    console.log('Eteru VFX fleet review http://'+host+':'+server.address().port+'/#caldera')
  })
}
