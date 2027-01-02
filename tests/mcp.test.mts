import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {readFile,rm,stat} from 'node:fs/promises'
import path from 'node:path'
import {createInterface} from 'node:readline'
import {inflateRawSync} from 'node:zlib'
import * as api from '../src/api/index.js'
import {layout,portFiles} from '../src/export/atlas.js'
import {createHandlers} from '../mcp/tools.mjs'

// Browser-dependent checks (preview, engine ZIPs, comparison with the
// editor's own makePort) run only with VFX_BROWSER_TESTS=1.
const browser=process.env.VFX_BROWSER_TESTS==='1'
const workspace=path.resolve('.vfx-workspace','test-mcp-'+process.pid)
const palette=['#1b0b3a','#ff5a1f','#fff2b0']
function readZip(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),out=new Map()
  for(let at=0;view.getUint32(at,true)===0x04034b50;){
    const method=view.getUint16(at+8,true),size=view.getUint32(at+18,true),n=view.getUint16(at+26,true),extra=view.getUint16(at+28,true)
    const name=new TextDecoder().decode(bytes.subarray(at+30,at+30+n)),data=bytes.subarray(at+30+n+extra,at+30+n+extra+size)
    out.set(name,method===8?new Uint8Array(inflateRawSync(data)):data)
    at+=30+n+extra+size
  }
  return out
}
interface ToolReply {
  isError:boolean
  content:{type:string,text?:string,data?:string}[]
  structuredContent:{
    items?:unknown[]
    doc?:{name:string,origin?:string,layers?:{as:string,mod?:boolean}[]}
    files?:{path:string,bytes:number}[]
    saved?:string
    instantiable?:boolean
    drafts?:{ref:string}[]
    targets?:Record<string,{language:string,version:string}>
  }
}
interface RpcMessage {
  result?:ToolReply & {
    protocolVersion?:string
    capabilities?:object
    serverInfo?:{name:string,title:string}
    tools?:{name:string,description:string,inputSchema:{type:string}}[]
  }
  error?:{code:number}
}
function startServer(){
  const child=spawn(process.execPath,['mcp/server.mjs'],{env:{...process.env,VFX_WORKSPACE:workspace,
    VFX_BROWSER_PROFILES:process.env.VFX_BROWSER_PROFILES||path.join(workspace,'.profiles')},stdio:['pipe','pipe','pipe']})
  const waiting=new Map(),stderr=[]
  let next=0
  createInterface({input:child.stdout}).on('line',line=>{
    const message=JSON.parse(line)
    waiting.get(message.id)?.(message)
    waiting.delete(message.id)
  })
  child.stderr.on('data',chunk=>stderr.push(chunk))
  const raw=text=>child.stdin.write(text+'\n')
  const rpc=(method,params?)=>new Promise<RpcMessage>(resolve=>{
    const id=++next
    waiting.set(id,resolve)
    raw(JSON.stringify({jsonrpc:'2.0',id,method,params}))
  })
  const call=async(name,args)=>(await rpc('tools/call',{name,arguments:args})).result
  const stop=async()=>{
    if(child.exitCode===null){
      child.stdin.end()
      const exited=new Promise(resolve=>child.once('exit',resolve))
      const timer=setTimeout(()=>child.kill(),30000)
      await exited
      clearTimeout(timer)
    }
    return child.exitCode
  }
  return {rpc,call,raw,stop,waiting,stderr}
}
const inside=file=>!path.relative(workspace,file).startsWith('..')

