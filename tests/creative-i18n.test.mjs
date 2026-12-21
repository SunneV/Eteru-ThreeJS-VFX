import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import '../src/runtime.js'
import {t,label,setLanguage,formatNumber} from '../src/i18n/runtime.js'
import {createBlockLayer,createEmptyCreativeDoc} from '../src/catalog/creativeConvert.js'
import {createCreativeStudio} from '../src/ui/creativeStudio.js'
import {createNodeGraphDrawer} from '../src/ui/nodeGraph.js'
import {buildGraphModel} from '../src/ui/nodeGraphModel.js'
import {localizeGraph} from '../src/ui/nodeGraphLabels.js'
import {createLiveBridge} from '../src/ui/liveBridge.js'
import {liveField} from '../src/ui/liveFields.js'
import {createDebugDrawer} from '../src/ui/debug.js'
import {checkSeekDeterminism} from '../src/engine/debugGizmos.js'
import {Group} from 'three'

const settle=()=>new Promise(resolve=>setImmediate(resolve))

function mount(context){
  const {document,window}=parseHTML(`<html><head><meta name="eteru-live" content="local"></head>
    <body><main><canvas id="view"></canvas></main></body></html>`)
  let frame=0
  Object.assign(globalThis,{document,window,location:new URL('http://127.0.0.1:8000'),
    innerWidth:1440,innerHeight:900,requestAnimationFrame:()=>++frame,cancelAnimationFrame:()=>{}})
  const get=selector=>document.querySelector(selector)
  context.after(()=>setLanguage('en'))
  return {stageEl:get('main'),get,window}
}

test('Creative keeps the document, selection, shelf query, tab, scroll and pending field on a locale switch',async context=>{
  const {stageEl,get,window}=mount(context)
  const raw={...createEmptyCreativeDoc(),name:'<img src=x> Wind & Water',duration:3.75,
    layers:[createBlockLayer('blk-beam-tube'),createBlockLayer('blk-arc-lightning')]}
  raw.layers[1].motion={mode:'linear',ease:'sineInOut'}
  const saved=structuredClone(raw)
  let commits=0
  const studio=createCreativeStudio({
    stageEl,getDoc:()=>({raw}),getState:()=>({}),getTime:()=>1,getDuration:()=>raw.duration,
    onCommitDoc(){commits++}
  })
  context.after(()=>studio.dispose())
  studio.setActive(true)
  studio.selectLayer(raw.layers[1].as)
  const switcher=get('#creativeToolbelt eteru-language')
  assert.ok(switcher)
  get('[data-cr="shelfMode:blocks"]').click()
  const query=get('#crShelfQuery')
  query.value='blk-'
  query.dispatchEvent(new window.Event('input',{bubbles:true}))
  get('[data-cr="tab:director"]').click()
  const field='#creativeInspector [data-cr-field=docName]'
  const input=get(field)
  assert.equal(input.value,raw.name)
  const unsaved='Not committed <&> yet'
  input.value=unsaved
  Object.defineProperty(document,'activeElement',{value:input,configurable:true})
  get('.crBody').scrollTop=21
  get('#crShelfGrid').scrollTop=53
  await setLanguage('pl')
  assert.equal(get('#creativeToolbelt eteru-language'),switcher)
  assert.equal(studio.selectedLayer,raw.layers[1].as)
  assert.equal(get(field).value,unsaved)
  assert.equal(get('#crShelfQuery').value,'blk-')
  assert.equal(get('.crBody').scrollTop,21)
  assert.equal(get('#crShelfGrid').scrollTop,53)
  assert.equal(get('[data-cr="tab:director"]').getAttribute('aria-selected'),'true')
  assert.equal(get('[data-cr="tab:director"]').textContent,t('creative.beats'))
  assert.equal(get('#crShelfQuery').placeholder,t('creativeShelf.findBlock'))
  assert.equal(get('[data-cr="addBlock:blk-beam-tube"] b').textContent,label('creativeBlocks','Beam Tube'))
  assert.match(get('#crWindow').textContent,/3,75/)
  assert.equal(get('.crBody img'),null)
  get('[data-cr="tab:motion"]').click()
  const curve=get('[data-cr-field="mot:ease"] option[selected]')
  assert.equal(curve.value,'sineInOut')
  assert.equal(curve.title,'sineInOut')
  assert.equal(curve.textContent,label('creativeMotion','sineInOut'))
  assert.equal(commits,0)
  assert.deepEqual(raw,saved)
})

