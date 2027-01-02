import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {buildGraphModel} from '../src/ui/nodeGraph.js'
import {SCENES} from '../src/catalog/scenes.js'
import {buildTrackRows} from '../src/ui/sequencer.js'
import {createCookingVfx} from '../src/engine/cookingVfx.js'
import {checkSeekDeterminism,createDebugGizmos} from '../src/engine/debugGizmos.js'
import {createLiveBridge,decodeDocHash,encodeDocHash,localLiveHost,parseLiveEvent,resolveLiveEndpoints} from '../src/ui/liveBridge.js'
import {clientSetup} from '../src/ui/liveSetup.js'
import {openWorkspace} from '../mcp/workspace.mjs'
import {createHandlers,tools} from '../mcp/tools.mjs'
import {rm} from 'node:fs/promises'
import {build} from 'esbuild'
import {parseHTML} from 'linkedom'
import {readFileSync as readSync} from 'node:fs'

const root=fileURLToPath(new URL('../',import.meta.url))
const readExample=async name=>{
  for(const d of ['examples','tests/fixtures','scenes']){
    try{return JSON.parse(await readFile(path.join(root,d,name),'utf8'))}catch{}
  }
  throw Error('Missing fixture '+name)
}

test('buildGraphModel builds Composition Layers and Scene Graph with typed wires and mute/solo',async()=>{
  const comp=await readExample('fireball.composition.json')
  comp.layers[2].mute=true
  const cg=buildGraphModel(comp,'composition')
  assert.equal(cg.tab,'composition')
  assert.ok(cg.nodes.some(n=>n.id==='in:palette'))
  assert.ok(cg.nodes.some(n=>n.id==='layer:core'))
  assert.equal(cg.nodes.find(n=>n.id==='layer:sparks').muted,true)
  assert.ok(cg.edges.some(e=>e.portType==='input'&&e.fromNode==='in:palette'))
  assert.ok(cg.edges.some(e=>e.portType==='anchor'&&e.toNode==='layer:flame'))
  assert.ok(cg.edges.some(e=>e.portType==='spawner'&&e.toNode==='out:master'))
  for(const e of cg.edges)assert.match(e.path,/^M .+ C .+/)

  const scene=await readExample('volley-vs-barrier-break.scene.json')
  scene.stage={preset:'dungeon-hall'}
  scene.timeWarp=[{at:[0.4,0.6],rate:0.35,label:'Impact Slow-Mo'}]
  scene.postFx=[{at:[0.5,0.65],whiteout:0.4}]
  scene.actors.push({as:'caster',position:[-5,0,0],at:[0,1],rig:{type:'silhouette',weapon:'staff',motions:[{clip:'staff_cast_beam',at:[0.1,0.5]}]}})
  const resolved=await api.resolve(scene,{library:{get:ref=>ref==='comp:fireball'?readExample('fireball.composition.json'):null}})
  const sched=await api.compileScene(scene,{library:{get:ref=>ref==='comp:fireball'?readExample('fireball.composition.json'):null}})
  const sg=buildGraphModel(resolved,'scene',sched)
  assert.equal(sg.tab,'scene')
  assert.ok(sg.nodes.some(n=>n.id==='stage:main'))
  assert.ok(sg.nodes.some(n=>n.id==='actor:caster'&&n.role==='rig'))
  assert.ok(sg.nodes.some(n=>n.id==='spawn:volley'))
  assert.ok(sg.nodes.some(n=>n.id==='linkspawn:1'))
  assert.ok(sg.nodes.some(n=>n.id==='outcome:gate'&&n.title.includes('BREAK')))
  assert.ok(sg.nodes.some(n=>n.id==='camera:postfx'))
  assert.ok(sg.edges.some(e=>e.portType==='event'&&e.fromNode==='actor:volley'&&e.toNode==='actor:barrier'))
  assert.ok(sg.edges.some(e=>e.portType==='spawner'&&e.toNode==='linkspawn:1'))
})

