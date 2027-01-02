import {geometryFiles} from './files.js'
import {geometrySpec} from './spec.js'

export function geometryResult(settings,bake,doc?){
  const files=geometryFiles(settings,bake,doc)
  const spec=JSON.parse(files.find(f=>f.name==='effect.json').data)
  const notes=['Animated MeshParts. Import Eteru3D.rbxmx into Workspace and press Play. Requires Roblox Mesh & Image APIs.',
    spec.frames+' poses · '+spec.triangles+' triangles · '+(spec.bytes/1048576).toFixed(2)+' MiB animation buffer',
    'Geometry, lighting, particles, cutouts and transparent sorting may differ from Three.js.']
  return {files,notes,spec}
}

export async function geometryPort(s,options,capture,doc=null){
  const plan=geometrySpec(s,options)
  const {supportsGrove,grovePort}=await import('../grove/index.js')
  if((!doc||doc.level==='effect')&&supportsGrove(s)){
    options.signal?.throwIfAborted()
    const out=await grovePort(s,plan)
    options.signal?.throwIfAborted()
    return out
  }
  return geometryResult(s,await capture(plan),doc)
}

// Entry point for arbitrary Three.js object trees. The callback poses the
// caller's object at absolute seconds and must support seeking backwards.
export async function convertThree(object,options:{name?:string,duration?:number,fps?:number,loop?:boolean,maxVertices?:number,update?:(time:number)=>void|Promise<void>,yieldToUI?:()=>void|Promise<void>}={}){
  if(!object?.isObject3D)throw TypeError('Expected a Three.js Object3D')
  const {name=object.name||'Three.js model',duration=options.update?1:0,fps=30,loop=false,maxVertices=9200}=options
  if(!Number.isFinite(duration)||duration<0||!Number.isFinite(fps)||fps<=0||fps>120)
    throw RangeError('Expected a non-negative duration and 0 < fps <= 120')
  if(!Number.isInteger(maxVertices)||maxVertices<3||maxVertices>9600)
    throw RangeError('Expected 3 to 9600 vertices')
  const frames=duration?Math.min(1440,Math.max(2,Math.ceil(duration*fps)+Number(!loop))):1
  const plan={mode:'3d',start:0,duration:duration||1,frames,loop:!!loop,maxVertices}
  const {bakeGeometry}=await import('./bake.js')
  const data=await bakeGeometry([object],plan,options)
  return geometryResult({short:String(name)},data)
}
