import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {effects} from '../src/catalog/collection.js'
import {setLanguage,t} from '../src/i18n/runtime.js'
import {timecode} from '../src/i18n/lang.js'
import {kindLabel} from '../src/i18n/kindLabel.js'
import {btn} from '../src/ui/editorButtons.js'
import {escapeHtml} from '../src/ui/dom.js'
import {icon} from '../src/ui/icons.js'
import {createJsIndex,jsRows,serialize} from '../src/ui/jsIndex.js'
import {createGallery} from '../src/ui/gallery.js'
import {stills} from '../src/ui/frames.js'
import {createSpellReview,studies} from '../src/ui/spellReview.js'

function setup(context){
  const {window,document}=parseHTML('<html><body><main id="dialog"></main><aside hidden></aside></body></html>')
  const saved=[]
  const restore=Object.getOwnPropertyDescriptors(globalThis)
  Object.assign(globalThis,{document,localStorage:{getItem(){},setItem(_,text){saved.push(text)}}})
  context.after(async()=>{
    await setLanguage('en')
    for(const key of ['document','localStorage']){
      if(restore[key])Object.defineProperty(globalThis,key,restore[key])
      else delete globalThis[key]
    }
  })
  const get=selector=>document.querySelector(selector)
  const dialog=get('#dialog')
  const options={
    dialog,btn,icon,esc:escapeHtml,
    showModal(type,title,image,html,footer,version){
      dialog.className=type
      dialog.innerHTML='<header><h2 id="modalName">'+escapeHtml(title)+
        (version?'<small class="version">'+escapeHtml(version)+'</small>':'')+'</h2></header>'+html
    }
  }
  return {get,window,options,saved}
}

test('the JavaScript catalog preserves generated code, query, options and scroll positions when relabeling',async context=>{
  const {options,window,get}=setup(context)
  const app=createJsIndex({...options,getCurrent:()=>({state:effects[0],fav:new Set([effects[0].id])})})
  context.after(()=>app.dispose())
  app.open()
  const query=get('[data-js=query]'),source=get('[data-js=source]'),includeId=get('[data-js=includeId]')
  query.value='#'+effects[0].id
  query.dispatchEvent(new window.Event('input',{bubbles:true}))
  includeId.checked=true
  includeId.dispatchEvent(new window.Event('change',{bubbles:true}))
  const code=source.value,scope=get('[data-js=scope]')
  source.scrollTop=71
  source.scrollLeft=33
  await setLanguage('pl')
  app.localize()
  assert.equal(get('[data-js=query]'),query)
  assert.equal(query.value,'#'+effects[0].id)
  assert.equal(query.placeholder,t('library.nameDescriptionOrId'))
  assert.equal(get('[data-js=source]'),source)
  assert.equal(source.scrollTop,71)
  assert.equal(source.scrollLeft,33)
  assert.equal(get('[data-js=scope]'),scope)
  assert.equal(scope.querySelector('[value=current]').textContent,t('extraReview.selectedEffect',{id:effects[0].id}))
  assert.equal(includeId.checked,true)
  assert.equal(code,serialize({query:query.value,includeId:true}))
  assert.equal(source.value,code)
  assert.equal(get('[data-js=copy] span').textContent,t('extraReview.copyEffects',{count:1}))
  for(const option of get('[data-js=kind]').querySelectorAll('option')){
    if(!option.value)continue
    assert.equal(option.textContent,kindLabel(option.value))
    assert.notEqual(option.textContent,option.value)
    assert.doesNotMatch(option.textContent,/^(catalogTerms|extraKinds)\./)
  }
  assert.equal(kindLabel('user-defined-id'),'user-defined-id')
})

test('localized aliases can be mixed with canonical terms and never enter an exported row',()=>{
  const entry=effects[0]
  const aliasesFor=e=>e===entry?'żółć testowa':''
  const result=jsRows({includeId:true,query:entry.kind+' zolc',aliasesFor})
  assert.deepEqual(result,jsRows({includeId:true,query:'#'+entry.id}))
  assert.equal(result[0].description,entry.name)
  assert.equal(result[0].type,entry.kind)
})

test('stills keep their images, family, original comparison position and gallery scroll',async context=>{
  const {options,get,window}=setup(context)
  const app=createGallery(options)
  context.after(()=>app.dispose())
  app.gallery(false,true)
  const picker=get('#galleryFamily'),grid=get('.frameGrid'),picture=get('[data-picture="24"]')
  grid.scrollTop=130
  await setLanguage('pl')
  app.localize()
  assert.equal(get('#galleryFamily'),picker)
  assert.equal(picker.value,'before')
  assert.equal(get('[data-picture="24"]'),picture)
  assert.equal(grid.scrollTop,130)
  assert.ok(picture.parentElement.querySelector('small').textContent.includes(timecode(stills[24][0])))
  assert.equal(get('#modalName').firstChild.textContent.trim(),t('library.stills'))
  app.show(24)
  const slider=get('#curtainPosition'),image=get('.wipe .past')
  slider.value='71'
  slider.dispatchEvent(new window.Event('input',{bubbles:true}))
  await setLanguage('de')
  app.localize()
  assert.equal(get('#curtainPosition'),slider)
  assert.equal(slider.value,'71')
  assert.equal(get('.wipe').style.getPropertyValue('--divide'),'71%')
  assert.equal(get('.wipe .past'),image)
  assert.equal(image.alt,t('library.before'))
  assert.equal(slider.getAttribute('aria-label'),t('library.compareTheOriginalAndRevisedFrame'))
  assert.equal(get('[data-act="seekStill:24"]').textContent,t('extraReview.pauseAt',{time:timecode(stills[24][0])}))
  app.gallery(true)
  assert.equal(get('.frameGrid').scrollTop,130)
})

test('spell review keeps folded state, note input, verdict, filter and keyboard selection without autosaving',async context=>{
  const {get,saved,window}=setup(context)
  const root=get('aside')
  const review=createSpellReview({root,notify:assert.fail,choose:assert.fail})
  context.after(()=>review.dispose())
  review.open(studies[0].id)
  const notes=get('textarea'),filter=get('select')
  notes.value='<script>Własna uwaga 关于火焰</script>'
  notes.dispatchEvent(new window.Event('input'))
  get('[data-vote=revise]').click()
  filter.querySelector('[value=revise]').selected=true
  filter.dispatchEvent(new window.Event('change'))
  const row=get('[data-study]')
  get('[data-fold]').click()
  const folded=root.classList.contains('folded')
  const before=saved.length
  notes.selectionStart=2
  notes.selectionEnd=13
  get('.studyList').scrollTop=7
  await setLanguage('pl')
  review.localize()
  assert.equal(get('[data-study]'),row)
  assert.equal(row.lastElementChild.textContent,t('review.revise'))
  assert.equal(get('select'),filter)
  assert.equal(filter.value,'revise')
  assert.equal(get('.studyList').scrollTop,7)
  assert.equal(get('textarea'),notes)
  assert.equal(notes.selectionStart,2)
  assert.equal(notes.selectionEnd,13)
  assert.equal(notes.value,'<script>Własna uwaga 关于火焰</script>')
  assert.equal(notes.placeholder,t('review.whatShouldChange'))
  assert.equal(root.classList.contains('folded'),folded)
  assert.equal(saved.length,before)
  assert.equal(get('script'),null)
  review.close()
  await setLanguage('de')
  review.localize()
  review.open(studies[0].id)
  assert.equal(get('[data-replay]').textContent,t('review.replay'))
  assert.equal(saved.length,before)
})
