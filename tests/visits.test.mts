import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'
import {parseHTML} from 'linkedom'
import {studioVisits,counterURL} from '../src/ui/visits.js'

const studio='https://sunnev.github.io/Eteru-ThreeJS-VFX/'
function setup(url=studio,navigator={},response:Error|{ok:boolean,status?:number,json?:()=>Promise<unknown>}={ok:true,json:async()=>({count:'12,345'})}){
  const requests=[]
  const host={location:new URL(url),navigator,async fetch(url,options){
    requests.push({url,options})
    if(response instanceof Error)throw response
    return response
  }}
  const {document}=parseHTML('<html><body><div hidden><strong></strong></div></body></html>')
  return {requests,host,element:document.querySelector('div'),visits:studioVisits(host)}
}

test('the public studio records one fixed path and an allowed source without leaking the project URL',async()=>{
  for(const url of [studio.slice(0,-1),studio,studio+'index.html']){
    const {requests,host,visits,element}=setup(url+'?fx=4868&seed=123&theme=ice#doc=private')
    await visits.record()
    host.location.search='?combat=wave&variant=furrows'
    await Promise.all([visits.record(),visits.display(element),visits.display(element)])
    assert.equal(requests.length,2)
    const hit=new URL(requests[0].url)
    assert.equal(requests[0].options.mode,'cors')
    assert.equal(requests[0].options.redirect,'error')
    assert.equal(hit.origin,'https://sunnev.goatcounter.com')
    assert.equal(hit.pathname,'/count')
    assert.deepEqual([...hit.searchParams],[['p','/Eteru-ThreeJS-VFX'],['q','utm_campaign=studio&utm_source=direct-or-unknown']])
    assert.equal(hit.hash,'')
    assert.equal(requests[1].url,counterURL)
    const counter=new URL(counterURL)
    assert.equal(counter.origin,hit.origin)
    assert.equal(counter.pathname,'/counter/'+encodeURIComponent(hit.searchParams.get('p'))+'.json')
    assert.equal(counter.search,'')
    for(const {options} of requests){
      assert.equal(options.credentials,'omit')
      assert.equal(options.referrerPolicy,'no-referrer')
      assert.equal(options.cache,'no-store')
    }
    assert.equal(element.hidden,false)
    assert.equal(element.textContent,'12,345')
  }
})

test('browser: exactly one cross-origin visit reaches the collector without leaking the shared link',{
  skip:process.env.VFX_BROWSER_TESTS!=='1',timeout:45000
},async t=>{
  const requests=[]
  const collector=createServer((req,res)=>{
    requests.push([req.method,req.url,req.headers.referer,req.headers.cookie])
    res.writeHead(200,{'Access-Control-Allow-Origin':'*','Content-Type':'image/gif'}).end()
  })
  collector.listen(0,'127.0.0.1')
  await once(collector,'listening')
  t.after(()=>collector.close())
  const site=await serve()
  t.after(()=>site.close())
  const browser=await launch({profile:path.resolve('build','visits-'+randomUUID())})
  t.after(()=>browser.close())
  const page=await browser.page()
  await page.goto(site.origin+'/tests/pixels.html')
  // Only rewrite the destination. The browser enforces the real cross-origin Fetch rules.
  await page.evaluate(`(async()=>{
    const {studioVisits}=await import('/src/ui/visits.js')
    const visits=studioVisits({
      location:new URL('${studio}?fx=4868&seed=15#doc=private'),
      fetch(url,options){
        const {pathname,search}=new URL(url)
        return fetch('http://127.0.0.1:${(collector.address() as import('node:net').AddressInfo).port}'+pathname+search,options)
      }
    })
    await Promise.all([visits.record(),visits.record()])
  })()`)
  assert.deepEqual(requests,[['GET','/count?p=%2FEteru-ThreeJS-VFX&q=utm_campaign%3Dstudio%26utm_source%3Ddirect-or-unknown',undefined,undefined]])
})

test('reopening Home can refresh a stale zero without recording a second visit',async()=>{
  let count='0'
  const {requests,visits,element}=setup(studio,{},{ok:true,json:async()=>({count})})
  await visits.record()
  await visits.display(element)
  assert.equal(element.textContent,'0')
  count='2'
  await visits.display(element)
  assert.equal(element.textContent,'2')
  assert.deepEqual(requests.map(r=>new URL(r.url).pathname.split('/')[1]),['count','counter','counter'])
})

test('offline copies, other projects and opted-out visitors make no counter requests',async()=>{
  for(const [url,preferences] of [
    ['http://127.0.0.1:4826/?fx=4868'],['file:///dist/index.html'],['https://sunnev.github.io/'],
    [studio+'compare/'],[studio.replace('sunnev','fork')],[studio.replace('https','http')],
    [studio,{doNotTrack:'1'}],[studio,{globalPrivacyControl:true}]
  ] as const){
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

test('README reads the same counter as Home and never hits the tracking endpoint',()=>{
  const text=readFileSync(new URL('../README.md',import.meta.url),'utf8')
  const {document}=parseHTML(text.split('## Effect highlights')[0])
  const badge=document.querySelector('img[alt="Studio visits"]')
  const url=new URL(badge.getAttribute('src'))
  assert.equal(url.searchParams.get('url'),counterURL)
  assert.equal(url.searchParams.get('query'),'$.count')
  assert.equal(url.searchParams.get('cacheSeconds'),'120')
  assert.equal(badge.closest('a').getAttribute('href'),studio+'?src=github')
  assert.doesNotMatch(text,/goatcounter\.com\/count\?/)
  assert.equal(document.querySelector('table'),null)
  const links=[...document.querySelectorAll('p[align="center"]')].at(-1)
  assert.deepEqual([...links.querySelectorAll('a')].map(a=>a.getAttribute('href')),
    ['https://www.youtube.com/@SunneV','https://x.com/_SunneV_','https://www.tiktok.com/@sunnev5'])
})