test('buildTrackRows produces NLE tracks, MotionClips, event diamonds, and outcome badge',async()=>{
  const scene=await readExample('volley-vs-barrier-break.scene.json')
  scene.stage={preset:'dungeon-hall'}
  scene.timeWarp=[{at:[0.35,0.55],rate:0.3,label:'Break Slow-Mo'}]
  scene.postFx=[{at:[0.45,0.65],bloomSpike:2.0}]
  const resolved=await api.resolve(scene,{library:{get:ref=>ref==='comp:fireball'?readExample('fireball.composition.json'):null}})
  const sched=await api.compileScene(scene,{library:{get:ref=>ref==='comp:fireball'?readExample('fireball.composition.json'):null}})
  const rows=buildTrackRows(resolved,sched)
  const byId=Object.fromEntries(rows.map(r=>[r.id,r]))
  assert.ok(byId['track:stage'])
  assert.ok(byId['actor:volley'].events.some(e=>e.type==='launch'))
  assert.ok(byId['actor:volley'].events.some(e=>e.type==='contact'))
  assert.equal(byId['track:links'].badge,'BREAK')
  assert.ok(byId['track:links'].events.some(e=>e.type==='break'))
  assert.ok(byId['track:camera'].clips.length===2)
  assert.ok(byId['track:timepost'].clips.length===2)

  const comp=await readExample('fireball.composition.json')
  comp.layers[0].solo=true
  const compRows=buildTrackRows(comp)
  assert.equal(compRows.find(r=>r.id==='layer:core').muted,false)
  assert.equal(compRows.find(r=>r.id==='layer:flame').muted,true)
})

test('cookingVfx builds via fxMaterial, animates cooking -> reveal -> idle, and disposes cleanly',async()=>{
  const src=await readFile(path.join(root,'src/engine/cookingVfx.js'),'utf8')
  assert.doesNotMatch(src,/new\s+(?:T\.)?ShaderMaterial/)
  const vfx=createCookingVfx()
  assert.equal(vfx.group.visible,false)
  assert.equal(vfx.state,'idle')
  let fxMatCount=0
  vfx.group.traverse((o:RenderNode)=>{
    if(o.material?.userData?.fxShaderKey)fxMatCount++
  })
  assert.equal(fxMatCount,4)

  vfx.setCooking(true)
  vfx.update(0.1)
  assert.equal(vfx.group.visible,true)
  assert.equal(vfx.state,'cooking')
  const rotBefore=vfx.group.children[0].rotation.y
  vfx.update(0.6)
  assert.notEqual(vfx.group.children[0].rotation.y,rotBefore)

  vfx.triggerReveal()
  assert.equal(vfx.state,'revealing')
  vfx.update(0.8)
  assert.equal(vfx.group.visible,true)
  vfx.update(1.45)
  assert.equal(vfx.group.visible,false)
  assert.equal(vfx.state,'idle')
  vfx.dispose()
})

test('debugGizmos toggles overlays and checkSeekDeterminism detects deterministic vs drifting targets',async()=>{
  const src=await readFile(path.join(root,'src/engine/debugGizmos.js'),'utf8')
  assert.doesNotMatch(src,/new\s+(?:T\.)?ShaderMaterial/)
  const gizmos=createDebugGizmos()
  const comp=await readExample('fireball.composition.json')
  const inst=await api.instantiate(comp,{},{library:{get:()=>null}})
  gizmos.setDocument(comp,null,null)
  gizmos.setFlags({anchors:true,trajectories:true,bounds:true,grid:true})
  gizmos.update(inst,0.5)
  const readout=gizmos.getReadout()
  assert.equal(readout.flags.anchors,true)
  assert.ok(readout.sockets.length>=4)
  assert.ok(readout.bounds?.size?.length===3)

  const passReport=checkSeekDeterminism(inst,comp.duration)
  assert.equal(passReport.ok,true)
  assert.match(passReport.summary,/^PASS/)

  let drift=0
  const badTarget={
    group:inst.group,
    update(t){drift+=0.05;inst.group.position.x=t*0+drift}
  }
  const failReport=checkSeekDeterminism(badTarget,2)
  assert.equal(failReport.ok,false)
  assert.match(failReport.summary,/^FAIL/)
  inst.group.position.x=0
  gizmos.dispose()
  inst.dispose()
})

