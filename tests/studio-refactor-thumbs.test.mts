import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {createThumbEngine} from '../src/ui/thumbs.js'
import {byId} from '../src/catalog/collection.js'

const settled=()=>new Promise(resolve=>setImmediate(resolve))

test('thumbnail teardown releases a deferred draw, drops observers, and ignores stale loads',async()=>{
  const {document}=parseHTML('<main><span></span><i></i></main>')
  let now=0,tick,notify,cleared=0,disposed=0,disconnected=0,late
  const deferred=new Promise(resolve=>{late=resolve})
  let queries=0
  const renderer={
    prepare(){
      now+=5
      return {render(){assert.fail('stale preview')},dispose(){cleared++}}
    },
    dispose(){disposed++}
  }
  const engine=createThumbEngine({
    renderer,now:()=>now,schedule:cb=>{tick=cb},
    store:{get:async()=>++queries===1?null:deferred},
    Observe:class{constructor(cb){notify=cb} observe(){} unobserve(){} disconnect(){disconnected++}}
  })
  const card=document.querySelector('span')
  engine.attachThumb(card,byId.get(2),{})
  engine.attachThumb(document.querySelector('i'),byId.get(3),{})
  await settled()
  notify([{target:card,isIntersecting:true}])
  await tick()
  assert.equal(cleared,0)
  engine.dispose()
  engine.dispose()
  late('blob:obsolete')
  await settled()
  await tick()
  assert.equal(cleared,1)
  assert.equal(disposed,1)
  assert.equal(disconnected,1)
  assert.equal(document.querySelector('img'),null)
  assert.equal(engine.stats().queued,0)
})

test('in-flight thumbnails finish before renderer disposal without writing or mounting stale output',async()=>{
  const {document}=parseHTML('<main><span></span></main>')
  const steps=[]
  let finish
  const pending=new Promise(resolve=>{finish=resolve})
  const engine=createThumbEngine({
    renderer:{
      prepare(){return {render:()=>pending,dispose(){steps.push('frame')}}},
      dispose(){steps.push('renderer')}
    },
    schedule:()=>{},now:()=>0,Observe:null,
    store:{get:async()=>null,put:async()=>assert.fail('stale cache write')}
  })
  engine.attachThumb(document.querySelector('span'),byId.get(3),{})
  await settled()
  const run=engine.step()
  await settled()
  engine.dispose()
  assert.deepEqual(steps,[])
  finish('blob:obsolete')
  await run
  assert.deepEqual(steps,['frame','renderer'])
  assert.equal(document.querySelector('img'),null)
})

test('failed thumbnail jobs can retry the same key even when persistent storage is blocked',async()=>{
  const {document}=parseHTML('<main><span></span></main>')
  const card=document.querySelector('span')
  let attempts=0,frames=0
  const errors=[]
  const engine=createThumbEngine({
    renderer:{
      prepare(){
        if(++attempts===1)throw Error('prepare')
        return {
          async render(){if(attempts===2)throw Error('encode');return 'data:image/webp,ok'},
          dispose(){frames++}
        }
      }
    },
    schedule:()=>{},now:()=>0,Observe:null,onError:error=>errors.push(error instanceof Error?error.message:String(error)),
    store:{get(){throw Error('blocked')},async put(){throw Error('quota')}}
  })
  for(let i=0;i<3;i++){
    engine.attachThumb(card,byId.get(2),{})
    await settled()
    await engine.step()
    assert.equal(engine.stats().queued,0)
  }
  assert.equal(card.querySelector('img')?.src,'data:image/webp,ok')
  assert.deepEqual(errors,['prepare','encode'])
  assert.equal(engine.stats().dropped,2)
  assert.equal(engine.stats().rendered,1)
  assert.equal(frames,2)
  engine.dispose()
})

test('recycling a card ignores late cache results and old detach callbacks',async()=>{
  const {document}=parseHTML('<main><span></span></main>')
  const card=document.querySelector('span')
  let reads=0,finish
  const pending=new Promise(resolve=>{finish=resolve})
  const engine=createThumbEngine({
    renderer:{prepare(){return {render:()=> 'data:image/webp,new',dispose(){}}}},
    schedule:()=>{},now:()=>0,Observe:null,
    store:{get:()=>++reads===1?pending:null,put(){}}
  })
  const stale=engine.attachThumb(card,byId.get(2),{})
  engine.attachThumb(card,byId.get(44),{})
  finish('data:image/webp,old')
  await settled()
  assert.match(card.querySelector('img')?.src,/stills/)
  const earlier=engine.attachThumb(card,byId.get(2),{})
  await settled()
  engine.attachThumb(card,byId.get(2),{})
  await settled()
  stale()
  earlier()
  await engine.step()
  assert.equal(card.querySelector('img')?.src,'data:image/webp,new')
  assert.equal(engine.stats().rendered,1)
  engine.dispose()
})
