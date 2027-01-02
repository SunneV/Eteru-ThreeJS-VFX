// Looks at the effects of the library the way a viewer would and lists the
// ones that are empty, flat, cropped, burnt out, cut off or costly.
//   node scripts/look.mjs [--out build/look] [--workers 2] [--sheets] [--fresh]
//   node scripts/look.mjs --ids 1-50,419 [--sheets]      looks at these, also when it knows them
//   node scripts/look.mjs --judge [--out build/look]     only judges earlier numbers again
// Numbers go to surveys.jsonl, one line per effect, so a stopped run over the
// library goes on where it ended. --fresh starts it from the beginning,
// --sheets adds a picture of every effect, --limits a JSON file with other limits.
import {createReadStream,existsSync} from 'node:fs'
import {appendFile,mkdir,readFile,rm,writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath,pathToFileURL} from 'node:url'
import * as api from '../src/api/index.js'
import {effects} from '../src/catalog/collection.js'
import {taxonomyOf} from '../src/catalog/taxonomy.js'
import {codes,judge,limits,score} from '../mcp/look.mjs'
import {createRenderer} from '../mcp/render/browser.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))

export function parseIds(text,known){
  if(!text)return known
  const wanted=new Set(text.split(',').flatMap(part=>{
    const [,a,b=a]=part.trim().match(/^(\d+)(?:-(\d+))?$/)??[]
    if(!a||+b<+a)throw Error('Not a range of ids: '+part)
    return known.filter(id=>id>=+a&&id<=+b)
  }))
  return known.filter(id=>wanted.has(id))
}

// Neighbours share shaders, so a worker takes them in runs.
export function inRuns(ids,length=20){
  const runs=[]
  for(let i=0;i<ids.length;i+=length)runs.push(ids.slice(i,i+length))
  return runs
}

export async function readSurveys(file){
  const found=new Map()
  if(!existsSync(file))return found
  for await(const line of createInterface({input:createReadStream(file)})){
    // The last line of a stopped run can be cut.
    try{const row=JSON.parse(line);found.set(row.id,row)}catch{/* looked at again */}
  }
  return found
}

export function report(surveys,records,rule=limits){
  const rows=[...surveys.values()].filter(row=>records.has(row.id)).sort((a,b)=>a.id-b.id).map(row=>{
    const record=records.get(row.id),{type,role,element,playback}=taxonomyOf(record)
    const findings=judge(row,{type,role,playback},rule)
    return {id:row.id,name:record.short,kind:record.kind,type,role,element,score:score(findings),findings}
  })
  const counts=Object.fromEntries(codes.map(code=>[code,rows.filter(row=>row.findings.some(f=>f.code===code)).length]))
  return {effects:rows.length,clean:rows.filter(row=>!row.findings.length).length,counts,rows}
}

async function survey(renderer,id,sheets){
  const {state}=await api.settings(await api.get(id),{})
  return renderer.look({settings:state,duration:state.duration/(state.rate*state.energy),seeds:[id+1,id+2],sheet:sheets})
}

// A run that was stopped while it wrote leaves half a line.
async function endLine(file){
  const text=existsSync(file)?await readFile(file,'utf8'):''
  if(text&&!text.endsWith('\n'))await appendFile(file,'\n')
}

