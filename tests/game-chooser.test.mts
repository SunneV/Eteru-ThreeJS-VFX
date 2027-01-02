import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {parseHTML} from 'linkedom'
import {launch,serve} from '../scripts/cdp.mjs'
import {languages} from '../src/i18n/languages.js'
import {setLanguage,t} from '../src/i18n/runtime.js'
import {SAVE_KEY} from '../src/survival/storage.js'
import {workspaceHome} from '../src/ui/workspaces.js'
import {gameChooser,localizeGames} from '../src/ui/gameChooser.js'
import {activeGame} from '../src/ui/games.js'
import {startupRoute,prepareEditor} from '../src/ui/editorStartup.js'
import {createEditorSelection} from '../src/ui/editorPresets.js'
import {createWorkspaceNavigation} from '../src/ui/editorNavigation.js'

test('direct game links bypass the chooser and a shared document retains priority',()=>{
  let warm=0
  for(const name of ['games','starfield','survival']){
    const query=new URLSearchParams(name+'=1')
    assert.deepEqual(startupRoute(query,{}),{type:name})
    assert.equal(startupRoute(query,{hashDoc:true}).type,'preview')
    query.set('combat','space')
    prepareEditor(query,[],()=>{warm++})
  }
  assert.equal(warm,0)
})

test('in every language, both games have an illustrated accessible play button and retain their names',async ctx=>{
  ctx.after(()=>setLanguage('en'))
  const {document}=parseHTML('<main><button data-act="home"></button><button data-act="close"></button>'+gameChooser()+'</main>')
  const titles=['Eteru Survival','Eteru Starfield Command']
  for(const {code} of languages){
    await setLanguage(code)
    const home=parseHTML(workspaceHome()).document
    const cover=home.querySelector('[data-act="workspace:games"]')
    assert.equal(cover.querySelector('strong').textContent,'Eteru Game')
    assert.equal(cover.querySelector('small').textContent,t('workspace.gamesSummary'))
    localizeGames(document)
    const buttons=[...document.querySelectorAll('.gameTile')]
    assert.deepEqual(buttons.map(b=>b.querySelector('strong').textContent),titles)
    for(const b of buttons){
      const game=(b as HTMLElement).dataset.act.split(':')[1]
      assert.equal(b.querySelector('small').textContent,t('workspace.'+game+'Summary'))
      assert.equal(b.querySelector('.gamePlay').textContent,t('workspace.playGame'))
      assert.match(b.querySelector('img').src,/^\.\/assets\/stills\/studio\//)
      for(const id of b.getAttribute('aria-labelledby').split(' '))assert.ok(document.getElementById(id))
    }
  }
})

function fixture(ctx){
  const {document,Event}=parseHTML('<main id="stage"><div id="notice"></div>'+workspaceHome()+'</main>')
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  globalThis.document=document
  const pending=[],events=[]
  const selection=createEditorSelection({read:assert.fail,apply:assert.fail,toast:assert.fail,loading:assert.fail})
  const baseSession={stage:{invalidate(){}},inScene:()=>false}
  const session:typeof baseSession & Partial<Record<'starfield'|'survival',{close:(route:string|null)=>void}>>=baseSession
  const record=message=>events.push(message)
  const load=key=>()=>new Promise((resolve,reject)=>pending.push({key,resolve,reject}))
  const noop=()=>{}
  const navigation=createWorkspaceNavigation({
    session,clock:{now:8},timeline:{},selection,toast:record,creative:{leave:noop},
    dialogs:{openGames:()=>record('games'),openWorkspaces:()=>record('home'),closeModal:noop,closePop:noop},
    view:{syncHud:noop,closeDrawers:noop},actors:{endPractice:noop},sound:{stop:noop},
    catalog:{rail:{suspend:suspended=>record(suspended?'paused':'resumed')}},
    loadSurvival:load('survival'),loadStarfield:load('starfield')
  })
  for(const entry of navigation.gameEntries.values())entry.watch()
  ctx.after(()=>{
    for(const entry of navigation.gameEntries.values())entry.dispose()
    selection.dispose()
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else delete globalThis.document
  })
  const start=key=>({onClose,stageEl})=>{
    assert.equal(stageEl,document.getElementById('stage'))
    record(key)
    return {close:onClose}
  }
  return {navigation,pending,session,events,start,document,Event}
}

test('the chooser loads neither engine and a superseded request cannot replace a running game',async ctx=>{
  const {navigation,pending,session,events,start,document,Event}=fixture(ctx)
  document.querySelector('[data-act="workspace:games"] img').dispatchEvent(new Event('pointerover',{bubbles:true}))
  navigation.switchWorkspace('games')
  assert.equal(pending.length,0)
  const first=navigation.launchSurvival()
  const second=navigation.switchWorkspace('starfield')
  assert.deepEqual(pending.map(p=>p.key),['survival','starfield'])
  pending[1].resolve({startStarfield:start('starfield')})
  await second
  pending[0].resolve({startSurvival:start('survival')})
  await first
  assert.deepEqual(events,['games','starfield','paused'])
  assert.equal(activeGame(session),session.starfield)
  const old=session.starfield
  old.close('games')
  assert.equal(activeGame(session),null)
  navigation.launchSurvival()
  old.close('games')
  assert.equal(activeGame(session),session.survival)
  session.survival.close(null)
  assert.deepEqual(events.slice(3),['resumed','games','survival','paused','resumed','home'])
})

test('a failed or cancelled game import leaves the studio intact and can be retried',async ctx=>{
  const {navigation,pending,events,start,document,Event}=fixture(ctx)
  const first=navigation.switchWorkspace('starfield')
  pending[0].reject(Error('offline'))
  await first
  assert.deepEqual(events,[t('workspace.gameUnavailable',{game:'Eteru Starfield Command'})])
  const next=navigation.switchWorkspace('starfield')
  document.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}))
  pending[1].resolve({startStarfield:start('starfield')})
  await next
  assert.equal(events.length,1)
  navigation.switchWorkspace('starfield')
  assert.deepEqual(events.slice(1),['starfield','paused'])
})

