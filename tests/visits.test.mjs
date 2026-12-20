import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {studioVisits,counterURL} from '../src/ui/visits.js'

const studio='https://sunnev.github.io/Eteru-ThreeJS-VFX/'
function setup(url=studio,navigator={},response={ok:true,json:async()=>({count:'12,345'})}){
  const requests=[]
  const host={location:new URL(url),navigator,async fetch(url,options){
    requests.push({url,options})
    if(response instanceof Error)throw response
    return response
  }}
  const {document}=parseHTML('<html><body><div hidden><strong></strong></div></body></html>')
  return {requests,host,element:document.querySelector('div'),visits:studioVisits(host)}
}

test('the public studio records one fixed path without leaking query, project or referrer',async()=>{
  for(const path of ['', 'index.html']){
    const {requests,host,visits,element}=setup(studio+path+'?fx=4868&seed=123&theme=ice#doc=private')
    await visits.record()
    host.location.search='?combat=wave&variant=furrows'
    await Promise.all([visits.record(),visits.display(element),visits.display(element)])
    assert.equal(requests.length,2)
    const hit=new URL(requests[0].url)
    assert.equal(hit.origin,'https://sunnev.goatcounter.com')
    assert.equal(hit.pathname,'/count')
    assert.deepEqual([...hit.searchParams],[['p','/Eteru-ThreeJS-VFX']])
    assert.equal(hit.hash,'')
    assert.equal(requests[1].url,counterURL)
    assert.equal(counterURL,hit.origin+'/counter/'+encodeURIComponent(hit.searchParams.get('p'))+'.json')
    for(const {options} of requests){
      assert.equal(options.credentials,'omit')
      assert.equal(options.referrerPolicy,'no-referrer')
    }
    assert.equal(element.hidden,false)
    assert.equal(element.textContent,'12,345')
  }
})

test('offline copies, other projects and opted-out visitors make no counter requests',async()=>{
  for(const [url,preferences] of [
    ['http://127.0.0.1:4826/?fx=4868'],['file:///dist/index.html'],['https://sunnev.github.io/'],
    [studio+'compare/'],[studio.replace('sunnev','fork')],[studio.replace('https','http')],
    [studio,{doNotTrack:'1'}],[studio,{globalPrivacyControl:true}]
  ]){
    const {requests,visits,element}=setup(url,preferences)
    await visits.record()
    await visits.display(element)
    assert.equal(requests.length,0)
    assert.ok(element.hidden)
  }
})

test('blocked, disabled or malformed visitor counts remain hidden and are never interpreted as HTML',async()=>{
  for(const response of [new Error('blocked'),{ok:false,status:403},
    {ok:true,json:async()=>({count:'<script>'})},{ok:true,json:async()=>({})}]){
    const {visits,element}=setup(studio,{},response)
    await visits.record()
    await visits.display(element)
    assert.ok(element.hidden)
    assert.equal(element.textContent,'')
  }
  const {visits,element}=setup(studio,{},{ok:true,json:async()=>({count:'0'})})
  await visits.display(element)
  assert.equal(element.textContent,'0')
  assert.equal(element.hidden,false)
})