test('MCP server over stdio: tools from search to threejs-module export',{timeout:120000},async()=>{
  const server=startServer()
  try{
    const init=await server.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'test',version:'1'}})
    assert.equal(init.result.protocolVersion,'2025-06-18')
    assert.deepEqual(init.result.capabilities,{tools:{listChanged:false}})
    assert.equal(init.result.serverInfo.name,'eteru-threejs-vfx')
    assert.equal(init.result.serverInfo.title,'Eteru VFX')
    server.raw(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'}))
    assert.equal((await server.rpc('initialize',{protocolVersion:'1999-01-01'})).result.protocolVersion,'2025-11-25')
    assert.deepEqual((await server.rpc('ping')).result,{})

    const {tools}=(await server.rpc('tools/list')).result
    assert.deepEqual(tools.map(t=>t.name),['vfx_search','vfx_get','vfx_schema','vfx_validate','vfx_edit','vfx_editor',
      'vfx_compose','vfx_preview','vfx_export','vfx_engines','vfx_capabilities','vfx_storyboard_render',
      'vfx_library','vfx_ratings','vfx_gizmo','vfx_director','vfx_variants','vfx_compare','vfx_bevy_parity','vfx_shader','vfx_profile','vfx_optimize','vfx_review','vfx_video','vfx_playback'])
    for(const tool of tools)assert.ok(tool.description.length>60&&tool.inputSchema.type==='object',tool.name)

    const found=await server.call('vfx_search',{query:'fire',limit:5})
    assert.equal(found.isError,false)
    assert.equal(found.structuredContent.items.length,5)
    assert.match(found.content[0].text,/^fx:\d+ · /)

    const got=await server.call('vfx_get',{ref:'fx:4767'})
    assert.equal(got.structuredContent.doc.name,'Heart of the Tide')
    assert.deepEqual(got.structuredContent.doc,await api.get(4767))

    const edited=await server.call('vfx_edit',{ref:4767,patch:{palette},save_as:'../../Tide Ember'})
    assert.equal(edited.isError,false,edited.content[0].text)
    assert.equal(edited.structuredContent.saved,'draft:tide-ember')
    assert.equal(edited.structuredContent.doc.origin,'fx:4767')
    assert.equal(edited.structuredContent.instantiable,true)

    const composed=await server.call('vfx_compose',{name:'Ember tide with sparks',layers:[{use:'draft:tide-ember'},{kind:'sparks'}]})
    assert.equal(composed.structuredContent.saved,'draft:ember-tide-with-sparks')
    assert.deepEqual(composed.structuredContent.doc.layers.map(l=>[l.as,!!l.mod]),[['current',false],['sparks',true]])
    assert.equal(composed.structuredContent.instantiable,true)
    const drafts=await server.call('vfx_search',{scope:'drafts'})
    assert.deepEqual(drafts.structuredContent.drafts.map(d=>d.ref),['draft:ember-tide-with-sparks','draft:tide-ember'])

    const module=await server.call('vfx_export',{ref:'draft:tide-ember',target:'threejs-module',folder:'../escape'})
    assert.equal(module.isError,false,module.content[0].text)
    const [file]=module.structuredContent.files
    assert.ok(inside(file.path)&&file.path.includes(path.join('exports','escape')))
    const code=await readFile(file.path,'utf8')
    assert.ok(/function createEffect\(/.test(code)&&code.includes(palette[1]))

    const project=await server.call('vfx_export',{ref:'draft:ember-tide-with-sparks',target:'json-project'})
    const settings=JSON.parse(await readFile(project.structuredContent.files[0].path,'utf8')).settings
    assert.deepEqual([settings.id,settings.kind,settings.mods,settings.colors],[4767,'current',['sparks'],palette])
    assert.match(project.content[0].text,/eteru-threejs-vfx-v1/)

    const free=await server.call('vfx_compose',{name:'Fireball',layers:[{use:4773},{use:'fx:4779',at:[.05,1],with:{palette:'$palette'}}]})
    assert.equal(free.structuredContent.instantiable,true)
    const freeMjs=await server.call('vfx_export',{ref:'draft:fireball',target:'threejs-module'})
    assert.equal(freeMjs.isError,false,freeMjs.content[0].text)

    assert.equal((await server.call('vfx_get',{ref:99999})).isError,true)
    assert.equal((await server.call('vfx_get',{ref:'draft:../../package'})).isError,true)
    const unknown=await server.rpc('tools/call',{name:'nope',arguments:{}})
    assert.equal(unknown.error.code,-32602)
    assert.equal((await server.rpc('bogus')).error.code,-32601)
    const parse=new Promise<RpcMessage>(resolve=>server.waiting.set(null,resolve))
    server.raw('{not json')
    assert.equal((await parse).error.code,-32700)
    const engines=await server.call('vfx_engines',{})
    assert.ok(engines.structuredContent.targets.bevy.language==='WESL'&&engines.structuredContent.targets['bevy-018'].version==='0.18')
    assert.equal(await server.stop(),0)
    const log=Buffer.concat(server.stderr).toString('utf8')
    assert.match(log,/\[Eteru VFX\] \[MCP\] vfx_get failed \S+ \d+ ms/)
    assert.doesNotMatch(log,/draft:\.\.\//)
  }finally{
    await server.stop()
    if(!browser)await rm(workspace,{recursive:true,force:true})
  }
})

test('MCP preview and storyboard render the same resolved layers from catalog and draft references',async()=>{
  const requests=[]
  const handlers=createHandlers({
    workspace:{loadDraft:async ref=>{
      assert.equal(ref,'draft:star')
      return api.get('fx:4824')
    }},
    renderer:()=>({async render({doc,width,height}){
      requests.push(doc)
      return [{width,height,data:new Uint8Array(width*height*4)}]
    }})
  })
  const doc={format:'eteru-vfx/1',level:'composition',name:'Reference check',duration:3,
    layers:[{as:'star',use:'draft:star'},{as:'water',use:'fx:4767',at:[.25,1]}]}
  const args={doc,times:[.78],size:96}
  await handlers.vfx_preview(args)
  await handlers.vfx_storyboard_render(args)
  assert.equal(requests[0].layers[0].effect?.render.kind,'legends')
  assert.ok(requests[0].layers[1].effect?.render.kind)
  assert.deepEqual(requests[0],requests[1])
  assert.equal(doc.layers[0].use,'draft:star')
})

