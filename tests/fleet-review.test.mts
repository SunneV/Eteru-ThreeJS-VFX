import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {appendFileSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {get as httpGet} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch} from '../scripts/cdp.mjs'
import {imageVersions,panel} from '../scripts/fleet-review/build.mjs'
import {fleetServer} from '../scripts/fleet-review/server.mjs'
import {ships} from '../scripts/fleet-review/roster.js'
import {limit,nextOpen,report,restore,snapshot} from '../scripts/fleet-review/state.js'

// The tests don't depend on a local gallery or a running review session.
const image=name=>'data:image/svg+xml,'+encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="8"><title>'+name+'</title><path d="M1 1L11 4 1 7Z"/></svg>')
const fixture=Object.fromEntries(ships.map(({key})=>[key,[image(key),image(key+'-plan')]]))
const [first,second,third]=ships
const browserOnly={skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:45000}

function workspace(t){
  const dir=mkdtempSync(join(tmpdir(),'eteru-fleet-review-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:120}))
  return dir
}

async function host(t,dir=workspace(t),images=fixture,port=0){
  const server=await fleetServer(dir,images)
  server.listen(port,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{if(server.listening)server.close()})
  const origin='http://127.0.0.1:'+(server.address() as import('node:net').AddressInfo).port
  const get=path=>fetch(origin+path)
  const state=async()=>await (await get('/state')).json()
  const send=(data,from=origin,type='application/json')=>fetch(origin+'/note',{
    method:'POST',headers:{origin:from,'Content-Type':type},
    body:Buffer.isBuffer(data)?new Uint8Array(data):JSON.stringify(data)
  })
  return {dir,origin,state,get,send,server}
}

test('a revision link opens the same dashboard and keeps the model in the fragment',async t=>{
  const {get}=await host(t)
  const response=await get('/?rev=5#caldera')
  assert.equal(response.status,200)
  assert.match(await response.text(),/id="eteru-fleet-review"/)
  assert.equal((await get('/other?rev=5')).status,404)
})

test('new ships have no vote, drafts remain private and the queue wraps over reviewed ships',()=>{
  const state=restore(null)
  assert.equal(state.key,first.key)
  assert.deepEqual(state.reviews,{})
  assert.equal(state.visits[first.key],1)
  state.pin=third.key
  state.drafts[first.key]='Do sprawdzenia'
  state.reviews[second.key]={vote:'revise',note:'Zbyt jasne'}
  const saved=snapshot(state)
  assert.deepEqual(saved.modelContent.shipReviews,state.reviews)
  assert.ok(!JSON.stringify(saved.modelContent).includes(state.drafts[first.key]))
  assert.deepEqual(restore(saved),state)
  assert.match(report(state.reviews),/Zbyt jasne/)
  assert.equal(nextOpen(first.key,state.reviews),third.key)
  for(const ship of ships.slice(1))state.reviews[ship.key]={vote:'ok',note:''}
  assert.equal(nextOpen(third.key,state.reviews),first.key)
  state.reviews[first.key]={vote:'ok',note:''}
  assert.equal(nextOpen(first.key,state.reviews),null)
  assert.equal(saved.modelContent.shipReviews[second.key].vote,'revise')
  assert.equal(restore({privateContent:{key:'missing',pin:'missing'}}).pin,null)
})

test('only the two current views identify a model, even when the panel uses smaller stills',async t=>{
  const {state}=await host(t)
  const {versions}=await state()
  const key=first.key,pair=fixture[key]
  const before={...fixture,[key]:[...pair,image('old')]}
  assert.deepEqual(imageVersions(before),versions)
  for(const changed of [[image('new'),pair[1]],[pair[0],image('new')]]){
    assert.notEqual(imageVersions({[key]:changed})[key],versions[key])
  }
  const compact={...fixture,[key]:[image('small'),image('plan')]}
  const html=await panel(compact,'conversation',{},versions)
  assert.deepEqual(JSON.parse(html.match(/data-versions>([^<]+)/)[1]),versions)
})

test('the local host rejects foreign origins, stale images and malformed votes before logging',async t=>{
  const {origin,get,send,state}=await host(t)
  const {versions,shipReviews}=await state()
  assert.deepEqual(shipReviews,{})
  const note={key:first.key,version:versions[first.key],vote:'ok',note:'  W porządku  '}
  const [outside]=await once(httpGet(origin+'/state',{headers:{Host:'example.org'}}),'response')
  outside.resume()
  assert.equal(outside.statusCode,403)
  assert.equal((await get('/notes.jsonl')).status,404)
  assert.equal((await get('/')).headers.get('cache-control'),'no-store')
  assert.equal((await send(note,'https://example.org')).status,403)
  assert.equal((await send(note,origin,'text/plain')).status,403)
  assert.equal((await send({...note,version:'unrelated'})).status,409)
  assert.equal((await send({...note,note:'x'.repeat(5000)})).status,413)
  for(const bad of [{vote:'constructor'},{vote:['ok']},{vote:3},{key:'missing'},{note:null},{note:'x'.repeat(limit+1)}]){
    assert.equal((await send({...note,...bad})).status,400)
  }
  assert.equal((await send(Buffer.from('{'))).status,400)
  assert.equal((await send(Buffer.from([0xff]))).status,400)
  assert.deepEqual((await state()).shipReviews,{})
  assert.equal((await send(note)).status,201)
  assert.deepEqual((await state()).shipReviews[first.key],{vote:'ok',note:'W porządku'})
})

test('history keeps edits, handles a partial last line, and only undoes the matching model revision',async t=>{
  const dir=workspace(t),file=join(dir,'notes.jsonl')
  const base=await host(t,dir),key=first.key
  const version=(await base.state()).versions[key]
  const entry={key,version,vote:'ok',note:'Pierwszy'}
  assert.equal((await base.send(entry)).status,201)
  assert.equal((await base.send({...entry,vote:'revise',note:'Drugi'})).status,201)
  const history=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
  assert.deepEqual(history.map(e=>e.note),['Pierwszy','Drugi'])
  const newer=await host(t,dir,{...fixture,[key]:[image('changed'),fixture[key][1]]})
  assert.deepEqual((await newer.state()).shipReviews,{})
  const revised=(await newer.state()).versions[key]
  assert.equal((await newer.send({...entry,version:revised})).status,201)
  appendFileSync(file,'null\n{"broken":')
  const reload=await host(t,dir)
  assert.deepEqual((await reload.state()).shipReviews[key],{vote:'revise',note:'Drugi'})
  assert.equal((await reload.send({...entry,vote:null})).status,201)
  const next=await host(t,dir)
  assert.deepEqual((await next.state()).shipReviews,{})
  const other=await host(t,dir,{...fixture,[key]:[image('changed'),fixture[key][1]]})
  assert.equal((await other.state()).shipReviews[key].note,'Pierwszy')
  assert.match(readFileSync(file,'utf8'),/"broken":\n\{.*"vote":null/)
})

async function browserPage(t){
  const browser=await launch({profile:join(tmpdir(),'eteru-fleet-review-browser')})
  t.after(()=>browser.close())
  const page=await browser.page()
  const run=expression=>page.evaluate(expression,10000)
  const until=async expression=>{
    for(let i=0;i<140;i++){
      if(await run(expression))return
      await wait(50)
    }
    assert.fail('Timed out waiting for '+expression+' · '+page.errors.join(' | '))
  }
  async function ready(){
    await run(`window.ui=Object.fromEntries([...document.querySelectorAll('[data-ui]')].map(e=>[e.dataset.ui,e]))
      window.vote=v=>document.querySelector('[data-vote="'+v+'"]').click()
      window.ship=k=>document.querySelector('[data-ship="'+k+'"]').click()
      window.note=text=>{ui.note.value=text;ui.note.dispatchEvent(new Event('input'))}
      true`)
    await until("ui.name.textContent.length>0&&ui.stage.dataset.renderer")
  }
  return {page,run,until,ready}
}

test('browser: pin, submit both verdicts, skip reviewed ships, edit, undo and recover a draft after reload',browserOnly,async t=>{
  const {origin,state}=await host(t)
  const {page,run,until,ready}=await browserPage(t)
  const open=async key=>{
    await page.goto(origin+'/#'+key)
    await ready()
  }
  const name=key=>"ui.name.textContent==="+JSON.stringify(key.name)
  await open(first.key)
  assert.ok(await run(name(first)))
  assert.equal(await run(`document.querySelectorAll('[data-vote][aria-pressed=true]').length`),0)
  await run("ui.pin.click();note('Dobre światło');vote('ok')")
  await until(name(second))
  assert.equal(await run("ui['plan-name'].textContent"),first.name)
  assert.deepEqual((await state()).shipReviews[first.key],{vote:'ok',note:'Dobre światło'})
  await run("note('Popraw dziób');vote('revise')")
  await until(name(third))
  assert.deepEqual((await state()).shipReviews[second.key],{vote:'revise',note:'Popraw dziób'})
  await run("ship('"+first.key+"')")
  assert.equal(await run('ui.note.value'),'Dobre światło')
  await run("note('Jeszcze skrzydło');vote('revise')")
  await until(name(third))
  assert.deepEqual((await state()).shipReviews[first.key],{vote:'revise',note:'Jeszcze skrzydło'})
  await run("ship('"+first.key+"');ui.undo.click()")
  await until('ui.undo.hidden&&!ui.note.readOnly')
  assert.equal((await state()).shipReviews[first.key],undefined)
  assert.equal(await run('ui.note.value'),'Jeszcze skrzydło')
  await run("note('Nowy szkic')")
  await page.goto('about:blank')
  await open(first.key)
  assert.equal(await run('ui.note.value'),'Nowy szkic')
  await run("ui.report.click()")
  assert.equal(await run('ui.results.children.length'),1)
  assert.match(await run('ui.results.textContent'),/Popraw dziób/)
  assert.deepEqual(page.errors,[])
})

test('browser: the plan remains pinned across resize, context loss and 2D fallback',browserOnly,async t=>{
  const {origin}=await host(t)
  const {page,run,until,ready}=await browserPage(t)
  await page.goto(origin+'/#lamprey')
  await ready()
  await until("ui.stage.dataset.renderer==='webgl'&&!ui.plan.hidden&&!ui.model.hidden")
  const width=await run('ui.model.width')
  await run("ui.pin.click();ship('cathedra');ui.expand.click()")
  await until('ui.model.width>'+width)
  await run('ui.expand.click()')
  await until('ui.model.width==='+width)
  await run(`window.loss=ui.model.getContext('webgl2').getExtension('WEBGL_lose_context')
    if(loss)loss.loseContext()
    else ui.model.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))`)
  await until("ui.stage.dataset.renderer==='images'&&!ui['model-image'].hidden&&!ui['plan-image'].hidden")
  await run("ship('prisma');ui.plus.click()")
  assert.equal(await run("ui['plan-name'].textContent"),'Lamprey')
  assert.equal(await run('ui.name.textContent'),'Prisma')
  await run("if(loss)loss.restoreContext();else ui.model.dispatchEvent(new Event('webglcontextrestored'))")
  await until("ui.stage.dataset.renderer==='webgl'&&!ui.plan.hidden&&!ui.model.hidden")
  assert.match(await run("ui.model.getAttribute('aria-label')"),/Prisma/)
  assert.deepEqual(page.errors,[])
})

test('browser: the inline panel saves confirmed votes apart from private edits',browserOnly,async t=>{
  const html=await panel(fixture,'conversation')
  assert.ok(Buffer.byteLength(html)<1000000)
  const {page,run,until,ready}=await browserPage(t)
  await run(`window.openai={widgetState:null,async setWidgetState(state){window.saved=structuredClone(state)}}
    document.open()
    document.write(${JSON.stringify(html)})
    document.close()`)
  await ready()
  await run("note('Wersja robocza')")
  await until(`window.saved?.privateContent.drafts.${first.key}==='Wersja robocza'`)
  assert.ok(await run('Object.values(saved.privateContent).every(field=>field!==undefined)'))
  assert.deepEqual(await run('saved.modelContent.shipReviews'),{})
  await run("vote('ok')")
  await until(`saved.modelContent.shipReviews.${first.key}?.vote==='ok'`)
  assert.equal(await run(`saved.modelContent.shipReviews.${first.key}.note`),'Wersja robocza')
  assert.deepEqual(await run('saved.privateContent.drafts'),{})
  await run(`window.refresh=state=>window.dispatchEvent(new CustomEvent('openai:set_globals',
    {detail:{globals:{widgetState:state,theme:'dark'}}}))
    refresh(structuredClone(saved))
    note('Druga uwaga')
    vote('revise')`)
  await until(`saved.modelContent.shipReviews.${second.key}?.vote==='revise'`)
  await run(`ship('${first.key}');note('Nowy szkic');refresh(structuredClone(saved));refresh(structuredClone(saved))`)
  assert.equal(await run('ui.name.textContent'),first.name)
  assert.equal(await run('ui.note.value'),'Nowy szkic')
  assert.match(await run('ui.count.textContent'),/^2 z /)
  await run(`const next=structuredClone(saved)
    next.privateContent.versions.${first.key}='previous'
    refresh(next)`)
  assert.match(await run('ui.count.textContent'),/^1 z /)
  assert.equal(await run('ui.note.value'),'')
  assert.equal(await run('ui.status.textContent'),'Do oceny')
  await run(`ship('${second.key}')`)
  assert.equal(await run('ui.note.value'),'Druga uwaga')
  assert.equal(await run('ui.status.textContent'),'Nie okej')
  assert.deepEqual(page.errors,[])
})

test('browser: the original hull and progress tabs stay separate from the current reviewing queue',browserOnly,async t=>{
  const dir=workspace(t),before=image('old-hull')
  const history={lamprey:[before,image('old-plan')]}
  const progress={at:'2026-01-19T13:42:00Z',progress:[['Modele','done','Sprawdzone']],
    agents:[['Grafik','active','Analiza światła']]}
  writeFileSync(join(dir,'before.json'),JSON.stringify(history))
  writeFileSync(join(dir,'progress.json'),JSON.stringify(progress))
  const {origin,state}=await host(t,dir)
  const {page,run,until,ready}=await browserPage(t)
  await page.goto(origin+'/#lamprey')
  await ready()
  assert.equal(await run("ui['plan-image'].getAttribute('src')"),before)
  assert.ok(await run("ui.plan.hidden&&!ui.before.hidden"))
  await run("ui.model.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
  await until("ui.stage.dataset.renderer==='images'")
  await run("ui.model.dispatchEvent(new Event('webglcontextrestored'))")
  await until("ui.stage.dataset.renderer==='webgl'")
  assert.match(await run('ui.display.textContent'),/^Po /)
  await run('ui.before.click()')
  await until("!ui.plan.hidden&&ui['plan-image'].hidden")
  await run("ui.before.click();ui.pin.click();ship('prisma')")
  assert.equal(await run("ui['plan-image'].getAttribute('src')"),before)
  assert.equal(await run("ui['plan-name'].textContent"),'Lamprey')
  await run("ui.pin.click()")
  await until('ui.before.hidden&&!ui.plan.hidden')
  await run(`const originalFetch=window.fetch
    window.polls=0
    window.fetch=(url,...args)=>{
      if(url!=='/progress')return originalFetch(url,...args)
      polls++
      return new Promise(resolve=>{window.release=()=>resolve(originalFetch(url,...args))})
    }
    for(const tab of ['progress','agents','progress'])document.querySelector('[data-page="'+tab+'"]').click()`)
  assert.equal(await run('polls'),1)
  await run("window.fetch=originalFetch;release()")
  await until("ui.entries.textContent.includes('Sprawdzone')")
  await run(`document.querySelector('[data-page="agents"]').click()`)
  await until("ui.entries.textContent.includes('Analiza światła')")
  await run(`ui.tabs.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))
    document.querySelector('[data-page="ships"]').click()`)
  await until("!ui.deck.hidden&&ui.name.textContent==='Prisma'")
  assert.deepEqual((await state()).shipReviews,{})
  assert.deepEqual(page.errors,[])
})

test('browser: stale tabs retain private drafts, never cast a vote on the new model and offer a refresh',browserOnly,async t=>{
  const dir=workspace(t),key=first.key
  const {origin,server}=await host(t,dir)
  const {page,run,until,ready}=await browserPage(t)
  // Corrupt local storage used to break startup when the link had a hash.
  await page.call('Page.addScriptToEvaluateOnNewDocument',{source:`
    localStorage.setItem('eteru.fleet-review','42')
    window.notice=()=>document.getElementById('fleet-changes')
  `})
  await page.goto(origin+'/#'+key)
  await ready()
  await run("note('Nie wysyłaj szkicu');ui.pin.click()")
  const port=(server.address() as import('node:net').AddressInfo).port
  async function stop(host){
    await new Promise(resolve=>{
      host.close(resolve)
      host.closeAllConnections()
    })
  }
  await stop(server)
  const next=await host(t,dir,{...fixture,[key]:[image('changed'),fixture[key][1]]},port)
  await run("vote('revise')")
  await until("!notice().hidden&&!ui.note.readOnly")
  assert.equal(await run('ui.note.value'),'Nie wysyłaj szkicu')
  assert.match(await run('ui.message.textContent'),/Odśwież/)
  assert.deepEqual((await next.state()).shipReviews,{})
  await run("note('Dopisek po aktualizacji');notice().querySelector('button').click()")
  for(let i=0;i<100;i++){
    if(await run('!!history.state?.fleetDraft&&!window.ui').catch(()=>false))break
    await wait(50)
  }
  await ready()
  assert.equal(await run('ui.note.value'),'Dopisek po aktualizacji')
  assert.equal(await run("ui.pin.getAttribute('aria-pressed')"),'true')
  assert.equal(await run('notice().hidden'),true)
  assert.deepEqual((await next.state()).shipReviews,{})
  await run("vote('ok')")
  await until('ui.name.textContent==='+JSON.stringify(second.name))
  assert.deepEqual((await next.state()).shipReviews[key],{vote:'ok',note:'Dopisek po aktualizacji'})

  // A new release on a different ship is also detected on returning to
  // the tab. No submission is needed to discover it.
  await run("note('Drugi szkic')")
  await stop(next.server)
  const latest=await host(t,dir,{...fixture,[second.key]:[image('new'),fixture[second.key][1]]},port)
  await run("window.dispatchEvent(new Event('focus'))")
  await until('!notice().hidden')
  assert.equal(await run('ui.note.value'),'Drugi szkic')
  assert.equal((await latest.state()).shipReviews[second.key],undefined)
  assert.deepEqual(page.errors,[])
})