test('a narrow Creative layout preserves its selected panel and does not overwrite desktop positions',async context=>{
  const {stageEl,get}=mount(context)
  const raw={...createEmptyCreativeDoc(),layers:[createBlockLayer('blk-beam-tube')]}
  const studio=createCreativeStudio({stageEl,getDoc:()=>({raw}),getState:()=>({}),getTime:()=>0,getDuration:()=>raw.duration})
  context.after(()=>studio.dispose())
  const area=get('.crPaneArea'),mobile=get('.crPaneSwitch')
  let width=1260
  area.getBoundingClientRect=()=>({height:500,width})
  Object.defineProperty(mobile,'offsetWidth',{get:()=>width<600?width:0})
  studio.setActive(true)
  const inspector=get('#creativeInspector')
  const desktop=inspector.style.left
  width=376
  studio.refresh()
  assert.equal(get('#creativeInspector').style.width,'100%')
  const button=get('[data-pane="creativeInspector"]')
  button.click()
  await setLanguage('pl')
  assert.equal(area.dataset.panel,'creativeInspector')
  assert.equal(button.textContent,t('creative.inspector'))
  assert.equal(button.getAttribute('aria-expanded'),'true')
  assert.equal(get('[data-pane="creativeShelf"]').getAttribute('aria-expanded'),'false')
  button.click()
  assert.equal(area.dataset.panel,'')
  studio.openShelf()
  assert.equal(area.dataset.panel,'creativeShelf')
  width=1260
  studio.refresh()
  assert.equal(inspector.style.left,desktop)
})

test('graph subtitles translate known block metadata independently from user IDs',async context=>{
  context.after(()=>setLanguage('en'))
  await setLanguage('pl')
  const layer=createBlockLayer('blk-beam-tube',{name:'My Own Fire'})
  const doc={...createEmptyCreativeDoc(),layers:[layer]}
  const saved=structuredClone(doc)
  const graph=localizeGraph(buildGraphModel(doc),doc,null,null)
  const node=graph.nodes.find(item=>item.nodeType==='layer')
  assert.equal(node.displayTitle,layer.as)
  assert.equal(node.displaySubtitle,label('creativeBlocks','Beam Tube'))
  assert.deepEqual(doc,saved)
})

test('translated graph labels cannot rename an actor or discard a pending timing correction',async context=>{
  const {stageEl,get,window}=mount(context)
  const raw={name:'Effect',level:'scene',duration:4,actors:[
    {as:'Effect',at:[.2,.9],rig:{weapon:'sword',motions:[{clip:'sword_thrust',at:[.3,.5]}]}}
  ]}
  const saved=structuredClone(raw)
  const mutations=[]
  const drawer=createNodeGraphDrawer({stageEl,getDoc:()=>({raw}),getRevision:()=>1,onMutateDoc:doc=>mutations.push(doc)})
  context.after(()=>drawer.dispose())
  drawer.setOpen(true)
  const query=get('.ngSearch input')
  query.value='Effect'
  query.dispatchEvent(new window.Event('input',{bubbles:true}))
  get('[data-ng="timing:actor:Effect"]').click()
  const form=get('.ngEdit'),[start,end]=form.querySelectorAll('input')
  start.value='2.8'
  end.value='1.3'
  form.dispatchEvent(new window.Event('submit'))
  await setLanguage('de')
  assert.equal(get('.ngSearch input'),query)
  assert.equal(query.value,'Effect')
  assert.equal(query.placeholder,t('nodes.find'))
  assert.equal(get('.ngEdit'),form)
  assert.equal(get('.ngEdit [role=status]').textContent,t('nodes.order'))
  assert.equal(get('.ngItem[aria-current=true] b').textContent,'Effect')
  assert.equal(get('.ngDocument').textContent,'Effect')
  assert.equal(start.value,'2.8')
  assert.equal(end.value,'1.3')
  assert.equal(mutations.length,0)
  start.value='0.8'
  form.dispatchEvent(new window.Event('submit'))
  assert.equal(mutations.length,1)
  assert.equal(mutations[0].actors[0].as,'Effect')
  assert.deepEqual(mutations[0].actors[0].at,[.2,.325])
  assert.deepEqual(raw,saved)
})

