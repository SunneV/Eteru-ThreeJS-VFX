import path from 'node:path'
import {mkdir,readFile} from 'node:fs/promises'
import {inOrder,publishFile} from './publishFile.mjs'

// Scores and notes given in the local editor, one entry per version of an
// effect: {general,effects:{[id]:{[version]:{score,note,at}}}}. The dev server
// writes the file, an MCP client reads it.
const longest=4000
const whole=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max
const note=text=>{
  if(typeof text!=='string'||text.length>longest)throw Error('A note is text of up to '+longest+' characters')
  return text
}
export function ratingStore(folder){
  const file=path.join(folder,'ratings.json')
  async function read(){
    try{return JSON.parse(await readFile(file,'utf8'))}
    catch(error){
      if(error.code==='ENOENT')return {general:'',effects:{}}
      throw error
    }
  }
  // Only the given fields change: a new score keeps the note.
  function apply(data,{id,version,score,note:text,general}){
    if(general!==undefined){data.general=note(general);return}
    if(!whole(id,1,1e6)||!whole(version,1,9))throw Error('Give the id and the version of an effect')
    if(score!=null&&!whole(score,1,5))throw Error('A score is a whole number from 1 to 5')
    const versions=data.effects[id]??={},next={...versions[version],at:Date.now()}
    if(score!==undefined)next.score=score
    if(text!==undefined)next.note=note(text)
    if(next.score==null)delete next.score
    if(!next.note?.trim())delete next.note
    if(next.score===undefined&&next.note===undefined)delete versions[version]
    else versions[version]=next
    if(!Object.keys(versions).length)delete data.effects[id]
  }
  return {
    read,
    write:change=>inOrder(file,async()=>{
      const data=await read()
      apply(data,change)
      await mkdir(folder,{recursive:true})
      await publishFile(file,JSON.stringify(data,null,2)+'\n')
      return data
    })
  }
}

export function ratingsEndpoint(folder){
  const store=ratingStore(folder)
  const send=(res,data)=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data))
  return async(req,res)=>{
    if(req.headers['x-eteru-studio']!=='ratings')return res.writeHead(403).end()
    try{
      if(req.method==='GET')return send(res,await store.read())
      if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host)return res.writeHead(403).end()
      const chunks=[]
      let length=0
      for await(const chunk of req){
        length+=chunk.length
        if(length>1<<16)return res.writeHead(413).end()
        chunks.push(chunk)
      }
      send(res,await store.write(JSON.parse(Buffer.concat(chunks).toString('utf8'))))
    }catch(error){res.writeHead(400).end(error.message)}
  }
}

export const ratingsTool={name:'vfx_ratings',title:'Read effect ratings',
  description:'Read the scores (1 to 5) and comments given in the local editor, for every effect with more than one version and every other rated effect. Version 1 is the original, 2 and 3 are redraws. Filter by id, by the highest score or by missing scores.',
  annotations:{readOnlyHint:true,openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,properties:{
    id:{type:'integer',minimum:1},max_score:{type:'integer',minimum:1,maximum:5,description:'Only effects whose newest version scored this or less.'},
    unrated:{type:'boolean',default:false,description:'Only effects without a score for the newest version.'},
    noted:{type:'boolean',default:false,description:'Only effects with a note.'}}}}

// `describe` gives {id,name,versions} for an ID. Listed are the effects with a
// choice of versions and every other effect that got a rating.
export async function readRatings(folder,redrawn,describe,{id,max_score:max,unrated=false,noted=false}:{id?:number,max_score?:number,unrated?:boolean,noted?:boolean}={}){
  const {general,effects}=await ratingStore(folder).read()
  const ids=[...new Set([...redrawn,...Object.keys(effects).map(Number)])].sort((a,b)=>a-b)
  const items=ids.map(n=>({...describe(n),ratings:effects[n]??{}})).filter(e=>{
    const score=e.ratings[e.versions.at(-1)]?.score
    return (id===undefined||e.id===id)&&(max===undefined||score<=max)&&(!unrated||score===undefined)&&
      (!noted||Object.values<{note?:string}>(e.ratings).some(r=>r.note))
  })
  return {general,total:items.length,items}
}
export const ratingLines=({general,items})=>[...(general?['General: '+general]:[]),...items.map(e=>'fx:'+e.id+' · '+e.name+' · '+
  e.versions.map(v=>'V'+v+' '+(e.ratings[v]?.score??'–')+(e.ratings[v]?.note?' ('+e.ratings[v].note+')':'')).join(' · '))].join('\n')||'No ratings.'
