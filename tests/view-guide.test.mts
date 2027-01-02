import test from 'node:test'
import {mockRect} from './lib/layout.mjs'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {arrange,between} from '../src/ui/guideLayout.js'
import {currentView,guideViews} from '../src/ui/guideViews.js'
import {createViewGuide} from '../src/ui/viewGuide.js'
import {setLanguage,t} from '../src/i18n/runtime.js'

const apart=(a,b)=>a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y
const area={x:0,y:0,w:1280,h:720}
const bars=[{x:12,y:12,w:300,h:40},{x:420,y:12,w:440,h:40},{x:980,y:12,w:288,h:40},{x:980,y:60,w:288,h:460},{x:300,y:640,w:680,h:70}]

test('notes of the guide stay inside, apart from each other and off their own area',()=>{
  const cards=bars.map(()=>({w:230,h:90})),bar={x:320,y:340,w:640,h:44}
  const notes=arrange(bars,cards,area,14,[bar])
  assert.equal(notes.length,bars.length)
  notes.forEach((note,i)=>{
    assert.ok(note.x>=0&&note.y>=0&&note.x+note.w<=area.w&&note.y+note.h<=area.h)
    assert.ok(apart(note,bars[i])&&apart(note,bar))
    for(const other of notes.slice(i+1))assert.ok(apart(note,other))
    const {to}=note
    assert.ok(to.x>=bars[i].x&&to.x<=bars[i].x+bars[i].w&&to.y>=bars[i].y&&to.y<=bars[i].y+bars[i].h)
  })
  assert.deepEqual(arrange(bars,cards,area,14,[bar]),notes)
  assert.equal(arrange(bars,cards.map(()=>({w:700,h:400})),area),null)
})

test('an arrow joins the facing edges',()=>{
  const line=between({x:100,y:200,w:100,h:60},{x:100,y:20,w:100,h:40})
  assert.deepEqual([line.from.y,line.to.y,line.length],[200,60,140])
})

test('every view explains itself in words that exist',()=>{
  assert.equal(currentView({modal:'catalog'}),'library')
  assert.equal(currentView({modal:'exports'}),null)
  assert.equal(currentView({survival:true}),'survival')
  assert.equal(currentView({combat:true}),'combat')
  assert.equal(currentView({creativeMode:true,scene:true}),'creative')
  assert.equal(currentView({scene:true}),'scene')
  assert.equal(currentView({}),'effects')
  for(const [view,rows] of Object.entries(guideViews)){
    assert.ok(rows.length>=3,view)
    assert.equal(new Set(rows.map(([key])=>key)).size,rows.length,view)
    for(const [key,,heading] of rows)for(const name of ['guide.'+key,heading])assert.notEqual(t(name),name,view+' '+name)
  }
})

function mount(context,{width=1280,height=720}={}){
  const {document,window}=parseHTML(`<html><body><section id="hud"><nav class="wsTabs"></nav>
    <div class="wsLibrary"><button aria-label="Eteru VFX · Open library (K)"><svg></svg></button><button title="Random"><svg></svg><span>Random</span></button></div>
    <div class="tools"></div><div class="actions" hidden></div></section><div id="score"></div></body></html>`)
  const boxes={wsTabs:[12,12,300,40],wsLibrary:[330,12,200,40],tools:[560,12,300,40],score:[300,640,600,70],guideNote:[0,0,230,90],guideBar:[320,340,640,44]}
  const place=[0,0,30,30]
  window.HTMLElement.prototype.getBoundingClientRect=function(){
    const [left,top,w,h]=boxes[this.id]??boxes[this.classList[0]]??place
    return mockRect(left,top,w,h)
  }
  for(const [name,k] of [['offsetWidth',2],['offsetHeight',3]])
    Object.defineProperty(window.HTMLElement.prototype,name,{configurable:true,get(){return (boxes[this.classList[0]]??place)[k]}})
  const before={document:globalThis.document,window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight,getComputedStyle:globalThis.getComputedStyle}
  Object.assign(globalThis,{document,window,innerWidth:width,innerHeight:height,getComputedStyle:()=>({visibility:'visible'})})
  context.after(()=>{Object.assign(globalThis,before);return setLanguage('en')})
  let opened=0
  const guide=createViewGuide({view:()=>'effects',shortcuts:()=>opened++})
  const press=key=>document.querySelector('#viewGuide').dispatchEvent(Object.assign(new window.Event('keydown',{bubbles:true,cancelable:true}),{key}))
  return {document,window,guide,press,opened:()=>opened}
}

test('the guide points at visible areas only, names bare icons and closes again',context=>{
  const {document,guide,press,opened}=mount(context)
  assert.equal(guide.open(),true)
  const headings=[...document.querySelectorAll('.guideNote h3')].map(node=>node.textContent)
  assert.deepEqual(headings,[t('common.workspaces'),t('common.library'),t('common.tools'),t('liveTools.playback')])
  assert.equal(document.querySelectorAll('.guideLines [marker-end]').length,4)
  const icons=[...document.querySelectorAll('.guideNote li')]
  assert.deepEqual(icons.map(node=>node.querySelector('span').textContent+'|'+node.querySelector('kbd')?.textContent),['Open library|K'])
  press('Escape')
  assert.equal(document.querySelector('#viewGuide'),null)
  assert.equal(guide.opened,false)
  guide.open()
  document.querySelector<HTMLElement>('[data-guide=keys]').click()
  assert.equal(opened(),1)
  assert.equal(guide.opened,false)
})

test('a small screen shows one note at a time',context=>{
  const {document,guide,press}=mount(context,{width:390,height:844})
  guide.open()
  const shown=()=>[...document.querySelectorAll<HTMLElement>('.guideNote')].filter((node:HTMLElement)=>!node.hidden).map((node:HTMLElement)=>node.dataset.note)
  assert.ok(document.querySelector('#viewGuide').classList.contains('single'))
  assert.deepEqual(shown(),['0'])
  press('ArrowRight')
  assert.deepEqual(shown(),['1'])
  assert.equal(document.querySelector('.guideSteps b').textContent,'2 / 4')
  press('ArrowLeft');press('ArrowLeft')
  assert.deepEqual(shown(),['3'])
  guide.close()
})
