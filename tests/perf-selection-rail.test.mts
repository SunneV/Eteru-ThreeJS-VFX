import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import '../src/kinds.js'
import {defaultState} from '../src/api/state.js'
import {cards,variations} from '../src/catalog/groups.js'
import {escapeHtml} from '../src/ui/dom.js'
import {icon} from '../src/ui/icons.js'
import {createRail} from '../src/ui/rail.js'
import {disposeThumbs} from '../src/ui/thumbs.js'

function picker(t,{defer=false,beforeSelect}:{defer?:boolean,beforeSelect?:(id:number)=>void}={}){
  const {window,document}=parseHTML('<html><body><button id="railToggle"></button><aside id="rail"></aside></body></html>')
  const env={window,document,innerWidth:1280,requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}}
  for(const [key,value] of Object.entries(env)){
    const saved=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>{if(saved)Object.defineProperty(globalThis,key,saved);else delete globalThis[key]})
  }
  const session={state:defaultState(4767),fav:new Set(),recent:[]}
  const root=document.querySelector('#rail'),calls=[]
  const select=id=>{
    session.state=defaultState(id)
    session.recent=[id,...session.recent.filter(x=>x!==id)]
    rail.sync()
  }
  const rail=createRail({root,getCurrent:()=>session,icon,esc:escapeHtml,
    select(id){calls.push('select '+id);beforeSelect?.(id);if(!defer)select(id)}})
  rail.sync()
  t.after(()=>{rail.dispose();disposeThumbs()})
  const box=root.querySelector('.railView'),field=root.querySelector<HTMLInputElement>('#railQuery')
  const rect={top:0,height:251}
  Object.defineProperties(box,{
    scrollTop:{get(){calls.push('top');return rect.top},set(v){rect.top=v}},
    clientHeight:{get(){calls.push('height');return rect.height}}
  })
  function query(value){
    field.value=value
    field.dispatchEvent(new window.Event('input',{bubbles:true}))
  }
  function key(node,value){
    const event=Object.assign(new window.Event('keydown',{bubbles:true,cancelable:true}),{key:value})
    node.dispatchEvent(event)
    assert.ok(event.defaultPrevented)
  }
  const row=id=>root.querySelector('[data-rail-id="'+id+'"]')
  const selected=()=>Number(root.querySelector<HTMLElement>('[aria-selected="true"]')?.dataset.railId)
  return {rail,box,field,root,session,calls,select,query,key,row,selected,rect}
}

test('a covering workspace suspends the rail without resetting a search or a manual hide',t=>{
  const {rail,root,field,calls,query}=picker(t)
  query('#412')
  rail.suspend(true)
  calls.length=0
  rail.sync()
  rail.refresh()
  assert.equal(rail.step(1),false)
  assert.equal(rail.visible,false)
  assert.equal((root as HTMLElement).hidden,true)
  assert.deepEqual(calls,[])
  rail.suspend(false)
  assert.equal(rail.visible,true)
  assert.equal((field as HTMLInputElement).value,'#412')
  rail.toggle(false)
  rail.suspend(true)
  rail.suspend(false)
  assert.equal(rail.visible,false)
})

test('a synchronous cut reads the viewport once before the HUD changes and preserves the clicked row',t=>{
  const {box,root,session,calls,query,row,selected,rail}=picker(t)
  for(const id of [1,412,515,1537]){
    query('#'+id)
    const found=row(id) as HTMLElement
    calls.length=0
    found.click()
    assert.deepEqual(calls,['top','height','select '+id])
    assert.equal(row(id),found)
    assert.equal(selected(),id)
    assert.equal(box.getAttribute('aria-activedescendant'),found.id)
    assert.equal(root.querySelector('.railCounter').textContent,'1 / 1')
    assert.ok(root.querySelector<HTMLButtonElement>('[data-rail="prev"]').disabled)
    assert.equal(session.recent[0],id)
    calls.length=0
    rail.sync()
    assert.deepEqual(calls,[])
  }
})

test('a delayed cut remeasures the current viewport after a resize and a query change',t=>{
  const {rail,box,rect,calls,select,row,selected}=picker(t,{defer:true})
  const ids=[1,412,515,1537,2250,2737,3101,4401,4554,4785]
  rail.setCollection(ids)
  ;(row(2250) as HTMLElement).click()
  assert.equal(calls.at(-1),'select 2250')
  rect.height=109
  rail.setCollection(ids.slice(1))
  calls.length=0
  select(2250)
  assert.ok(calls.includes('height'))
  assert.equal(rect.top,4*48-109)
  assert.equal(box.getAttribute('aria-activedescendant'),'rail-row-3')
  assert.equal(selected(),2250)
})

test('keyboard navigation, quick actions and filtered favorites keep independent cursor and selection',t=>{
  const {box,field,root,rail,session,calls,row,query,key,selected}=picker(t)
  const ids=[1,412,515,1537,2250,2737,3101,4401,4554,4785]
  rail.setCollection(ids)
  key(box,'End')
  assert.equal(box.getAttribute('aria-activedescendant'),'rail-row-9')
  key(box,'Enter')
  assert.equal(selected(),4785)
  key(box,'Home')
  key(box,' ')
  assert.equal(selected(),1)
  row(412).querySelector<HTMLElement>('[data-act]').click()
  assert.equal(selected(),1)
  rail.step(-1)
  assert.equal(selected(),4785)
  query('#515')
  key(field,'Enter')
  assert.equal(selected(),515)
  session.fav.add(515)
  root.querySelector<HTMLElement>('[data-scope="favorites"]').click()
  assert.equal((row(515) as HTMLElement).dataset.favorite,'1')
  assert.equal(selected(),515)
  session.fav.clear()
  rail.sync()
  assert.equal(root.querySelector('.railItem'),null)
  assert.deepEqual(calls.filter(s=>s.startsWith('select')),['select 4785','select 1','select 4785','select 515'])
})

test('a selection callback may replace the collection before committing the new ID',t=>{
  const f=picker(t,{beforeSelect(){
    f.rect.height=109
    f.rail.setCollection([412,515,1537,2250,1])
  }})
  f.rail.setCollection([1,412,515])
  ;(f.row(1) as HTMLElement).click()
  assert.equal(f.selected(),1)
  assert.equal(f.rect.top,5*48-109)
  assert.equal(f.box.getAttribute('aria-activedescendant'),'rail-row-4')
})

test('group fallback keeps the selected variant and navigation button state in a collection',t=>{
  const f=picker(t)
  const card=cards.find(entry=>variations(entry).some(v=>v.id!==entry.id))
  const variant=variations(card).find(v=>v.id!==card.id)
  f.rail.setCollection([card.id])
  f.select(variant.id)
  assert.equal(f.session.state.id,variant.id)
  assert.equal(f.selected(),card.id)
  assert.equal(f.root.querySelector('.railCounter').textContent,'1 / 1')
  assert.ok(f.root.querySelector<HTMLButtonElement>('[data-rail="next"]').disabled)
  const toggle=f.root.ownerDocument.getElementById('railToggle')
  for(const shown of [false,true]){
    f.rail.toggle(shown)
    assert.equal((f.root as HTMLElement).hidden,!shown)
    assert.equal(toggle.getAttribute('aria-controls'),f.root.id)
    assert.equal(toggle.getAttribute('aria-expanded'),String(shown))
  }
})
