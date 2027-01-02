import * as api from '../src/api/index.js'
import {BLOCK_CATALOG} from '../src/blocks/catalog.js'

const integer=(minimum,maximum,value)=>({type:'integer',minimum,maximum,default:value})
const input={
  ref:{anyOf:[{type:'string'},{type:'integer',minimum:1}]},doc:{type:'object'},
  revision:{type:'string'},settings:{type:'object'},
  width:integer(64,1920,640),height:integer(64,1080,360),
  times:{type:'array',minItems:1,maxItems:24,items:{type:'number',minimum:0},description:'Sample seconds. Omit frames when supplying times.'},
  frames:integer(1,24,6),repeats:integer(1,5,1),heatmap:{type:'boolean',default:true},
  playback_fps:{type:'integer',minimum:1,maximum:240,description:'Prime each sample one frame earlier to measure playback. Omit to include the cost of seeking between samples.'},
  budget_ms:{type:'number',exclusiveMinimum:0,default:16.67},draw_call_budget:integer(1,100000,120)
}
const extra={save_as:{type:'string'},factor:{type:'number',minimum:.25,maximum:.95,
  description:'Fraction of secondary particle density to retain. Defaults depend on measured pressure.'}}
const schema=properties=>({type:'object',additionalProperties:false,properties})
export const performanceTools=[
  {name:'vfx_profile',title:'Profile WebGL frames',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Measure full-stage CPU submission, synchronized wall time, draw calls, geometry, and GPU timer queries when available. Return VFX overdraw statistics and the busiest sample as a PNG heatmap. Give ref or doc.',
    inputSchema:schema(input)},
  {name:'vfx_optimize',title:'Measure and reduce VFX work',annotations:{readOnlyHint:false,openWorldHint:false},
    description:'Profile a document, reduce secondary particle counts, measure again at identical times and check image drift. Propose only a verified reduction. References changed in a proposal are detached locally. The source remains intact.',
    inputSchema:schema({...input,...extra})}
]

const round=n=>Math.round(n*1e5)/1e5
const average=values=>round(values.reduce((a,b)=>a+b,0)/values.length)
const p95=values=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1]
const invalid=message=>{throw Object.assign(Error(message),{code:'invalid'})}

function options(args,seconds,compare){
  const opts:{frames?:number}={}
  for(const [key,field] of Object.entries<import('../src/core/capabilities.js').VariantValue<typeof input>>(input)){
    if(field.default===undefined)continue
    const n=args[key]===undefined?field.default:args[key]
    if(field.type==='boolean'?typeof n!=='boolean':
      !Number.isFinite(n)||field.type==='integer'&&!Number.isInteger(n)||
      n<field.minimum||n>field.maximum||n<=field.exclusiveMinimum)invalid('Invalid profile option '+key)
    opts[key]=n
  }
  if(args.times!==undefined&&args.frames!==undefined)invalid('Choose times or frames.')
  const times=args.times===undefined?Array.from({length:opts.frames},(_,i)=>round((i+.5)*seconds/opts.frames)):args.times
  if(!Array.isArray(times)||!times.length||times.length>24||times.some(t=>!Number.isFinite(t)||t<0||t>seconds+.00001))
    invalid('Give 1 to 24 samples in seconds from 0 to '+seconds+'.')
  if(compare&&args.factor!==undefined&&(!Number.isFinite(args.factor)||args.factor<.25||args.factor>.95))
    invalid('factor must be between 0.25 and 0.95.')
  const fps=args.playback_fps
  if(fps!==undefined&&(!Number.isInteger(fps)||fps<1||fps>240))invalid('Invalid playback_fps')
  return {...opts,times,compare,playbackFps:fps}
}

const measures=['cpuMs','syncedMs','gpuMs','drawCalls','triangles','lines','points'] as const
type Measures=Partial<Record<typeof measures[number],number|null>>
interface PerformanceSummary extends Measures {
  p95:Measures
  overdraw?:Record<string,number>
  budget?:{ms:number,drawCalls:number,timeSource:string,timeExceeded:boolean,drawCallsExceeded:boolean}
}
function reduceRows(rows):PerformanceSummary{
  const summary:Measures={},tail:Measures={}
  for(const key of measures){
    const values=rows.map(row=>row[key])
    const ok=values.every(Number.isFinite)
    summary[key]=ok?average(values):null
    tail[key]=ok?round(p95(values)):null
  }
  return {...summary,p95:tail}
}

