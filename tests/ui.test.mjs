// The integration test runs the real controls, orbit camera, timing, Three
// scene graph and postprocessing. Only the GPU and browser storage are mocked.
import test from 'node:test'
import {stills} from '../src/ui/frames.js'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {parseHTML} from 'linkedom'
import {readFileSync as read} from 'node:fs'
import {bindPanels} from '../src/ui/panels.js'

test('dragging a panel stays in bounds, ignores buttons and resets from the header',()=>{
  const {window,document}=parseHTML(read('index.html','utf8'))
  const host=document.querySelector('#panels'),panel=document.querySelector('#editor')
  panel.innerHTML='<header><h2>Wind</h2><button>Close</button></header>'
  host.getBoundingClientRect=()=>({left:10,top:50,width:920,height:500})
  panel.getBoundingClientRect=()=>({left:10,top:50,width:280,height:300})
  const header=panel.querySelector('header')
  let captured
  header.setPointerCapture=id=>captured=id
  bindPanels(host)
  const send=(type,x,y,target=header)=>target.dispatchEvent(Object.assign(
    new window.Event(type,{bubbles:true}),{clientX:x,clientY:y,pointerId:3,isPrimary:true,button:0}))
  send('pointerdown',30,60,panel.querySelector('button'))
  assert.equal(captured,undefined)
  send('pointerdown',30,60,header.firstElementChild)
  assert.equal(captured,3)
  send('pointermove',350,160)
  assert.equal(panel.style.getPropertyValue('--x'),'50%')
  assert.equal(panel.style.getPropertyValue('--y'),'50%')
  send('pointermove',1100,-40)
  send('lostpointercapture',1100,-40)
  send('pointermove',30,60)
  assert.equal(panel.style.getPropertyValue('--x'),'100%')
  assert.equal(panel.style.getPropertyValue('--y'),'0%')
  send('dblclick',30,60)
  assert.ok(!panel.style.getPropertyValue('--x')&&!panel.style.getPropertyValue('--y'))
})