test('liveBridge parses SSE events, round-trips #doc= hashes, and drives cookingVfx on live payloads',async()=>{
  const comp=await readExample('fireball.composition.json')
  const hash=encodeDocHash(comp)
  assert.ok(hash.startsWith('#doc='))
  assert.deepEqual(decodeDocHash(hash),comp)
  assert.equal(decodeDocHash('#doc=not-valid'),null)

  const evCook=parseLiveEvent(JSON.stringify({state:'cooking',tool:'vfx_compose',label:'Composing duel…'}))
  assert.equal(evCook.state,'cooking')
  assert.equal(evCook.label,'Composing duel…')
  const evReady=parseLiveEvent(JSON.stringify({state:'ready',name:'Duel',doc:comp,updatedAt:123}))
  assert.equal(evReady.state,'ready')
  assert.equal((evReady.doc as {name:string}).name,'Fireball')
  const evErr=parseLiveEvent(JSON.stringify({label:'Boom'}),'error')
  assert.equal(evErr.state,'error')

  const ep=resolveLiveEndpoints('?live=1')
  assert.equal(ep.autoConnect,true)
  assert.equal(ep.sseUrl,'/__eteru_vfx/live')
  assert.equal(ep.latestUrl,'/__eteru_vfx/live/latest')

  const vfx=createCookingVfx()
  const opened=[]
  const bridge=createLiveBridge({
    cookingVfx:vfx,
    onDocument:doc=>{opened.push(doc)}
  })
  bridge.handlePayload(JSON.stringify({state:'cooking',tool:'vfx_compose',label:'Cooking…'}))
  assert.equal(bridge.state,'cooking')
  assert.equal(vfx.state,'cooking')
  bridge.handlePayload(JSON.stringify({state:'ready',doc:comp,updatedAt:555}))
  assert.equal(bridge.state,'ready')
  assert.equal(vfx.state,'revealing')
  assert.equal(opened.length,0,'A live notification must never apply a document without review')
  bridge.dispose()
  vfx.dispose()
})

test('MCP v2 vfx_capabilities and vfx_storyboard_render return complete metadata and labeled PNG',async()=>{
  assert.ok(tools.some(t=>t.name==='vfx_capabilities'))
  assert.ok(tools.some(t=>t.name==='vfx_storyboard_render'))
  const dir=path.join(root,'tmp-ui-pro-mcp')
  await rm(dir,{recursive:true,force:true})
  const ws=await openWorkspace(dir)
  try{
    const handlers=createHandlers({
      workspace:ws,
      template:async()=>'',
      renderer:()=>({
        async render({times,width,height}){
          return times.map((_,frame)=>{
            const data=new Uint8Array(width*height*4).fill(64)
            for(let y=0;y<height;y++)for(let x=0;x<width;x++)
              data.set([x,y,frame,255],(y*width+x)*4)
            return {width,height,data}
          })
        }
      })
    })
    const cap=await handlers.vfx_capabilities()
    assert.equal(cap.data.counts.blocks,59)
    assert.equal(cap.data.counts.actorSockets,16)
    for(const socket of ['advance_guard','gravity_focus','vortex_guard'])assert.ok(cap.data.actorSockets.includes(socket))
    assert.equal(cap.data.counts.weapons,15)
    assert.equal(cap.data.counts.motionClips,34)
    for(const clip of ['unarmed_punch','spinning_kick'])assert.ok(cap.data.motionClips.includes(clip))
    assert.equal(cap.data.counts.stages,6)
    assert.equal(cap.data.liveSync.sseEndpoint,'/__eteru_vfx/live')
    assert.equal(cap.data.liveSync.liveUrlParam,'?live=1')

    const sb=await handlers.vfx_storyboard_render({ref:4767,frames:4,size:128,columns:4})
    assert.equal(sb.images.length,1)
    assert.equal(sb.images[0].mimeType,'image/png')
    assert.equal(sb.data.times.length,4)
    assert.equal(sb.data.labels.length,4)
    const pngBytes=Buffer.from(sb.images[0].data,'base64')
    assert.deepEqual(api.pngSize(pngBytes),{width:512,height:128})
    const sheet=await api.decodePng(pngBytes)
    for(let frame=0;frame<4;frame++){
      const offset=(94*sheet.width+128*frame+75)*4
      assert.deepEqual([...sheet.data.subarray(offset,offset+4)],[75,94,frame,255])
    }
  }finally{
    await rm(dir,{recursive:true,force:true})
  }
})

