import {execFile} from 'node:child_process'
import {access,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
import {inflateSync} from 'node:zlib'
import * as api from '../src/api/index.js'

const run=promisify(execFile)
const executable='eteru-vfx-parity'+(process.platform==='win32'?'.exe':'')
const binary=()=>process.env.VFX_BEVY_PARITY||fileURLToPath(new URL('../build/bevy-parity/debug/'+executable,import.meta.url))
const input={ref:{anyOf:[{type:'string'},{type:'integer'}]},doc:{type:'object'},revision:{type:'string'},settings:{type:'object'}}
const common={times:{type:'array',minItems:1,maxItems:8,items:{type:'number',minimum:0}},
  tolerance:{type:'integer',minimum:0,maximum:255,default:8}}
const tool=(name,title,description,properties,required=[])=>({name,title,description,annotations:{readOnlyHint:true,openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,properties,required}})
const side={type:'object',properties:input,additionalProperties:false}
export const compareTools=[
  tool('vfx_compare','Visual diff','Render two document versions at the same seconds. Each PNG row shows A, B and amplified absolute differences.',
    {...common,left:side,right:side,size:{type:'integer',minimum:96,maximum:512}},['left','right']),
  tool('vfx_bevy_parity','Bevy parity','Run the exported Bevy 0.20 WESL material offscreen and compare with Three.js, or supply matching native Bevy RGBA PNG captures and times.',
    {...input,...common,tile:{enum:[128,192,256,320,384,512]},columns:{enum:[4,6,8]},interpolate:{type:'boolean'},
      contact:{type:'number',description:'Pin the exact impact in seconds in the Bevy atlas.'},
      captures:{type:'array',minItems:1,maxItems:8,items:{type:'object',required:['time','png'],properties:{
        time:{type:'number',minimum:0},png:{type:'string',description:'Base64 RGBA8 PNG from the game, same camera and transparent or black background.'}}}}})
]

const rounded=n=>Math.round(n*10000)/10000
const linear=Array.from({length:256},(_,i)=>i/255<=.04045?i/3294.6:((i/255+.055)/1.055)**2.4)
const srgb=x=>Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055))
// A row is keyed by 8-bit source alpha. At most 64 KiB covers every
// possible channel/alpha pair, using the same conversion as the exporter.
const rows=new Array(256)
function blackRow(alpha){
  return rows[alpha]??=Uint8Array.from(linear,x=>srgb(x*alpha/255))
}

// Bevy samples the sRGB atlas in linear light and blends over black.
export function blackFrame({width,height,data}){
  const out=new Uint8Array(width*height*4)
  for(let i=0;i<out.length;i+=4){
    const row=blackRow(data[i+3])
    out[i]=row[data[i]]
    out[i+1]=row[data[i+1]]
    out[i+2]=row[data[i+2]]
    out[i+3]=255
  }
  return {width,height,data:out}
}
export function comparePixels(a,b,tolerance=8){
  const {width,height}=a
  if(width!==b.width||height!==b.height||a.data.length!==b.data.length)throw Error('Frame dimensions differ')
  const data=new Uint8Array(a.data.length)
  let changed=0,peak=0,total=0,squared=0,signal=0,leftVisible=0,rightVisible=0
  for(let i=0;i<data.length;i+=4){
    let delta=0,left=false,right=false
    for(let c=0;c<3;c++){
      const av=a.data[i+c],bv=b.data[i+c],v=Math.abs(av-bv)
      left||=av>2;right||=bv>2
      delta=Math.max(delta,v)
      total+=v;squared+=v*v
    }
    if(left||right)signal++
    if(left)leftVisible++
    if(right)rightVisible++
    if(delta>tolerance)changed++
    peak=Math.max(peak,delta)
    data[i]=Math.min(255,delta*5)
    data[i+1]=Math.min(255,delta*2)
    data[i+2]=Math.min(255,delta*.65)
    data[i+3]=255
  }
  const pixels=width*height
  return {heat:{data,width,height},stats:{mae:rounded(total/(pixels*3)),rmse:rounded(Math.sqrt(squared/(pixels*3))),
    maxDelta:peak,changedPixels:changed,changedPercent:rounded(100*changed/pixels),visiblePixels:signal,leftVisible,rightVisible,
    result:!signal?'empty':!leftVisible||!rightVisible?'missing-side':changed?'different':'within-tolerance'}}
}
function timesFor(times,duration){
  const list=times??[.2,.45,.75].map(p=>p*duration)
  if(!Array.isArray(list)||!list.length||list.length>8||list.some(t=>!Number.isFinite(t)||t<0||t>duration+.000001))
    throw Error('Provide 1 to 8 times in seconds within both clips (up to '+duration+' s)')
  return list
}
export async function comparison(left,right,times,tolerance,meta){
  if(!Number.isInteger(tolerance)||tolerance<0||tolerance>255)throw Error('Invalid RGB tolerance')
  const {width,height}=left[0],stride=width*3*4
  const pixels=new Uint8Array(stride*height*times.length)
  const metrics=times.map((time,i)=>{
    const a=left[i],b=right[i]
    const {heat,stats}=comparePixels(a,b,tolerance)
    for(const [col,frame] of [a,b,heat].entries()){
      for(let y=0;y<height;y++)pixels.set(frame.data.subarray(y*width*4,(y+1)*width*4),(i*height+y)*stride+col*width*4)
    }
    return {time,...stats}
  })
  const data={...meta,width,height,tolerance,metrics,hasSignal:metrics.some(row=>row.visiblePixels>0),
    withinTolerance:metrics.every(m=>m.result==='within-tolerance')}
  const png=await api.encodePng({width:width*3,height:height*times.length,data:pixels})
  return {text:JSON.stringify(data),data,images:[{mimeType:'image/png',data:Buffer.from(png).toString('base64')}]}
}

