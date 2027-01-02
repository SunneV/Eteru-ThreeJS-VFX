import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import '../src/runtime.js'
import {createTimeline} from '../src/ui/timeline.js'
import {createSequencer} from '../src/ui/sequencer.js'
import {defaultState} from '../src/api/state.js'
import {escapeHtml} from '../src/ui/dom.js'
import {btn} from '../src/ui/editorButtons.js'

function fixture(t,opts){
  const {document}=parseHTML('<html><body><main></main></body></html>')
  const saved=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{configurable:true,value:document})
  t.after(()=>{if(saved)Object.defineProperty(globalThis,'document',saved);else delete globalThis.document})
  const hud=document.querySelector('main'),find=id=>document.getElementById(id)
  let state=defaultState(1)
  const seeks=[]
  const timeline=createTimeline({hud,btn,esc:escapeHtml,state:()=>state,play(){},seek:x=>seeks.push(x),
    change(){},retime(){},notify(){},...opts})
  hud.innerHTML=timeline.template()
  timeline.connect()
  const lanes=find('lanes'),readouts={width:0,left:0,writes:0}
  let x=0,width=320
  Object.defineProperties(lanes,{
    clientWidth:{get(){readouts.width++;return width}},
    scrollLeft:{get(){readouts.left++;return x},set(v){readouts.writes++;x=v}}
  })
  function cut(next){
    state=next
    timeline.rebuild(state,state.duration)
    opts.sequencer.setData?.({state,duration:state.duration,revision:state})
    timeline.sync(state,0,state.duration,false)
  }
  function resize(value){width=value;timeline.resize()}
  return {timeline,find,lanes,readouts,cut,seeks,resize,get state(){return state}}
}

test('hidden tracks preserve the original playhead on pause without measuring an absent scroll box',t=>{
  const sequencer=createSequencer()
  const f=fixture(t,{sequencer,syncLaneScroll:false})
  t.after(()=>sequencer.dispose())
  const host=f.find('nleHost')
  f.cut(defaultState(1))
  assert.ok(host.hidden)
  assert.equal(host.querySelectorAll('.nleHeadRow').length,sequencer.rows.length)
  const scroller=host.querySelector('.nleTrackScroll')
  const unexpected=()=>assert.fail('layout read on a hidden scroller')
  Object.defineProperties(scroller,{scrollLeft:{get:unexpected},scrollTop:{get:unexpected}})
  f.timeline.sync(f.state,.41*f.state.duration,f.state.duration,false)
  f.cut(defaultState(412))
  assert.equal(f.readouts.width,1)
  const reads=f.readouts.left
  f.timeline.sync(f.state,.56*f.state.duration,f.state.duration,false)
  assert.equal(f.readouts.left,reads)
  const line=host.querySelector<HTMLElement>('.nlePlayhead')
  assert.equal(line.style.left,'41.0000%')
  f.timeline.action('nleMode')
  assert.equal(host.hidden,false)
  assert.equal(host.querySelector('.nlePlayhead'),line)
  assert.equal(line.style.left,'41.0000%')
  f.timeline.sync(f.state,.56*f.state.duration,f.state.duration,false)
  assert.equal(line.style.left,'56.0000%')
  const first=host.querySelector('.nleHeadRow')
  f.timeline.action('nleMode')
  f.timeline.action('nleMode')
  assert.equal(host.querySelector('.nleHeadRow'),first)
  f.cut(defaultState(1537))
  assert.equal(host.querySelectorAll('.nleHeadRow').length,sequencer.rows.length)
})

test('custom sequencers keep eager mounting and the fourth scroll argument, including drag and manual scrolling',t=>{
  let host
  const calls=[]
  const sequencer={mount:node=>{host=node},sync(...args){calls.push(args)}}
  const f=fixture(t,{sequencer})
  const {timeline,find,readouts,lanes}=f
  assert.equal(host,find('nleHost'))
  f.cut(f.state)
  const total=f.state.duration
  const scrub=find('scrub') as HTMLInputElement
  scrub.value=String(total*.67)
  timeline.action('zoomMore')
  assert.equal(find('roll').style.width,'200%')
  assert.ok(Math.abs(lanes.scrollLeft-(2*.67-.36)*320)<1e-8)
  const offset=51
  lanes.scrollLeft=offset
  const priorWrites=readouts.writes
  timeline.rebuild({...f.state,wind:2},total)
  assert.equal(lanes.scrollLeft,offset)
  assert.equal(readouts.writes,priorWrites)
  scrub.oninput({target:scrub} as unknown as InputEvent)
  assert.deepEqual(f.seeks,[total*.67])
  timeline.sync(f.state,total*.97,total,true)
  assert.deepEqual(calls.at(-1),[total*.97,total,2,offset])
  scrub.onchange(new Event('change'))
  timeline.sync(f.state,total*.97,total,true)
  assert.ok(lanes.scrollLeft>offset)
  lanes.onwheel({deltaY:-31,preventDefault(){}} as WheelEvent)
  const manual=lanes.scrollLeft
  timeline.sync(f.state,0,total,true)
  assert.deepEqual(calls.at(-1),[0,total,2,manual])
  timeline.follow()
  timeline.sync(f.state,0,total,true)
  assert.deepEqual(calls.at(-1),[0,total,2,0])
  timeline.action('markIn')
  assert.ok(timeline.selection)
  scrub.value='0'
  f.cut(defaultState(412))
  assert.equal(timeline.selection,null)
  assert.equal(find('roll').style.width,'100%')
  assert.deepEqual(calls.at(-1),[0,f.state.duration,1,0])
})

test('only consecutive compact, unzoomed presets reuse the last measured ruler width',t=>{
  const f=fixture(t,{sequencer:{mount(){},sync(){}},syncLaneScroll:false})
  const ticks=()=>f.find('ruler').textContent
  const records=[1,412,515,1537].map(id=>defaultState(id))
  f.cut(records[0])
  assert.equal(f.readouts.width,1)
  for(const viewport of [232,701,364]){
    f.resize(viewport)
    const reads=f.readouts.width
    for(const state of records)f.cut(state)
    assert.equal(f.readouts.width,reads)
    const before=ticks()
    f.resize(viewport)
    assert.equal(ticks(),before)
  }
  f.timeline.action('zoomMore')
  const zoomed=f.readouts.width
  f.cut(records[0])
  assert.equal(f.readouts.width,zoomed+1)
  assert.equal(f.find('roll').style.width,'100%')
  f.timeline.action('foldTime')
  const expanded=f.readouts.width
  f.cut(records[1])
  f.cut(records[2])
  assert.equal(f.readouts.width,expanded+2)
  f.timeline.action('foldTime')
  f.resize(0)
  const hidden=f.readouts.width
  f.cut(records[3])
  assert.equal(f.readouts.width,hidden+1)
})