test('Live requires a loopback origin with the editor server marker and refuses remote relays',()=>{
  const {document}=parseHTML('<html><head><meta name="eteru-live" content="local"></head></html>')
  for(const name of ['localhost','127.0.0.1','[::1]'])assert.equal(localLiveHost(new URL('http://'+name+':8179/'),document),true)
  for(const href of ['file:///app.html','https://example.com/?live=1','https://localhost.example.com/'])assert.equal(localLiveHost(new URL(href),document),false)
  assert.equal(localLiveHost(new URL('http://localhost/'),parseHTML('<html></html>').document),false)
  assert.equal(resolveLiveEndpoints('?live=1&relay=https://example.com/stream').autoConnect,false)
  const config={mcpServers:{'eteru-vfx':{command:'node',args:['D:/Project VFX/mcp/server.mjs'],env:{VFX_WORKSPACE:'D:/Project VFX/.vfx-workspace'}}}}
  assert.deepEqual(JSON.parse(clientSetup(config,'json')),config)
  assert.match(clientSetup(config,'toml'),/\[mcp_servers.eteru-vfx.env\]/)
})

test('Studio Pro toolbar, Node Graph, NLE Sequencer and Debug drawer work without a Live server',async()=>{
  const {window,document}=parseHTML(readSync(path.join(root,'index.html'),'utf8'))
  window.HTMLInputElement.prototype.select=function(){}
  window.devicePixelRatio=1
  Object.defineProperties(document.querySelector('#view'),{clientWidth:{value:1300},clientHeight:{value:900}})
  const ctx={createRadialGradient(){return this},addColorStop(){},fillRect(){},save(){},restore(){},translate(){},scale(){},drawImage(){}}
  Object.assign(window.HTMLCanvasElement.prototype,{getContext(){return ctx}})
  let callback,time=0
  const cache=new Map()
  const localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}
  Object.assign(globalThis,{window,document,devicePixelRatio:1,innerWidth:1300,innerHeight:900,requestAnimationFrame:c=>{callback=c},localStorage})
  globalThis.TestRenderer=class{
    declare r:number
    info={render:{calls:2,triangles:1280},memory:{geometries:4,textures:2},programs:[{}]}
    getDrawingBufferSize(v){return v.set(1300,900)}
    setRenderTarget(){};shadowMap={};setPixelRatio(r){this.r=r};getPixelRatio(){return this.r}
    setSize(){};setClearColor(){}
    render(scene,cam){scene.updateMatrixWorld();cam.updateMatrixWorld()}
  }
  const code=(await build({entryPoints:[path.join(root,'src/ui/app.js')],absWorkingDir:root,target:'es2022',write:false,format:'iife',bundle:true,
    define:{'import.meta.url':'"http://localhost/src/export/source.js"'},plugins:[{name:'scene-integration',setup(b){
      b.onLoad({filter:/[\\/]src[\\/]loaders\.js$/},()=>({contents:"import './runtime.js'\nexport {ensureKind,ensureKinds,areKindsLoaded,isKindLoaded,loadAllRuntimes} from './core/registry.js'",loader:'js'}))
      b.onLoad({filter:/[\\/]scene\.js$/},args=>({contents:readSync(args.path,'utf8').replace('new T.WebGLRenderer','new TestRenderer')}))
    }}]})).outputFiles[0].text
  new Function(code)()
  const get=sel=>{const el=document.querySelector(sel);assert.ok(el,sel);return el}
  const click=sel=>{get(sel).click();callback(time+=20)}

  // Studio Pro bar controls present without breaking Compact timeline
  assert.ok(get('#score').classList.contains('collapsed'))
  get('#studioProBar')
  click('#actorPreview')
  assert.ok(get('.contextPicker'))
  click('[data-act="motion:off"]')
  assert.equal(get('#actorToggle').getAttribute('aria-pressed'),'false')
  click('#actorToggle')
  assert.equal(get('#actorToggle').getAttribute('aria-pressed'),'true')
  if(!document.querySelector('#railScope'))click('#railToggle')
  click('[data-rail="filters"]')
  click('[data-filter="action:melee"]')
  click('[data-tab="weapon"]')
  click('[data-filter="weapon:katana"]')
  click('.filterDone')
  assert.equal(document.querySelectorAll('.railChips [data-filter]').length,2)
  assert.ok(get('#railRefine').hidden)
  click('.railChips [data-rail="clear"]')
  assert.equal(document.querySelectorAll('.railChips [data-filter]').length,0)

  // A scene opens its own acts without changing the active workspace.
  assert.equal(get('.wsTabs [aria-current]').textContent,'VFX')
  click('[data-act="switch:scenes"]')
  assert.ok(get('.scCatalog'))
  const firstPage=Math.min(12,SCENES.length)
  assert.equal(document.querySelectorAll('.scListCard').length,firstPage)
  assert.equal(document.querySelectorAll('.scChapterCard').length,0)
  click('[data-act="scSelect:archmage-gothic-duel"]')
  assert.equal(document.querySelectorAll('.scChapterCard').length,14)
  click('[data-act="scSelect:meadow-aqueduct-duel"]')
  assert.equal(document.querySelectorAll('.scChapterCard').length,12)
  click('[data-act="scSelect:meadow-aqueduct-duel"]')
  assert.equal(document.querySelectorAll('.scChapterCard').length,0)
  click('[data-act="scTheme:1"]')
  const gothic=SCENES.filter(scene=>scene.themes?.includes('Gothic night'))
  assert.equal(document.querySelectorAll('.scListCard').length,Math.min(12,gothic.length))
  assert.ok(get('[data-act="scSelect:archmage-gothic-duel"]'))
  click('[data-act="scReset"]')
  assert.equal(document.querySelectorAll('.scListCard').length,firstPage)
  click('[data-act="close"]')

  // Node Graph drawer + tab switch
  click('[data-act="drawer:nodes"]')
  assert.equal(get('#nodeGraphDrawer').hidden,false)
  assert.ok(document.querySelectorAll('#nodeGraphDrawer .ngNode').length>=2)
  click('[data-ng="tab:scene"]')
  assert.ok(document.querySelectorAll('#nodeGraphDrawer .ngNode').length>=2)
  click('[data-ng="close"]')
  assert.equal(get('#nodeGraphDrawer').hidden,true)

  // NLE Sequencer mode switch
  click('[data-act="nleMode"]')
  assert.ok(get('#score').classList.contains('nleActive'))
  assert.equal(get('#nleHost').hidden,false)
  assert.ok(document.querySelectorAll('#nleHost .nleHeadRow').length>=1)
  click('[data-act="nleMode"]')
  assert.ok(!get('#score').classList.contains('nleActive'))
  click('[data-act="foldTime"]')
  assert.ok(get('#score').classList.contains('collapsed'))

  // Debug drawer + Gizmos + Seek Determinism
  click('[data-act="drawer:debug"]')
  assert.equal(get('#debugDrawer').hidden,false)
  click('[data-dbg="gizmo:anchors"]')
  click('[data-dbg="seekCheck"]')
  assert.match(get('.dbgSeekResult b').textContent,/PASS/)
  click('[data-dbg="close"]')

  assert.equal(document.querySelector('#btnLive,#btnLiveHelp,#livePill,#livePopover'),null)
})