async function nativePng(capture){
  const bytes=Buffer.from(capture.png,'base64')
  if(bytes.length<33||bytes.readBigUInt64BE()!==0x89504e470d0a1a0an)throw Error('Invalid capture PNG')
  const {width,height}=api.pngSize(bytes)
  if(!width||!height||width>2048||height>2048||width*height>2073600)throw Error('Capture exceeds 1080p pixel budget')
  const compressed=[]
  for(let i=8;i+12<=bytes.length;){
    const len=bytes.readUInt32BE(i)
    if(i+12+len>bytes.length)throw Error('Truncated capture PNG')
    if(bytes.toString('ascii',i+4,i+8)==='IDAT')compressed.push(bytes.subarray(i+8,i+8+len))
    i+=12+len
  }
  const length=(width*4+1)*height
  if(inflateSync(Buffer.concat(compressed),{maxOutputLength:length}).length!==length)throw Error('Expected RGBA8 PNG')
  return api.decodePng(bytes)
}

async function bevyPlayback(folder,files,spec,times){
  const {interpolate,duration,loop}=spec,edge=spec.size-2*spec.pad
  const dir=await mkdtemp(path.join(folder,'.parity-'))
  try{
    await mkdir(path.join(dir,'assets'))
    for(const name of ['effect.wesl','atlas.png']){
      const file=files.find(f=>f.name.endsWith('/'+name))
      if(!file)throw Error('Missing Bevy export file: '+name)
      await writeFile(path.join(dir,'assets',name),file.data)
    }
    const {stderr}=await run(binary(),[edge,duration,+loop,+interpolate,...times].map(String),
      {cwd:dir,timeout:85000,windowsHide:true,maxBuffer:2<<20,env:{...process.env,BEVY_ASSET_ROOT:dir,RUST_LOG:'error'}})
    if(/ERROR|shader compilation failed/i.test(stderr))throw Error(stderr.slice(-700))
    const result=[]
    for(let i=0;i<times.length;i++){
      const data=await readFile(path.join(dir,'frame-'+i+'.rgba'))
      if(data.length!==edge*edge*4)throw Error('Incomplete Bevy readback')
      result.push({width:edge,height:edge,data})
    }
    return result
  }finally{await rm(dir,{recursive:true,force:true,maxRetries:3})}
}
const span=s=>s.duration/(s.rate*s.energy)
export function createCompareHandlers({source,ctx,renderer,workspace}){
  const settings=async args=>api.settings(await source(args),args.settings??{},ctx)
  const draw=({resolved,state},times,width,height)=>renderer().render({doc:resolved,settings:state,times,width,height,transparent:true})
  return {
    async vfx_compare({left,right,size=256,times,tolerance=8}){
      if(!Number.isInteger(size)||size<96||size>512)throw Error('Size must be 96–512 px')
      const a=await settings(left),b=await settings(right)
      const list=timesFor(times,Math.min(span(a.state),span(b.state)))
      const first=await draw(a,list,size,size),second=await draw(b,list,size,size)
      return comparison(first.map(blackFrame),second.map(blackFrame),list,tolerance,
        {mode:'threejs',columns:[a.resolved.name,b.resolved.name,'Absolute difference']})
    },
    async vfx_bevy_parity(args){
      const {times,tile=256,columns=4,tolerance=8,captures}=args
      if(captures){
        if(!Array.isArray(captures))throw Error('Expected timed PNG captures')
        const doc=await settings(args)
        const list=timesFor(captures.map(c=>c.time),span(doc.state))
        if(times&&JSON.stringify(list)!==JSON.stringify(times))throw Error('Capture timestamps do not match')
        const right=await Promise.all(captures.map(nativePng))
        const {width,height}=right[0]
        if(width*height*list.length>4194304||right.some(r=>r.width!==width||r.height!==height))throw Error('Match dimensions and limit total capture area to 4 MP')
        const left=await draw(doc,list,width,height)
        return comparison(left.map(blackFrame),right.map(blackFrame),list,tolerance,
          {mode:'supplied-captures',columns:['Three.js','Bevy capture','Absolute difference']})
      }
      if(![128,192,256,320,384,512].includes(tile)||![4,6,8].includes(columns))throw Error('Invalid atlas layout')
      await access(binary()).catch(()=>{throw Error('Build the Bevy helper with npm run bevy:build or configure VFX_BEVY_PARITY.')})
      let request
      const {files,spec}=await api.exportDoc(await source(args),'bevy',{settings:args.settings,size:tile,columns,
        interpolate:args.interpolate,contact:args.contact,unpack:true,frames:async input=>{request=input;return renderer().render(input)}},ctx)
      const list=timesFor(times,spec.duration)
      const left=await renderer().render({...request,times:list})
      const right=await bevyPlayback(workspace.root,files,spec,list)
      if(!right.some(f=>f.data.some((v,i)=>i%4!==3&&v>2))&&left.some(f=>blackFrame(f).data.some((v,i)=>i%4!==3&&v>12)))
        throw Error('Bevy returned no visible effect. Check the material and chosen atlas resolution.')
      return comparison(left.map(blackFrame),right,list,tolerance,{mode:'bevy-flipbook',bevy:'0.20.1',
        columns:['Three.js','Bevy WESL','Absolute difference'],atlas:{size:tile,frames:spec.frames,interpolate:spec.interpolate,contact:spec.contact}})
    }
  }
}