// `busy` answers whether somebody else needs the graphics card. The browsers
// close until it is free again.
export async function look({ids,out,workers=2,sheets=false,again=false,log=console.log,busy=()=>false,rest=5000,create=createRenderer}){
  await mkdir(path.join(out,'sheets'),{recursive:true})
  const file=path.join(out,'surveys.jsonl'),done=await readSurveys(file)
  await endLine(file)
  // What broke off last time gets another chance, a hang would only hang again.
  const open=row=>!row||(row.error&&!row.hang)
  const picture=id=>path.join(out,'sheets',id+'.jpg')
  const left=ids.filter(id=>again||open(done.get(id))||(sheets&&!done.get(id).error&&!existsSync(picture(id)))),runs=inRuns(left),started=Date.now()
  let count=0
  const live=new Set<{kill():void}>(),kill=()=>{for(const renderer of live)renderer.kill()}
  process.once('exit',kill)
  async function worker(index){
    const profiles=path.join(out,'.browser'+index)
    let renderer=null,used=0
    const start=()=>{renderer=create({root,profiles});live.add(renderer);used=0}
    const stop=async()=>{
      const old=renderer
      renderer=null
      if(!old)return
      await old.close().catch(()=>{})
      live.delete(old)
      await rm(profiles,{recursive:true,force:true,maxRetries:4,retryDelay:250}).catch(()=>{})
    }
    try{
      for(let run;(run=runs.shift());)for(const id of run){
        if(await busy()){
          await stop()
          while(await busy())await new Promise(resolve=>setTimeout(resolve,rest))
        }
        let row
        // A browser can fail to start or drop out on a busy computer. Only
        // what fails twice is the fault of the effect.
        for(let tries=0,starts=0;tries<2&&open(row);tries++)try{
          if(!renderer)start()
          const {sheet,...numbers}=await survey(renderer,id,sheets)
          if(sheet)await writeFile(picture(id),sheet)
          row={id,...numbers}
        }catch(error){
          row={id,error:error.message.slice(0,600),...(error.hang?{hang:true}:{})}
          await stop()
          if(error.code==='needs_browser')throw error
          // The computer was too busy to start a browser at all.
          if(/DevTools in time|browser exited|CDP connection (timed out|failed)|Render page (navigation|closed)/.test(error.message)){
            if(++starts>8)throw error
            tries--
            await new Promise(resolve=>setTimeout(resolve,rest*starts))
          }
        }
        await appendFile(file,JSON.stringify(row)+'\n')
        done.set(id,row)
        if(++count%50===0)log(count+' / '+left.length+' · '+Math.round((Date.now()-started)/1000)+' s')
        // A browser that has seen hundreds of effects keeps their programs.
        if(++used>=240)await stop()
      }
    }finally{await stop()}
  }
  const results=await Promise.allSettled(Array.from({length:workers},(_,i)=>worker(i)))
  process.off('exit',kill)
  const failed=results.find(r=>r.status==='rejected')
  if(failed)throw failed.reason
  return done
}

async function main(args){
  const option=name=>{const i=args.indexOf(name);return i<0?null:args[i+1]}
  const out=path.resolve(option('--out')??path.join(root,'build','look'))
  const records=new Map(effects.map(e=>[e.id,e]))
  const ids=parseIds(option('--ids'),effects.map(e=>e.id))
  const rule={...limits,...(option('--limits')?JSON.parse(await readFile(option('--limits'),'utf8')):{})}
  // The rest of the computer comes first. The browser inherits it.
  try{os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{/* not allowed here */}
  // Leaving early still closes the browsers.
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>process.exit(1))
  const judged=args.includes('--judge'),named=option('--ids')!=null
  if(args.includes('--fresh')&&!judged&&!named)await rm(path.join(out,'surveys.jsonl'),{force:true})
  const surveys=judged?await readSurveys(path.join(out,'surveys.jsonl')):
    await look({ids,out,again:named,workers:Math.max(1,Math.min(4,Number(option('--workers')??2))),sheets:args.includes('--sheets')})
  await writeFile(path.join(out,'report.json'),JSON.stringify(report(surveys,records,rule))+'\n')
  const result=report(new Map(ids.filter(id=>surveys.has(id)).map(id=>[id,surveys.get(id)])),records,rule)
  console.log(result.effects+' effects, '+result.clean+' without a finding → '+path.join(out,'report.json'))
  console.log(Object.entries(result.counts).filter(([,n])=>n).map(([code,n])=>code+' '+n).join(' · '))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main(process.argv.slice(2))