test('Live changes language in place, keeping comparison contexts and user-selected times',async context=>{
  const {stageEl,get,window}=mount(context)
  const doc={level:'composition',name:'Current',duration:4,layers:[]}
  const candidate={...doc,name:'<b>Current</b>'}
  let previews=0
  const live=createLiveBridge({
    stageEl,snapshot:()=>({mode:'creative',doc}),preview(){previews++;return ()=>{}}
  })
  context.after(()=>live.dispose())
  live.openPopover(true)
  Object.defineProperty(get('.aiReview'),'offsetHeight',{value:150})
  live.handlePayload({history:[{id:'one',updatedAt:123,tool:'vfx_edit',doc:candidate}]})
  await settle()
  get('[data-ai="split"]').click()
  await settle()
  const first=get('.aiFrame canvas'),second=get('.aiSecond'),divider=get('.aiWipe'),seek=get('.aiScrub input')
  const scrub=(element,value)=>{
    element.value=value
    element.dispatchEvent(new window.Event('input',{bubbles:true}))
  }
  scrub(divider,'38')
  scrub(seek,'.25')
  const prepared=previews
  await setLanguage('ja')
  await settle()
  assert.equal(get('.aiFrame canvas'),first)
  assert.equal(get('.aiSecond'),second)
  assert.equal(get('.aiWipe'),divider)
  assert.equal(get('.aiScrub input'),seek)
  assert.equal(get('.aiFrame').style.getPropertyValue('--wipe'),'38%')
  assert.equal(seek.value,'.25')
  assert.equal(get('[data-ai=play]').textContent,t('live.play'))
  assert.equal(get('.aiLog b').textContent,t('liveTools.edit'))
  assert.equal(get('.aiCompare b').textContent,candidate.name)
  assert.equal(get('.aiCompare b b'),null)
  assert.equal(get('.aiLog [data-result=Review] em').textContent,t('live.review'))
  assert.equal(previews,prepared)
  assert.equal(liveField('layers / name / transform / scale'),
    [t('common.layers'),'name',t('creativeInspector.transform'),t('creativeInspector.scale')].join(' / '))
  assert.equal(liveField('inputs / name'),t('liveFields.inputs')+' / name')
})

test('debug reports can be translated after capture without rerunning the simulation',async context=>{
  const {stageEl,get}=mount(context)
  const group=new Group()
  let calls=0
  const instance={group,update(){group.position.x=++calls}}
  const report=checkSeekDeterminism(instance)
  assert.equal(report.issue.code,'tooFar')
  const debug=createDebugDrawer({stageEl,getStage:()=>({getSceneInstance:()=>instance})})
  context.after(()=>debug.dispose())
  debug.setOpen(true)
  const captured=debug.runSeekCheck()
  const before=calls
  await setLanguage('pl')
  assert.equal(calls,before)
  assert.match(captured.summary,/^FAIL/)
  assert.equal(get('.dbgSeekResult b').textContent,t('debug.fail'))
  assert.equal(get('.dbgSeekResult span').textContent,t('debug.failed',{reason:t('debug.tooFar',captured.issue.values)}))
  assert.equal(formatNumber(1.25),'1,25')
})
