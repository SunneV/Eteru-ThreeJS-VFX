import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {createSequencer} from '../src/ui/sequencer.js'

function setup(){
  const {window,document}=parseHTML('<main id="nleHost"></main>')
  const host=document.querySelector('main')
  const get=selector=>host.querySelector(selector)
  const drag=[],commits=[],previews=[],seeks=[],drops=[]
  let selected='core',raw:import('../src/core/editorPorts.js').Project={
    level:'composition',duration:4,
    beats:[{id:'hit',at:.25}],
    layers:[{as:'core',at:[.1,.3],beatAnchor:'hit'},{as:'sparks',at:[.4,.7],beatAnchor:'hit'},{as:'tail',at:[.8,.99]}]
  }
  const install=()=>{
    sequencer.setData({doc:{raw,resolved:raw},duration:4})
    get('.nleTrackCanvas').getBoundingClientRect=()=>({left:0,width:1000})
    get('.nleTrackScroll').getBoundingClientRect=()=>({top:0,bottom:400})
    Array.from(host.querySelectorAll('.nleHeadRow')).forEach((el,i)=>{
      el.getBoundingClientRect=()=>({top:40+i*30,height:30} as DOMRect)
    })
  }
  const sequencer=createSequencer({
    onSeek:t=>seeks.push(t),
    onMutateDoc:(next,before)=>{commits.push({next,before});raw=next;install()},
    onPreviewDoc:next=>{previews.push(next);sequencer.setData({doc:{raw:next},duration:4})},
    onSelectLayer:name=>{selected=name;sequencer.render()},
    getSelectedLayer:()=>selected,
    onDragging:value=>drag.push(value),
    onDropLayer:(...args)=>drops.push(args)
  })
  sequencer.mount(host)
  install()
  const event=(el,type,x,y=90,options={})=>el.dispatchEvent(Object.assign(new window.Event(type,{bubbles:true,cancelable:true}),
    {pointerId:2,clientX:x,clientY:y,button:0,...options}))
  const move=(el,from,to,options={})=>{
    event(el,'pointerdown',from,90,options)
    event(host,'pointermove',to,90,options)
    event(host,'pointerup',to,90,options)
  }
  return {host,sequencer,install,get,event,move,drag,commits,previews,seeks,drops,get selected(){return selected},get doc(){return raw}}
}

test('playback, repeated data updates and selection keep the active clip mounted and preserve manual zoom scrolling',()=>{
  const t=setup(),q='[data-nle="clip:layer:sparks:0"]'
  const clip=t.get(q)
  t.sequencer.sync(.5,4,2)
  const scroller=t.get('.nleTrackScroll')
  scroller.scrollLeft=245
  t.event(clip,'pointerdown',440)
  t.event(t.host,'pointerup',440)
  for(let i=0;i<30;i++){
    t.sequencer.sync(i/10,4,2,0)
    t.install()
  }
  assert.equal(t.get(q),clip)
  assert.equal(t.selected,'sparks')
  assert.equal(t.get('.nleHeadRow.selected').dataset.rowId,'layer:sparks')
  assert.equal(clip.getAttribute('aria-pressed'),'true')
  assert.equal(scroller.scrollLeft,245)
  t.host.hidden=true
  t.sequencer.sync(2,4,2)
  t.host.hidden=false
  t.sequencer.sync(2,4,2)
  assert.equal(parseFloat(t.get('.nlePlayhead').style.left),50)
  assert.deepEqual(t.seeks,[])
  assert.deepEqual(t.drag,[])
  assert.deepEqual(t.commits,[])
})

test('drag previews keep their pointer target, snap the nearest edge and commit exactly once',()=>{
  const t=setup(),clip=t.get('[data-nle="clip:layer:core:0"]')
  t.event(clip,'pointerdown',220)
  t.event(t.host,'pointermove',260)
  t.event(t.host,'pointermove',323)
  assert.equal(t.get('[data-nle="clip:layer:core:0"]'),clip)
  assert.deepEqual(t.previews.at(-1).layers[0].at,[.2,.4])
  t.event(t.host,'pointerup',323)
  assert.deepEqual(t.commits[0].before.layers[0].at,[.1,.3])
  assert.deepEqual(t.doc.layers[0].at,[.2,.4])
  assert.equal(t.commits.length,1)
  assert.deepEqual(t.drag,[true,false])
})

