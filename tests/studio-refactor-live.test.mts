import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {createReviewPreview} from '../src/ui/reviewPreview.js'
import {createLiveBridge} from '../src/ui/liveBridge.js'

const doc={level:'composition',name:'Current',duration:4,layers:[]}
const history=[{id:'one',updatedAt:1,doc:{...doc,name:'Proposal'}}]
const settled=()=>new Promise(resolve=>setImmediate(resolve))

function setup(prepareDocument=async value=>value){
  const {window,document}=parseHTML('<html><head><meta name="eteru-live" content="local"></head><body><main></main></body></html>')
  let connection,frame=0
  const frames=new Set(),stages=[],disposed=[]
  class EventSource extends EventTarget{
    declare readyState:number
    constructor(){super();connection=this}
    close(){this.readyState=2}
  }
  Object.assign(globalThis,{window,document,EventSource,location:new URL('http://127.0.0.1:8000'),
    requestAnimationFrame(){frames.add(++frame);return frame},
    cancelAnimationFrame(id){frames.delete(id)}})
  const get=selector=>document.querySelector(selector)
  const preview=createReviewPreview({
    getState:()=>({}),prepareDocument,
    createStage(canvas){
      const stage={
        canvas,draw(){},resize(){},
        configureDoc(this:{name?:string},value){this.name=value.name},
        dispose(options){disposed.push({canvas,options})}
      }
      stages.push(stage)
      return stage
    }
  })
  const live=createLiveBridge({
    stageEl:get('main'),snapshot:()=>({mode:'creative',doc}),...preview
  })
  live.openPopover(true)
  Object.defineProperty(get('.aiReview'),'offsetHeight',{value:180})
  live.connect()
  connection.onopen()
  const deliver=connection.onmessage
  const send=()=>deliver({data:JSON.stringify({history})})
  return {live,get,connection,frames,stages,disposed,send}
}

test('reconnect preserves a split comparison and closing releases both renderers',async t=>{
  const {live,get,connection,send,frames,stages,disposed}=setup()
  t.after(()=>live.dispose())
  send()
  await settled()
  get('[data-ai="split"]').click()
  await settled()
  const left=get('.aiFrame canvas'),right=get('.aiSecond'),slider=get('.aiScrub input')
  const [frame]=frames
  assert.ok(frame)
  assert.equal(stages.length,2)
  assert.equal(stages[0].name,'Current')
  assert.equal(stages[1].name,'Proposal')
  connection.dispatchEvent(new Event('error'))
  assert.equal(live.connected,false)
  assert.equal(get('[data-ai="apply"]').disabled,true)
  assert.equal(get('[data-ai="share"]'),null)
  connection.onopen()
  send()
  await settled()
  assert.equal(get('[data-ai="apply"]').disabled,false)
  assert.equal(get('.liveConnection').textContent,'Connected')
  assert.equal(get('.aiFrame canvas'),left)
  assert.equal(get('.aiSecond'),right)
  assert.equal(get('.aiScrub input'),slider)
  assert.deepEqual([...frames],[frame])
  assert.equal(disposed.length,0)
  live.openPopover(false)
  live.openPopover(false)
  assert.equal(frames.size,0)
  assert.deepEqual(disposed.map(x=>x.canvas),[left,right])
  assert.ok(disposed.every(x=>x.options.releaseContext))
  live.openPopover(true)
  await settled()
  assert.equal(stages.length,4)
  assert.notEqual(get('.aiFrame canvas'),left)
  get('[data-ai="after"]').click()
  await settled()
  assert.equal(disposed.length,3)
  live.dispose()
  assert.equal(disposed.length,4)
  assert.equal(frames.size,0)
  assert.equal(connection.readyState,2)
  assert.equal(connection.onmessage,null)
  assert.equal(connection.onopen,null)
  assert.equal(get('.aiReview'),null)
})

test('an obsolete live request cannot create or restart a stage after closing',async t=>{
  let resolve
  const promise=new Promise(done=>{resolve=done})
  const {live,send,stages,disposed,frames}=setup(()=>promise)
  t.after(()=>live.dispose())
  send()
  live.openPopover(false)
  resolve(doc)
  await settled()
  assert.equal(stages.length+disposed.length+frames.size,0)
})

test('inactive event sources cannot repopulate history or restart a preview',async t=>{
  const {live,get,send,stages}=setup()
  t.after(()=>live.dispose())
  live.disconnect()
  send()
  await settled()
  assert.equal(get('.liveConnection').textContent,'Offline')
  assert.equal(get('.aiFrame'),null)
  assert.equal(stages.length,0)
})