test('editor, collections and real Three scene stay in sync',async()=>{
  const {window,document}=parseHTML(read('index.html','utf8'))
  window.HTMLInputElement.prototype.select=function(){}
  window.devicePixelRatio=1
  Object.defineProperties(document.querySelector('#view'),{clientWidth:{value:1300},clientHeight:{value:900}})
  const ctx={createRadialGradient(){return this},addColorStop(){},fillRect(){},save(){},restore(){},translate(){},scale(){},drawImage(){}}
  window.HTMLCanvasElement.prototype.getContext=function(){return ctx}
  let callback,frames=0,time=0
  const cache=new Map()
  const localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}
  Object.assign(globalThis,{window,document,devicePixelRatio:1,innerWidth:1300,innerHeight:900,requestAnimationFrame:c=>{callback=c},localStorage})
  globalThis.TestRenderer=class{
    getDrawingBufferSize(v){return v.set(1300,900)}
    setRenderTarget(){};shadowMap={};setPixelRatio(r){this.r=r};getPixelRatio(){return this.r}
    setSize(){};setClearColor(){}
    render(scene,cam){
      frames++;scene.updateMatrixWorld();cam.updateMatrixWorld()
      assert.ok(cam.projectionMatrix.elements.every(Number.isFinite))
      scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    }
  }
  const code=(await build({entryPoints:['src/ui/app.js'],target:'es2022',write:false,format:'iife',bundle:true,
    define:{'import.meta.url':'"http://localhost/src/export/source.js"'},plugins:[{name:'scene-integration',setup(b){
      b.onLoad({filter:/[\\/]scene\.js$/},args=>({contents:read(args.path,'utf8').replace('new T.WebGLRenderer','new TestRenderer')}))
    }}]})).outputFiles[0].text
  new Function(code)()
  const get=selector=>{
    const el=document.querySelector(selector)
    assert.ok(el,selector)
    return el
  }
  const run=name=>{get('[data-act="'+name+'"]').click();callback(time+=20)}
  const input=(selector,value)=>{
    const el=get(selector)
    if(el.tagName==='SELECT')Object.defineProperty(el,'value',{value:String(value),configurable:true})
    else el.value=String(value)
    for(const name of ['input','change'])el.dispatchEvent(new window.Event(name,{bubbles:true}))
    callback(time+=20)
  }
  const saved=()=>JSON.parse(localStorage.getItem('eteru-threejs-vfx-v3'))
  assert.ok(get('#loader').hidden)
  assert.equal(get('#foldTime').getAttribute('aria-expanded'),'false')
  assert.ok(get('#score').classList.contains('collapsed'))
  run('foldTime')
  assert.equal(get('#foldTime').getAttribute('aria-expanded'),'true')
  assert.ok(!get('#score').classList.contains('collapsed'))
  run('panel:params')
  assert.equal(+get('#studyClipID option[selected]').getAttribute('value'),4767)
  input('#studyClip',4761)
  input('#studyClipID',4763)
  assert.equal(saved().id,4763)
  run('panel:params')
  run('catalog');run('browse:new')
  assert.match(get('.count').textContent,/^244 /)
  run('browse:restored')
  get('[data-act="id:24"]')
  run('stills:review')
  run('still:24')
  input('#curtainPosition',72)
  assert.equal(get('.wipe').style.getPropertyValue('--divide'),'72%')
  run('stills:back');run('catalog');run('browse:all');run('id:4561')
  run('view:normal')
  assert.equal(saved().viewMode,'normal')
  run('view:cinema')
  assert.equal(saved().viewMode,'cinema')
  run('panel:camera')
  assert.equal(document.querySelectorAll('.takes button').length,5)
  run('take:2')
  assert.match(get('#stampNow').textContent,/3[,.]60/)
  run('panel:camera')
  run('panel:params')
  input('#sequenceGroup',4566);assert.equal(saved().id,4566)
  input('#sequenceID',4568);assert.equal(saved().id,4568)
  run('cue:hit')
  assert.ok(Math.abs(+get('#scrub').value-saved().duration*saved().cine.hit)<.02)
  run('panel:params')
  run('catalog');run('browse:new')
  assert.match(get('.count').textContent,/^244 /)
  run('id:4601')
  assert.equal(saved().kind,'bolide')
  run('catalog');run('stills')
  assert.equal(document.querySelectorAll('.frameTile').length,Object.keys(stills).length)
  input('#galleryFamily','54')
  assert.equal(document.querySelectorAll('.frameTile').length,40)
  run('still:4721');run('stills:back')
  input('#galleryFamily','all')
  run('still:2733');get('.frameDetail img');run('still:4549');run('stills:back')
  run('still:2733');run('seekStill:2733')
  assert.equal(saved().id,2733)
  assert.match(get('#stampNow').textContent,/2[,.]94/)
  run('catalog');input('#query','#859');run('id:859')
  run('panel:params')
  input('#realm',3);input('#f-depth',1.45)
  assert.equal(saved().depth,1.45)
  run('panel:style')
  for(const [index,k] of ['stylized','toon','natural','cinematic','ink','cartoon'].entries()){
    run('set:style:'+k)
    assert.equal(saved().style,k)
    for(const field of ['bloom','exposure','lightingPower','heat','contrast','saturation','outline','vignette'])get('#f-'+field)
    if(index<4){
      get('#f-'+['facets','levels','softness','fringe'][index])
      input('#f-exposure',1.1+index/10)
      if(k==='toon')input('#f-levels',8)
    }
  }
  run('set:style:stylized');assert.equal(saved().exposure,1.1)
  run('set:style:toon');assert.equal(saved().levels,8)
  run('set:style:cinematic')
  run('catalog');run('browse:collections')
  assert.equal(document.querySelectorAll('.shelf').length,18)
  run('series:vault')
  assert.match(get('.count').textContent,/^100 /)
  input('[data-browse=influence]','Relics & Seals')
  assert.match(get('.count').textContent,/^50 /)
  input('#query','#2746');run('id:2746')
  assert.equal(saved().kind,'vault')
  run('catalog');run('browse:bastion');run('id:4503')
  const view=get('#view')
  view.setPointerCapture=view.releasePointerCapture=()=>{}
  view.getBoundingClientRect=()=>({left:0,top:0,width:1300,height:900})
  const point=(type,x,y)=>view.dispatchEvent(Object.assign(new window.Event(type),{pointerId:1,button:0,clientX:x,clientY:y}))
  point('pointerdown',640,440);point('pointerup',670,440)
  assert.equal(saved().shieldMode,'powered')
  point('pointerdown',600,440);point('pointerup',600,440)
  assert.equal(saved().shieldMode,'impact')
  assert.ok(saved().impactX<0)
  assert.equal(document.querySelectorAll('.contactMark').length,1)
  input('#shieldMode','still')
  assert.equal(document.querySelectorAll('.contactMark').length,0)
  run('catalog');run('browse:bastion');run('id:4540')
  assert.equal(saved().shieldMode,'powered');input('#shieldMode','break');assert.equal(saved().loop,false);input('#finish',4);input('#f-damage',.41)
  assert.equal(saved().finish,4)
  run('undo');assert.equal(saved().damage,1)
  run('redo');assert.equal(saved().damage,.41)
  run('catalog');run('browse:volley');run('id:1209');input('#f-count',5);input('#weapon',29)
  assert.equal(saved().count,5);assert.equal(saved().variant,29)
  run('catalog');run('browse:gates');input('#query','#2501');run('id:2501')
  input('#realm',2);input('#variant',2502)
  assert.equal(saved().realm,2);assert.equal(saved().id,2502)
  run('catalog');run('browse:combined');run('id:4549')
  assert.equal(saved().target,'honeycomb')
  assert.equal(saved().count,9)
  run('salvo:scatter')
  input('#f-count',24);input('#arrow','piercer');input('#target','sigil')
  assert.equal(saved().count,24);assert.equal(saved().arrow,'piercer')
  input('#aim','focus');input('#f-damagePerHit',.45)
  assert.equal(saved().aim,'focus');assert.equal(saved().damagePerHit,.45)
  run('panel:camera');input('#shot','track');input('#f-shake',.83);input('#cadence','12')
  assert.equal(saved().cadence,'12');assert.equal(saved().shake,.83)
  run('set:shot:fixed');assert.equal(saved().shot,'fixed')
  run('panel:tech');run('set:lod:3');run('hz:30');run('set:quality:eco')
  assert.equal(saved().hz,30);assert.equal(saved().quality,'eco')
  run('panel:colors');run('palette:2');run('panel:scene');run('set:mood:studio');run('set:mood:night')
  run('panel:wind');run('air:15');run('panel:layers');run('main')
  get('#creatorMark a[href="https://x.com/_SunneV_"]')
  get('#creatorMark a[href="https://www.youtube.com/@SunneV"]')
  get('#creatorMark a[href="https://github.com/SunneV"]')
  run('help')
  get('#dialog .aboutHero')
  get('#dialog .shortcutGrid')
  get('#dialog a[href="https://www.youtube.com/@SunneV"]')
  get('#dialog a[href="https://x.com/_SunneV_"]')
  get('#dialog .creatorLinks a[href="https://github.com/SunneV"]')
  for(const links of document.querySelectorAll('.creatorLinks')){
    assert.equal(links.textContent,'SunneV')
    assert.equal(links.querySelectorAll('a[aria-label] svg').length,3)
  }
  run('close')
  run('catalog');run('browse:collections');run('series:grimoire');run('id:3401')
  assert.equal(saved().kind,'grimoire')
  run('toggle');run('repeat');run('restart')
  const project={format:'eteru-threejs-vfx-v1',settings:{...saved(),style:'stylized',exposure:.84,saturation:1.55}}
  await get('#import').onchange({target:{files:[{size:1024,text:async()=>JSON.stringify(project)}]}})
  assert.equal(saved().exposure,.84)
  assert.equal(saved().saturation,1.55)
  run('panel:style');run('set:style:toon')
  assert.equal(saved().levels,8)
  run('set:style:stylized');assert.equal(saved().exposure,.84)
  assert.ok(frames>100)
  assert.equal(document.documentElement.lang,'en')
  assert.match(get('.book').title,/Eteru-ThreeJS-VFX/)
  run('set:style:cartoon');assert.equal(saved().cadence,'auto')
  run('set:style:ink');assert.equal(saved().style,'ink')
  run('panel:camera');input('#cameraCadence','native');input('#cadence','15')
  assert.equal(saved().cameraCadence,'native')
  run('panel:camera')
  get('#effectsLane .slot');get('#cameraLane .slot')
  run('rangeLoop');assert.equal(get('#rangeLoop').getAttribute('aria-pressed'),'true')
  run('zoomMore');assert.equal(get('#zoomAll').textContent,'2×')
  run('foldTime');assert.ok(get('#score').classList.contains('collapsed'))
  run('foldTime');run('zoomAll');run('rangeClear')
  run('export');run('save:ports');get('[data-output="target"]');run('close')
  run('export');run('save:gif');get('[data-output="fps"]');run('close')
  run('jsIndex');assert.match(get('[data-js="source"]').value,/SunneV/);run('close')
  input('#railScope','all');input('#railQuery','#4786')
  get('[data-rail-id="4786"]').click();callback(time+=20)
  assert.equal(saved().kind,'electric');assert.equal(saved().id,4786)
  input('#railQuery','#4549')
  get('[data-rail-id="4549"]').click();callback(time+=20)
  assert.equal(saved().id,4549);assert.ok(!document.querySelector('#f-count'))
})