export function summarizeProfile(report,opts){
  const {timings,overdraw,gpu}=report
  const {times,width,height,repeats}=opts
  if(timings.length!==times.length*repeats||overdraw.length!==times.length)
    throw Error('Incomplete WebGL profile')
  if(!gpu.available)for(const sample of timings)sample.gpuMs=null
  const summary=reduceRows(timings)
  const mean=key=>average(overdraw.map(o=>o[key]))
  const max=key=>Math.max(...overdraw.map(o=>o[key]))
  summary.overdraw={fragments:mean('fragments'),transparent:mean('transparent'),pixels:mean('pixels'),
    coverage:mean('coverage'),mean:mean('mean'),onCovered:mean('onCovered'),overlap:mean('overlap'),
    peak:max('peak'),maxFragments:max('fragments'),saturated:max('saturated'),
    drawCalls:mean('drawCalls'),triangles:mean('triangles')}
  const timeSource=summary.gpuMs===null?'syncedMs':'gpuMs'
  summary.budget={ms:opts.budget_ms,drawCalls:opts.draw_call_budget,timeSource,
    timeExceeded:summary.p95[timeSource]>opts.budget_ms,
    drawCallsExceeded:summary.p95.drawCalls>opts.draw_call_budget}
  const frames=overdraw.map((row,i)=>{
    const draws=timings.filter((_,index)=>index%times.length===i)
    const {t,...vfx}=row
    const {p95:tail,...cost}=reduceRows(draws)
    return {t,...cost,overdraw:vfx}
  })
  const heatmap={included:Boolean(report.heatmapPng),time:report.peakTime,
    source:'WebGL2 VFX fragment writes, RGBA8, single sample',
    legend:{navy:0,blue:1,cyan:'2–3',amber:'4–7',red:'8–15',pink:'16–31',white:'32–255'}}
  const notes=[]
  if(!gpu.available)notes.push('GPU timing unavailable. Synchronized time includes a blocking 1-pixel readback.')
  if(report.backend.software)notes.push('Software WebGL renderer. Timings do not represent a hardware GPU.')
  if(summary.overdraw.saturated)notes.push('At least one pixel reached 255. Fragment totals are lower bounds.')
  if(summary.budget.drawCallsExceeded)notes.push('The stage exceeds the draw-call budget. Inspect repeated layers and material switches.')
  if(summary.overdraw.onCovered>4)notes.push('Covered pixels average more than four writes. Inspect transparent particle sizes and density.')
  const sampling=opts.playbackFps?{mode:'playback',fps:opts.playbackFps}:{mode:'seek'}
  return {width,height,times,repeats,sampling,backend:report.backend,gpu,summary,frames,heatmap,notes}
}

const decorative=new Set(['blk-spark-burst','blk-ember-stream','blk-fracture-debris'])
const blocks=new Map(BLOCK_CATALOG.map(block=>[block.id,block.params]))
async function candidate(doc,factor,ctx){
  const changes=[],detached=[]
  async function visit(node,path){
    const kind=node.render?.kind
    if(kind){
      const params=node.render.params??{}
      type CountSpec={default:number,minimum?:number}
      const fields:[string,CountSpec][]=kind.startsWith('blk-')?Object.entries<CountSpec>(blocks.get(kind)??{}).filter(([key])=>
        /^(spark|shard|droplet|ember|mote|wisp|dust|puff)Count$/.test(key)||key==='count'&&decorative.has(kind)):
        [['density',{default:1,minimum:.1}]]
      for(const [key,spec] of fields){
        const prev=params[key]??spec.default
        if(!Number.isFinite(prev))continue
        const value=Math.max(spec.minimum??1,key==='density'?Math.round(prev*factor*100)/100:Math.round(prev*factor))
        if(value>=prev)continue
        node.render.params={...node.render.params,[key]:value}
        changes.push({path:path+'/render/params/'+key,from:prev,to:value})
      }
      return
    }
    const group=node.layers?'layers':'actors'
    for(const [i,row] of (node[group]??[]).entries()){
      if(row.mod||row.mute||row.rig)continue
      const child=row.use?await api.get(row.use,ctx):row.effect??row.composition
      if(!child)continue
      const rowPath=path+'/'+group+'/'+i
      const count=changes.length
      await visit(child,rowPath+'/'+child.level)
      if(row.use&&changes.length>count){
        const {id,key,format,...inline}=child
        if(id!==undefined)inline.origin??='fx:'+id
        row[child.level]=inline
        detached.push({path:rowPath,ref:row.use})
        row.from=row.use
        delete row.use
      }
    }
  }
  const copy=structuredClone(doc)
  await visit(copy,'')
  if(!changes.length)return null
  const field=doc.render?'render':doc.layers?'layers':'actors'
  const edit=await api.edit(doc,{[field]:copy[field]},ctx)
  return {...edit,changes,detached}
}