test('browser: launch both games through the same chooser without changing Survival progress',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async ctx=>{
  const server=await serve()
  ctx.after(()=>server.close())
  const edge=await launch({profile:path.resolve('build','game-choice','browser')})
  ctx.after(()=>edge.close())
  const page=await edge.page()
  const present=selector=>page.evaluate('!!document.querySelector('+JSON.stringify(selector)+')')
  async function shown(selector){
    for(let i=0;i<500;i++){
      assert.deepEqual(page.errors,[])
      if(await present(selector))return
      await wait(60)
    }
    assert.fail('Missing '+selector)
  }
  const action=act=>page.evaluate('document.querySelector(\'[data-act="'+act+'"]\').click()')
  await page.goto(server.origin+'/?games=1')
  await shown('.gameTiles')
  const key=JSON.stringify(SAVE_KEY),save=JSON.stringify(JSON.stringify({coins:391,selectedHero:'knight'}))
  await page.evaluate('localStorage.setItem('+key+','+save+')')
  const intact=()=>page.evaluate('localStorage.getItem('+key+')==='+save)
  await action('workspace:starfield')
  await shown('#starfieldStudio')
  assert.equal(await present('#survivalStudio'),false)
  assert.equal(await intact(),true)
  await page.goto(server.origin+'/?survival=1')
  await shown('#survivalStudio')
  assert.equal(await page.evaluate('globalThis.__eteruSurvival.getSave().coins'),391)
  await action('switch:games')
  await shown('.gameTiles')
  assert.equal(await present('#survivalStudio'),false)
  assert.equal(await intact(),true)
  await action('workspace:survival')
  await shown('#survivalStudio')
  assert.equal(await page.evaluate('globalThis.__eteruSurvival.getSave().coins'),391)
  await page.goto(server.origin+'/?starfield=1')
  await shown('#starfieldStudio')
  assert.equal(await intact(),true)
  assert.deepEqual(page.errors,[])
})
