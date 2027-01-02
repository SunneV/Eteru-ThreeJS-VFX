import * as api from '../src/api/index.js'
import {blackFrame} from './compare.mjs'
import {judge,score} from './look.mjs'
import {createPerformanceHandlers} from './performance.mjs'
export const reviewTool={
  name:'vfx_review',title:'Review a spell over time',
  annotations:{readOnlyHint:true,openWorldHint:false},
  description:'Inspect transparent contact frames. Add sides:true to judge a single effect over its whole take, from five sides and with two other seeds. Use final:true with a stated purpose for the required delivery check, including the sides and a 1080p playback profile. Inspect the returned frames before reporting success.',
  inputSchema:{type:'object',additionalProperties:false,properties:{
    ref:{anyOf:[{type:'string'},{type:'integer'}]},revision:{type:'string'},doc:{type:'object'},settings:{type:'object'},
    contact:{type:'number',minimum:0,description:'Override impact time in seconds.'},
    sides:{type:'boolean',default:false,description:'Look for a flat, cropped, burnt out, late, cut off or seed-blind effect.'},
    final:{type:'boolean',default:false},purpose:{type:'string',minLength:3,maxLength:240},
    budget_ms:{type:'number',exclusiveMinimum:0},draw_call_budget:{type:'integer',minimum:1,maximum:100000},
    size:{type:'integer',minimum:96,maximum:512,default:256}
  }}
}
const round=n=>+n.toFixed(5)
export function reviewTimes(doc,duration,contact?){
  const cue=doc.beats?.find(b=>/^(impact|contact|hit)$/i.test(b.id))?.at??
    doc.cameraTrack?.at??doc.events?.find(e=>e.type==='impact')?.at
  const impact=contact??(cue===undefined?null:cue*duration)
  if(impact!==null&&(!Number.isFinite(impact)||impact<0||impact>duration))throw Error('Contact must be inside the take')
  const step=Math.min(1/30,duration*.05)
  const base=[.06,.22,.46,.68,.85,.98].map(p=>p*duration)
  if(impact!=null)base.push(impact-step,impact,impact+step)
  const times=[...new Set(base.filter(t=>t>=0&&t<=duration).map(round))].sort((a,b)=>a-b)
  return {times,contact:impact==null?null:round(impact)}
}