export function verify(before,after,original,optimized){
  if(original.length!==before.frames.length||optimized.length!==original.length)throw Error('Missing comparison images')
  const errors=original.map((text,i)=>{
    const a=Buffer.from(text,'base64'),b=Buffer.from(optimized[i],'base64')
    if(a.length!==64*36*4||b.length!==a.length)throw Error('Malformed comparison image')
    let error=0
    for(let j=0;j<a.length;j++)error+=Math.abs(a[j]-b[j])
    return error/a.length/255
  })
  const a=before.summary,b=after.summary
  const delta={fragments:round(b.overdraw.fragments-a.overdraw.fragments),
    triangles:round(b.overdraw.triangles-a.overdraw.triangles),drawCalls:round(b.overdraw.drawCalls-a.overdraw.drawCalls),
    gpuMs:a.gpuMs===null||b.gpuMs===null?null:round(b.gpuMs-a.gpuMs)}
  const reduced=delta.fragments<0||delta.triangles<0||delta.drawCalls<0
  const timingRegression=delta.gpuMs!==null&&before.repeats>=2&&
    delta.gpuMs>Math.max(.25,a.gpuMs*.2)&&b.p95.gpuMs>a.p95.gpuMs
  const noRegression=delta.fragments<=0&&delta.triangles<=0&&delta.drawCalls<=0&&!timingRegression
  const coverageRetained=before.frames.every((f,i)=>after.frames[i].overdraw.pixels>=f.overdraw.pixels*.6)
  const maxFrameError=Math.max(...errors)
  const image={width:64,height:36,meanAbsoluteError:average(errors),maxFrameError:round(maxFrameError),coverageRetained}
  const hasSignal=before.frames.some(frame=>frame.overdraw.pixels>0)
  const pass=hasSignal&&reduced&&noRegression&&coverageRetained&&maxFrameError<=.06
  const timing=delta.gpuMs===null?'GPU comparison unavailable.':
    delta.gpuMs>=0?'No GPU time saving was measured.':'Sampled GPU time decreased. Confirm on the target device.'
  return {pass,reduced,noRegression,timingRegression,delta,image,timing,hasSignal,
    reason:pass?'VFX work counters fell and the sampled image checks passed.':
      !hasSignal?'No visible VFX coverage. Choose frames inside the effect.':
      !reduced?'No measured reduction in fragment writes, triangles or calls.':
        timingRegression?'Repeated GPU samples regressed.':
          !noRegression?'Another geometry or fragment counter increased.':'Image drift or coverage loss exceeded the comparison limits.'}
}

export function createPerformanceHandlers({source,ctx,propose,renderer}){
  async function profile(doc,args,compare=false){
    const {resolved,state}=await api.settings(doc,args.settings??{},ctx)
    const seconds=state.duration/(state.rate*state.energy)
    const opts=options(args,seconds,compare)
    const report=await renderer().profile({...opts,settings:state,doc:resolved})
    const data=summarizeProfile(report,opts)
    const images=report.heatmapPng?[{data:report.heatmapPng,mimeType:'image/png'}]:[]
    return {data,images,thumbnails:report.thumbnails}
  }
  return {
    async vfx_profile(args){
      const {data,images}=await profile(await source(args),args)
      return {data,images,text:JSON.stringify(data)}
    },
    async vfx_optimize(args){
      if(args.settings?.density!==undefined)invalid('Set density in the source document so the comparison uses both document values.')
      const doc=await source(args)
      const before=await profile(doc,args,true)
      const {summary}=before.data
      const pressure=summary.budget.timeExceeded||summary.budget.drawCallsExceeded||summary.overdraw.onCovered>4
      const factor=args.factor??(pressure?.65:.82)
      const edit=await candidate(doc,factor,ctx)
      const data={before:before.data,summary,factor,changes:edit?.changes??[],detached:edit?.detached??[]}
      const unverified=reason=>{
        const out={...data,proposal:false,reason}
        return {data:out,text:JSON.stringify(out),images:before.images}
      }
      if(!edit)return unverified('No adjustable decorative particle count or density was found.')
      if(!edit.validation.ok)return unverified('The candidate was rejected by document validation.')
      const after=await profile(edit.doc,{...args,frames:undefined,times:before.data.times},true)
      const verification=verify(before.data,after.data,before.thumbnails,after.thumbnails)
      Object.assign(data,{after:after.data,verification})
      if(!verification.pass)return unverified(verification.reason)
      const result=await propose(args,edit.doc,{...data,summary:after.data.summary})
      return {...result,images:[...before.images,...after.images]}
    }
  }
}