test('browser: preview and engine exports match the editor',{skip:!browser&&'set VFX_BROWSER_TESTS=1',timeout:900000},async()=>{
  const server=startServer()
  const timings:{atlasBytesDiffering?:number,atlasMaxDelta?:number,atlasCoveredPixels?:number}={}
  const timed=async(label,run)=>{const t=performance.now();try{return await run()}finally{timings[label]=Math.round(performance.now()-t)}}
  try{
    await server.rpc('initialize',{protocolVersion:'2025-06-18'})
    const preview=await timed('preview',()=>server.call('vfx_preview',{ref:4767,frames:4,size:192}))
    assert.equal(preview.isError,false,preview.content.at(-1).text)
    assert.equal(preview.content[0].type,'image')
    const strip=Buffer.from(preview.content[0].data,'base64')
    assert.deepEqual(api.pngSize(strip),{width:768,height:192})
    const pixels=await api.decodePng(strip)
    let lit=0
    for(let i=0;i<pixels.data.length;i+=4)if(pixels.data[i]+pixels.data[i+1]+pixels.data[i+2]>60)lit++
    assert.ok(lit>1000,'preview shows the effect ('+lit+' lit pixels)')

    // Default options, as the editor's Engine shaders dialog: 8 × 8 frames of 384 px.
    const bevy=await timed('bevy',()=>server.call('vfx_export',{ref:4767,target:'bevy'}))
    assert.equal(bevy.isError,false,bevy.content[0].text)
    const zipFile=bevy.structuredContent.files.find(f=>f.path.endsWith('.zip'))
    const entries=readZip(new Uint8Array(await readFile(zipFile.path)))
    const {state}=await api.settings(4767)
    const config={...state,viewMode:'normal',shot:'fixed',repeat:false}
    const options={size:384,columns:8,interpolate:true,loop:false,range:null,target:'bevy'}
    const spec=layout(config,options)
    const expected=portFiles(config,spec,entries.get('atlas.png'),'bevy','WebGL 2')
    assert.deepEqual([...entries.keys()],expected.map(f=>f.name))
    for(const f of expected.slice(1))assert.equal(new TextDecoder().decode(entries.get(f.name)),f.data,f.name)
    assert.deepEqual(api.pngSize(entries.get('atlas.png')),{width:3072,height:3072})
    for(const f of bevy.structuredContent.files)assert.ok(inside(f.path)&&(await stat(f.path)).size===f.bytes)

    // The editor's own makePort() in the same page, same state and options.
    const {createRenderer}=await import('../mcp/render/browser.mjs')
    const renderer=createRenderer({root:path.resolve('.'),profiles:process.env.VFX_BROWSER_PROFILES||path.join(workspace,'.profiles')})
    try{
      const app=readZip(new Uint8Array(await timed('app makePort',()=>renderer.appPort(config,options))))
      assert.deepEqual([...app.keys()],[...entries.keys()])
      for(const name of app.keys())if(name!=='atlas.png')assert.equal(new TextDecoder().decode(app.get(name)),new TextDecoder().decode(entries.get(name)),name)
      const a=await api.decodePng(app.get('atlas.png')),b=await api.decodePng(entries.get('atlas.png'))
      assert.deepEqual([a.width,a.height],[b.width,b.height])
      let differ=0,max=0,covered=0
      for(let i=0;i<a.data.length;i++){
        const d=Math.abs(a.data[i]-b.data[i])
        if(d){differ++;max=Math.max(max,d)}
        if(i%4===3&&a.data[i])covered++
      }
      timings.atlasBytesDiffering=differ;timings.atlasMaxDelta=max;timings.atlasCoveredPixels=covered
      assert.ok(covered>100000,'the atlas is not empty')
      // Same frames; the editor unpremultiplies in its PNG encoder, the facade in
      // getImageData, so a channel may round one step apart.
      assert.ok(max<=1,'atlas pixels match the editor ('+differ+' bytes differ, max '+max+')')
    }finally{await renderer.close()}

    for(const target of ['bevy-018','godot','unity','unreal','all-engines']){
      const out=await timed(target,()=>server.call('vfx_export',{ref:4773,target,options:{size:128,columns:4}}))
      assert.equal(out.isError,false,out.content[0].text)
      const zip=readZip(new Uint8Array(await readFile(out.structuredContent.files.find(f=>f.path.endsWith('.zip')).path)))
      const shader={'bevy-018':'Bevy/effect.wgsl',godot:'Godot/effect.gdshader',unity:'Unity/effect.shader',unreal:'Unreal/effect.hlsl','all-engines':'Unreal/effect.hlsl'}[target]
      assert.ok(zip.has(shader)&&zip.has('atlas.png')&&zip.has('effect.json'),target)
      assert.deepEqual(api.pngSize(zip.get('atlas.png')),{width:512,height:512})
    }
    const gif=await timed('gif',()=>server.call('vfx_export',{ref:4767,target:'gif',options:{width:384,fps:12,range:[.6,.8]}}))
    assert.equal(gif.isError,false,gif.content[0].text)
    const still=await timed('png-alpha',()=>server.call('vfx_export',{ref:4767,target:'png-alpha'}))
    assert.equal(still.isError,false)
    console.log('browser timings ms',JSON.stringify(timings))
    assert.equal(await server.stop(),0)
  }finally{
    await server.stop().catch(()=>{})
    // Edge may briefly retain the profile's SQLite log after shutdown on Windows.
    await rm(workspace,{recursive:true,force:true,maxRetries:12,retryDelay:120})
  }
})