export function inspectFrame(frame,previous?){
  const {width:w,height:h,data}=frame
  let x0=w,x1=-1,y0=h,y1=-1,visible=0,edge=0,white=0,change=0,energy=0
  for(let i=0;i<data.length;i+=4){
    const p=i/4,x=p%w,y=Math.floor(p/w),hi=Math.max(data[i],data[i+1],data[i+2])
    if(previous)change+=Math.max(...[0,1,2].map(c=>Math.abs(previous.data[i+c]-data[i+c])))
    if(hi<8)continue
    visible++
    energy+=hi
    if(Math.min(data[i],data[i+1],data[i+2])>=250)white++
    if(!x||!y||x===w-1||y===h-1)edge++
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
  }
  return {visiblePixels:visible,coveragePercent:round(100*visible/(w*h)),edgePixels:edge,
    whitePercentOfEffect:visible?round(100*white/visible):0,bounds:visible?[x0,y0,x1,y1]:null,
    energy:round(energy/(255*w*h)),change:previous?round(change/(255*w*h)):null}
}
export function qualityChecks(metrics,contact?){
  const checks=[]
  const warn=(code,frames,detail)=>{if(frames.length)checks.push({code,times:frames.map(f=>f.time),detail})}
  const lit=metrics.filter(m=>m.visiblePixels>0)
  if(!lit.length)warn('empty',metrics,'No visible effect in any sampled frame. Verify camera, layer windows and references.')
  else{
    warn('contact-empty',metrics.filter(m=>m.time===contact&&!m.visiblePixels),'No signal at contact. Check the impact window and visibility.')
    warn('touches-edge',lit.filter(m=>m.edgePixels>=3),'Inspect the crop. An intentional screen-filling effect can touch the border.')
    warn('white-core',lit.filter(m=>m.whitePercentOfEffect>25&&m.coveragePercent>1),'Check highlight detail before increasing emission or bloom.')
    if(metrics.length>1&&metrics.slice(1).every(m=>m.change===0))warn('static',metrics,'No measured motion. Verify whether this should be a still.')
  }
  return checks
}
export function qualityStatus(checks,profile){
  const {budget,overdraw}=profile.summary
  if(checks.some(c=>c.level==='fault'||['empty','contact-empty','static'].includes(c.code)))return 'revise'
  if(budget.timeExceeded||budget.drawCallsExceeded)return 'budget-exceeded'
  if(!profile.gpu.available||profile.backend.software)return 'gpu-unverified'
  if(checks.length||overdraw.saturated||overdraw.onCovered>4)return 'needs-review'
  return 'measured'
}
// Only a single effect can be turned around and given other seeds. A preset with
// extra layers is one too: the editor plays it from its settings alone.
async function sidesOf(doc,state,duration,renderer){
  const preset=!!api.legacyShape(doc).main
  if(!preset&&doc.level!=='effect')return {look:{skipped:'Only a single effect can be judged from its sides. Look at the layers one by one.'}}
  // An effect that breaks here still gets its contact sheet.
  const {sheet,...survey}=await renderer.look({doc:preset?null:doc,settings:state,duration,seeds:[1,2].map(n=>(state.seed??0)+n),sheet:true})
    .catch(error=>({error:error.message.slice(0,600),hang:!!error.hang}))
  const findings=judge(survey,doc.taxonomy)
  return {sheet,look:{score:score(findings),findings,...(survey.error?{}:{peak:survey.peak,seen:survey.seen,views:survey.views,
    sheet:'Top: the take. Bottom: the peak from the front, the right and above, then with another seed.'})}}
}
export function reviewHandler(deps){
  const {source,ctx,renderer}=deps
  return async args=>{
    const {size=256}=args
    if(args.final&&(typeof args.purpose!=='string'||args.purpose.trim().length<3||args.purpose.length>240))
      throw Error('State the intended action and visual outcome in purpose for final review.')
    if(!Number.isInteger(size)||size<96||size>512)throw Error('Review size must be 96–512 px')
    const original=await source(args)
    const {resolved:doc,state}=await api.settings(original,args.settings??{},ctx)
    const duration=state.duration/(state.rate*state.energy)
    const {times,contact}=reviewTimes(doc,duration,args.contact)
    const seen=args.sides||args.final?await sidesOf(doc,state,duration,renderer()):null
    const frames=(await renderer().render({doc,settings:state,times,width:size,height:size,transparent:true})).map(blackFrame)
    const metrics=frames.map((frame,i)=>({time:times[i],...inspectFrame(frame,frames[i-1])}))
    const checks=qualityChecks(metrics,contact)
    const sheet=api.composeAtlas(frames,{size,pad:0,columns:3,rows:Math.ceil(frames.length/3)})
    const baseData={name:doc.name,contact,duration,times,metrics,checks,hasSignal:metrics.some(row=>row.visiblePixels>0),
      note:'Judgment requires viewing the frames. Samples use the isolated effect over black.'}
    const data:typeof baseData & {look?:import('../src/core/capabilities.js').Capabilities<Awaited<ReturnType<typeof sidesOf>>['look']>,quality?:unknown}=baseData
    const images=[{mimeType:'image/png',data:Buffer.from(await api.encodePng(sheet)).toString('base64')}]
    if(seen){
      data.look=seen.look
      checks.push(...('findings' in seen.look?seen.look.findings??[]:[]).filter(f=>f.level!=='note')
        .map(({code,level,hint,at})=>({code:'look-'+code,level,times:at==null?[]:[at],detail:hint})))
      if(seen.sheet)images.push({mimeType:'image/jpeg',data:Buffer.from(seen.sheet).toString('base64')})
    }
    if(args.final){
      const {data:profile,images:maps}=await createPerformanceHandlers(deps).vfx_profile({
        doc:original,settings:args.settings,times,width:1920,height:1080,playback_fps:60,repeats:2,
        budget_ms:args.budget_ms,draw_call_budget:args.draw_call_budget
      })
      data.quality={purpose:args.purpose,status:qualityStatus(checks,profile),profile,visualInspectionRequired:true}
      images.push(...maps)
    }
    return {data,text:JSON.stringify(data),images}
  }
}
