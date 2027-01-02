import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {exportMenu} from '../src/ui/exportMenu.js'
import {saveFrame} from '../src/export/files.js'

function menu(mode,canRecord=false){
  const btn=(act,html,title,cls,attrs)=>'<button data-act="'+act+'" aria-label="'+title+'" class="'+cls+'" '+attrs+'>'+html+'</button>'
  const esc=s=>s.replaceAll('<','&lt;')
  const html=exportMenu({btn,esc,name:'<invalid>',mode,canRecord,selection:[.2,.35],time:2.4,duration:10})
  const {document}=parseHTML(html)
  assert.equal(document.querySelector('.outSource').textContent,'<invalid>')
  assert.ok(!document.querySelector('[d="undefined"]'))
  assert.match(document.querySelector('[data-act="save:gif"]').textContent,/A–B · 2.00 s – 3.50 s/)
  assert.match(document.querySelector('[data-act="save:png"]').textContent,/2.40 s/)
  const groups:{Animation?:unknown}={}
  for(const section of document.querySelectorAll('section')){
    groups[section.getAttribute('aria-label')]=[...section.querySelectorAll('button')].map(button=>{
      assert.ok(button.querySelector('.outIcon svg')&&button.getAttribute('aria-label'))
      assert.equal(button.hasAttribute('aria-haspopup'),['save:gif','save:ports'].includes(button.dataset.act))
      return button.dataset.act
    })
  }
  return groups
}

test('preset and creative export groups conform to recording support and end-to-end game engine targets',()=>{
  assert.deepEqual(menu('preset',true),{
    Animation:['save:gif','save:clip'],'Game engines':['save:js','save:atelier','save:ports'],
    Images:['save:png','save:alpha','save:sheet'],Project:['save:json','save:offline','import']
  })
  assert.deepEqual(menu('creative',true),{
    Animation:['save:gif','save:clip'],'Game engines':['save:js','save:atelier','save:ports'],
    Images:['save:png','save:alpha','save:sheet'],Project:['save:json','shareDoc','save:offline','import']
  })
  assert.deepEqual(menu('preset').Animation,['save:gif'])
})

test('scene and combat export offer active-take capture and document sharing',()=>{
  const Capture=['save:gif','save:png']
  assert.deepEqual(menu('combat',true),{Capture,Share:['copyFight']})
  assert.deepEqual(menu('document',true),{Capture,Project:['save:json','save:js','import']})
})

test('a failed still uses the selected timestamp and restores combat framing',async()=>{
  const events=[]
  const capture={time:1.75,slug:'attack',width:1920,height:1080,prepare(){
    events.push('prepare')
    return ()=>events.push('restore')
  }}
  const stage={capture(...args){events.push(args);throw Error('capture failed')}}
  const original=globalThis.window
  try{
    Object.assign(globalThis,{window:{innerWidth:640,innerHeight:480}})
    await assert.rejects(saveFrame({},stage,capture.time,false,capture),/capture failed/)
    assert.deepEqual(events,['prepare',[1.75,1920,1080,false],'restore'])
  }finally{
    if(original===undefined)delete globalThis.window
    else globalThis.window=original
  }
})
