import test from 'node:test'
import assert from 'node:assert/strict'
import {byId} from '../src/catalog/collection.js'
import {cacheKey,createThumbEngine,recipeHash,stillFor} from '../src/ui/thumbs.js'

function mockContainer(connected=true){
  const el={
    tagName:'SPAN',
    isConnected:connected,
    dataset:{},
    style:{},
    children:[],
    ownerDocument:{
      createElement(tag){
        return {tagName:tag.toUpperCase(),src:'',style:{},className:''}
      }
    },
    classList:{remove(){}},
    querySelector(sel){return sel==='img'?this.children.find(c=>c.tagName==='IMG')||null:null},
    replaceChildren(node){this.children=[node]}
  }
  return el
}

test('stillFor returns baked stills for featured/baked IDs and null otherwise',()=>{
  const featured=byId.get(44)
  const unbaked=byId.get(2)
  assert.match(stillFor(featured),/^\.\/assets\/stills\/.+\.webp$/)
  assert.equal(stillFor(unbaked),null)
})

test('cacheKey depends deterministically on key, recipeHash, look and renderer version',()=>{
  const e=byId.get(2)
  const a=cacheKey(e,{style:'cinematic'})
  const b=cacheKey(e,{style:'cinematic'})
  const c=cacheKey(e,{style:'toon'})
  const d=cacheKey({...e,colors:['#000000','#111111','#222222']},{style:'cinematic'})
  assert.equal(a,b)
  assert.notEqual(a,c)
  assert.notEqual(a,d)
  assert.notEqual(recipeHash(e),recipeHash({...e,duration:e.duration+1}))
})

test('thumb engine prioritizes visible cards, respects 4ms budget and caches in store',async()=>{
  const storeMap=new Map()
  const store={
    async get(k){return storeMap.get(k)||null},
    async put(k,v){storeMap.set(k,v)},
    async clear(){storeMap.clear()}
  }
  const renderedIds=[]
  let clock=0,disposed=0,observeCb=null
  const observed=new Set()
  class MockObserver{
    constructor(cb){observeCb=cb}
    observe(el){observed.add(el)}
    unobserve(el){observed.delete(el)}
  }
  const renderer={
    prepare(e){
      clock+=5 // Simulate > 4ms prepare cost so render defers to next frame tick
      renderedIds.push(e.id)
      return {
        async render(){clock+=1;return {id:e.id}},
        dispose(){disposed++}
      }
    }
  }
  let nextCb=null
  const engine=createThumbEngine({
    renderer,
    store,
    budgetMs:4,
    now:()=>clock,
    schedule:cb=>{nextCb=cb},
    Observe:MockObserver,
    toUrl:x=>'url:blob:'+x.id
  })

  const cHidden=mockContainer(true)
  const cVisible=mockContainer(true)
  const cGone=mockContainer(false)
  engine.attachThumb(cHidden,byId.get(2),{style:'cinematic'})
  engine.attachThumb(cVisible,byId.get(3),{style:'cinematic'})
  engine.attachThumb(cGone,byId.get(5),{style:'cinematic'})
  await new Promise(r=>setTimeout(r,0))

  // Mark card #3 visible via IntersectionObserver
  observeCb([{target:cVisible,isIntersecting:true}])
  assert.equal(typeof nextCb,'function')

  // Tick 1: prepares visible #3 (5ms >= 4ms budget), defers render to next tick
  await engine.step()
  assert.deepEqual(renderedIds,[3])
  assert.equal(disposed,0)

  // Tick 2: renders #3, then stops for the frame; #5 is dropped because disconnected
  await engine.step()
  assert.equal(disposed,1)
  assert.equal(cVisible.querySelector('img')?.src,'url:blob:3')
  assert.ok(storeMap.has(cacheKey(byId.get(3),{style:'cinematic'})))

  // Tick 3 & 4: #2 stays queued while hidden, then renders once marked visible
  await engine.step()
  assert.deepEqual(renderedIds,[3])
  observeCb([{target:cVisible,isIntersecting:false},{target:cHidden,isIntersecting:true}])
  await engine.step()
  await engine.step()
  assert.deepEqual(renderedIds,[3,2])
  assert.equal(cHidden.querySelector('img')?.src,'url:blob:2')

  // Re-attaching #3 hits memory/store cache without rendering again
  const cReload=mockContainer(true)
  engine.attachThumb(cReload,byId.get(3),{style:'cinematic'})
  await new Promise(r=>setTimeout(r,0))
  assert.equal(cReload.querySelector('img')?.src,'url:blob:3')
  assert.deepEqual(renderedIds,[3,2])
})