test('beat marker moves anchored layers in lockstep and cancellation restores the pre-drag preview without committing',()=>{
  const t=setup(),pin=t.get('[data-nle-beat="hit"]')
  t.event(pin,'pointerdown',250)
  t.event(t.host,'pointermove',380)
  assert.deepEqual(t.previews.at(-1).layers.map(l=>l.at),[[.23,.43],[.53,.83],[.8,.99]])
  t.event(t.host,'pointercancel',380)
  assert.deepEqual(t.commits,[])
  assert.deepEqual(t.previews.at(-1),t.doc)
  assert.deepEqual(t.drag,[true,false])
  t.move(pin,250,450)
  assert.equal(t.doc.beats[0].at,.45)
  assert.deepEqual(t.doc.layers[1].at,[.6,.9])
})

test('trim, speed, fades, Alt copies and namespaced row controls address the intended layer',()=>{
  const t=setup()
  const handle=op=>t.get('[data-layer-as="sparks"][data-nle-drag="'+op+'"]')
  t.move(handle('trimR'),700,550,{altKey:true})
  assert.deepEqual(t.doc.layers[1].at,[.4,.55])
  assert.equal(t.doc.layers[1].speed,2)
  t.move(handle('fadeIn'),400,430)
  assert.equal(t.doc.layers[1].envelope.fadeIn,.2)
  t.get('[data-nle="mute:layer:sparks"]').click()
  assert.equal(t.doc.layers[1].mute,true)
  t.get('[data-nle="solo:layer:tail"]').click()
  assert.equal(t.doc.layers[2].solo,true)
  t.get('[data-nle="lock:layer:sparks"]').click()
  assert.equal(t.doc.layers[1].colorRole,'locked')
  t.move(handle('move'),450,550,{altKey:true})
  assert.equal(t.selected,'sparks-2')
  assert.deepEqual(t.doc.layers[2].at,[.5,.65])
  t.get('[data-nle="del:layer:sparks-2"]').click()
  t.get('[data-nle="dup:layer:tail"]').click()
  assert.equal(t.doc.layers[3].as,'tail-2')
})

test('impact cues remain independent tracks through drag, trim, mute, clone and delete',()=>{
  const t=setup()
  t.doc.timeWarp=[{at:[.2,.25],rate:.16}]
  t.doc.postFx=[{at:[.2,.3],bloomSpike:2.2},{at:[.2,.25],impactInk:.9}]
  t.install()
  const sel='[data-row-id="cue:postFx:0"] '
  t.move(t.get(sel+'.nleClip'),225,425)
  assert.deepEqual(t.doc.postFx[0].at,[.4,.5])
  t.move(t.get(sel+'.nleTrimR'),500,650)
  assert.deepEqual(t.doc.postFx[0].at,[.4,.65])
  assert.deepEqual(t.doc.postFx[1].at,[.2,.25])
  t.get('[data-nle="mute:cue:timeWarp:0"]').click()
  assert.equal(t.doc.timeWarp[0].mute,true)
  t.get('[data-nle="dup:cue:postFx:1"]').click()
  assert.deepEqual(t.doc.postFx[2],{at:[.25,.3],impactInk:.9})
  t.get('[data-nle="del:cue:postFx:2"]').click()
  assert.equal(t.doc.postFx.length,2)
  assert.equal(t.doc.layers.length,3)
})

test('the reorder grip moves the layer and a shelf drop conveys both insertion index and normalized clip time',()=>{
  const t=setup()
  const dataTransfer={types:['application/x-eteru-layer'],getData:()=>JSON.stringify({blockId:'blk-sparks'})}
  t.event(t.host,'drop',432,110,{dataTransfer})
  assert.deepEqual(t.drops,[[{blockId:'blk-sparks'},.432,2]])
  dataTransfer.getData=()=>JSON.stringify({partId:'blk-impact-flash.impact-sparks'})
  t.event(t.host,'drop',710,110,{dataTransfer})
  assert.deepEqual(t.drops[1],[{partId:'blk-impact-flash.impact-sparks'},.71,2])
  t.event(t.get('[data-layer-as="tail"][data-nle-drag="order"]'),'pointerdown',8,115)
  t.event(t.host,'pointermove',8,43)
  t.event(t.host,'pointerup',8,43)
  assert.deepEqual(t.doc.layers.map(l=>l.as),['tail','core','sparks'])
  assert.equal(t.selected,'tail')
})
