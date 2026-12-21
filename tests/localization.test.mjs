import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {auditSource,dictionaries,sources} from '../scripts/localization.mjs'
import {languages,languageFor} from '../src/i18n/languages.js'
import {formatDate,formatNumber,lang,locale,onLanguageChange,preloadLanguage,setLanguage,t} from '../src/i18n/runtime.js'
import {names} from '../src/i18n/lang.js'
import {newProjectTitle,inheritProjectTitle,projectTitle} from '../src/ui/projectTitle.js'
import {homeLanguages} from '../src/ui/languageMenu.js'
import {translatedHtml} from '../src/ui/dom.js'
import {libraryGroups} from '../src/ui/libraryGroups.js'
import {byId} from '../src/catalog/collection.js'
import {buildTrackRows} from '../src/ui/trackRows.js'
import {breakdownOf} from '../src/catalog/breakdown.js'

test('all supported languages cover the English contract, with identical variables and local flags',async()=>{
  assert.deepEqual(await dictionaries(),[])
})

test('literal display copy and stale UI keys are caught before release',()=>{
  const text="import {t as say} from './runtime.js'; toast('Ready to fly'); panel.innerHTML='<b>Try again</b>'; say('common.missingExample')"
  assert.equal(auditSource(text,'src/ui/sample.js').length,3)
  assert.deepEqual(sources(),[])
})

test('dashboard exposes every flag as a direct choice in stable order',async t=>{
  t.after(()=>setLanguage('en'))
  const sequence='en pl de ja ko zh es pt fr tr th uk it cs hu ru'.split(' ')
  assert.deepEqual(languages.map(l=>l.code),sequence)
  assert.equal(languageFor('pt').locale,'pt-PT')
  assert.equal(languageFor('PT_pt').flag,'pt')
  assert.equal(languageFor('en').flag,'gb')
  assert.equal(languageFor('ko').flag,'kr')
  assert.equal(languageFor('ja').flag,'jp')
  assert.equal(languageFor('uk').flag,'ua')
  assert.equal(languageFor('invalid'),undefined)
  for(const entry of languages){
    await setLanguage(entry.code)
    const {document}=parseHTML(homeLanguages())
    const buttons=[...document.querySelectorAll('button')]
    assert.deepEqual(buttons.map(b=>b.dataset.homeLanguage),sequence)
    assert.equal(buttons.filter(b=>b.getAttribute('aria-pressed')==='true').length,1)
    const selected=document.querySelector('[aria-pressed=true]')
    assert.equal(selected.textContent,entry.code.toUpperCase())
    assert.equal(selected.getAttribute('aria-label'),entry.name)
    assert.equal(selected.querySelector('img').getAttribute('src'),'./assets/flags/'+entry.flag+'.svg')
  }
})

test('a late language import cannot replace the latest choice, and a warm switch is synchronous',async ctx=>{
  ctx.after(()=>setLanguage('en'))
  const changes=[]
  const off=onLanguageChange(code=>changes.push(code))
  ctx.after(off)
  await Promise.all([preloadLanguage('pl'),preloadLanguage('de')])
  const ready=setLanguage('pl')
  assert.equal(lang,'pl')
  await ready
  assert.equal(locale,'pl-PL')
  assert.equal(formatNumber(1.25),'1,25')
  assert.equal(formatDate(0,{timeZone:'UTC',year:'numeric'}),'1970')
  await setLanguage('pl')
  assert.equal(t('library.results',{count:1},1),'1 wynik')
  assert.equal(t('library.results',{count:2},2),'2 wyniki')
  assert.equal(t('library.results',{count:12},12),'12 wyników')
  assert.equal(t('library.results',{count:22},22),'22 wyniki')
  assert.ok(!translatedHtml('library.countCaption',{name:'<img>',count:2}).includes('<img>'))
  const pending=setLanguage('de')
  const latest=setLanguage('en')
  await Promise.all([pending,latest])
  assert.equal(lang,'en')
  await assert.rejects(setLanguage('unknown'),RangeError)
  off()
  await setLanguage('ja')
  assert.deepEqual(changes,['pl','de','en'])
})

test('labels follow the active language, source IDs, project names and combat outcomes stay stable',async ctx=>{
  await setLanguage('en')
  ctx.after(()=>setLanguage('en'))
  const groups=libraryGroups(),source=groups.groups[0],entry=byId.get(4767)
  const english=breakdownOf(entry).desc
  const created={...entry,name:'My <custom> effect'}
  const doc={level:'scene',duration:1,actors:[],outcome:{rule:'integrity',result:'break'}}
  const color=buildTrackRows(doc)[0].color
  await setLanguage('pl')
  assert.notEqual(source.title,source.source)
  assert.equal(groups.groupNamed(source.title),source)
  assert.equal(groups.groupNamed(source.source),source)
  const fresh=newProjectTitle({name:'Untitled'}),installed=structuredClone(fresh)
  inheritProjectTitle(fresh,installed)
  assert.equal(projectTitle(installed),t('history.untitled'))
  assert.equal(projectTitle(structuredClone(installed)),'Untitled')
  installed.name='My own title'
  assert.equal(projectTitle(installed),'My own title')
  assert.equal(names(created)[1],created.name)
  assert.equal(breakdownOf(entry).desc,english)
  assert.equal(buildTrackRows(doc)[0].color,color)
  assert.equal(buildTrackRows(doc)[0].badge,t('timeline.break'))
})

test('unit symbols follow the language and keep their spacing',async()=>{
  const {unit}=await import('../src/ui/units.js')
  try{
    assert.deepEqual([' s','s',' m/s','°',''].map(unit),[' s','s',' m/s','°',''])
    await setLanguage('ru')
    assert.deepEqual([' s','s',' ms',' m',' m/s','°'].map(unit),[' с','с',' мс',' м',' м/с','°'])
  }finally{await setLanguage('en')}
})
