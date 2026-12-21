import {kindLabel} from '../i18n/kindLabel.js'
import {formatNumber,lang,t} from '../i18n/runtime.js'
import {category,names} from '../i18n/lang.js'
import {catalogTerm} from '../i18n/catalogText.js'
import {listeners} from '../engine/listeners.js'
import {effects} from '../catalog/collection.js'
import {jsRows,serialize,source} from '../export/jsIndex.js'
export {jsRows,serialize}

function download(source){
  const file=new Blob([source],{type:'text/javascript;charset=utf-8'})
  const url=URL.createObjectURL(file)
  const a=document.createElement('a')
  a.href=url
  a.download='Eteru-ThreeJS-VFX-effects.js'
  document.body.append(a)
  try{a.click()}finally{
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),40000)
  }
}

export function createJsIndex({dialog,showModal,getCurrent,esc,icon}){
  const events=listeners()
  let panel,opts,aliases,aliasLanguage,feedback='',total=0,version=0
  const $=q=>panel.querySelector(q)
  const active=()=>panel&&dialog.contains(panel)
  const count=n=>formatNumber(n,0)
  const scopeText=()=>opts.scope==='current'?t('library.selected'):opts.scope==='favorites'?t('library.favorites'):t('library.catalog')

  function status(key=''){
    feedback=key
    const target=$('[data-js="status"]')
    target.textContent=key?t(key):total?t('extraReview.variants',{scope:scopeText()}):t('library.noResultsTryADifferentFilterOr')
    target.classList.toggle('isResult',Boolean(key))
  }
  function counters(){
    $('[data-js="count"]').textContent=count(total)+' / '+count(effects.length)
    $('[data-js="copy"] span').textContent=t('extraReview.copyEffects',{count:count(total)})
  }
  function localize(){
    if(!active())return
    const title=dialog.querySelector('#modalName')
    if(title)title.textContent=t('about.javaScriptCatalog')
    const query=$('[data-js="query"]')
    query.placeholder=t('library.nameDescriptionOrId')
    query.setAttribute('aria-label',query.placeholder)
    const scopes={
      all:t('library.allEffects'),
      current:t('extraReview.selectedEffect',{id:opts.currentId}),
      favorites:t('extraReview.favoriteEffects',{count:count(opts.favorites.size)})
    }
    for(const [key,caption] of [['scope',t('library.scope')],['kind',t('library.type')]]){
      const input=$('[data-js="'+key+'"]')
      input.setAttribute('aria-label',caption)
      input.parentElement.querySelector('span').textContent=caption
      for(const option of input.querySelectorAll('option')){
        option.textContent=key==='scope'?scopes[option.value]:option.value?kindLabel(option.value):t('library.anyType')
      }
    }
    $('[data-js="includeTiming"] + span').textContent=t('library.playbackAndTimeS')
    $('[data-js="source"]').setAttribute('aria-label',t('library.javaScriptSource'))
    $('[data-js="clear"] span').textContent=t('common.clear')
    $('[data-js="download"] span').textContent=t('library.saveJs')
    counters()
    status(feedback)
  }

  // Capture the query's language until the user edits it. Switching UI
  // language cannot change an active selection or interrupt a clipboard write.
  function setQuery(value){
    opts.query=value
    opts.aliasesFor=null
    if(lang==='en'||!value.trim()||/^#?\d+$/.test(value.trim()))return
    if(aliasLanguage!==lang){
      aliasLanguage=lang
      const labels=new Map(effects.map(e=>[e.id,[names(e)[1],category(e.cat),kindLabel(e.kind),catalogTerm(e.element)].join(' ')]))
      aliases=entry=>labels.get(entry.id)
    }
    opts.aliasesFor=aliases
  }
  function update(){
    version++
    const rows=jsRows(opts)
    total=rows.length
    const code=$('[data-js="source"]')
    code.value=source(rows)
    code.scrollTop=code.scrollLeft=0
    code.lang='en'
    counters()
    $('[data-js="file"]').textContent='Eteru-ThreeJS-VFX-effects.js'
    $('[data-js="copy"]').disabled=!total
    $('[data-js="download"]').disabled=!total
    $('[data-js="clear"]').hidden=!opts.query&&!opts.kind&&opts.scope==='all'
    status()
  }
  function selectText(code){
    code.focus({preventScroll:true})
    code.select()
    code.setSelectionRange?.(0,code.value.length)
  }
  async function copy(){
    const code=$('[data-js="source"]'),stamp=version
    const current=()=>active()&&stamp===version
    let ok=false
    try{
      if(globalThis.navigator?.clipboard?.writeText){
        await globalThis.navigator.clipboard.writeText(code.value)
        ok=true
      }
    }catch{ /* Local files may lack Clipboard API permission. */ }
    if(!current())return
    if(!ok){
      selectText(code)
      try{ok=!!document.execCommand?.('copy')}catch{ /* Leave selected for native copy. */ }
    }
    if(!current())return
    status(ok?'library.codeCopiedToClipboard':'library.codeSelectedPressCtrlCOrC')
  }

  events.on(dialog,'click',e=>{
    if(!active())return
    const button=e.target.closest('button[data-js]')
    if(!button||button.disabled||!panel.contains(button))return
    switch(button.dataset.js){
      case 'copy':copy();break
      case 'download':
        try{download($('[data-js="source"]').value)}
        catch{status('library.downloadUnavailableUseTheCopyButton')}
        break
      case 'clear':
        setQuery('');opts.scope='all';opts.kind=''
        $('[data-js="query"]').value=''
        $('[data-js="scope"]').selectedIndex=0
        $('[data-js="kind"]').selectedIndex=0
        update()
        break
    }
  })
  events.on(dialog,'input',e=>{
    if(!active()||!panel.contains(e.target)||e.target.dataset.js!=='query')return
    setQuery(e.target.value)
    update()
  })
  events.on(dialog,'change',e=>{
    if(!active()||!panel.contains(e.target))return
    const key=e.target.dataset.js
    if(['includeId','includeTiming'].includes(key))opts[key]=e.target.checked
    else if(['scope','kind'].includes(key))opts[key]=e.target.value
    else return
    update()
  })

  function open(){
    const context=getCurrent?.()||{}
    const currentId=(context.state||context).id||effects[0].id
    const favorites=context.fav||new Set()
    opts={includeId:false,includeTiming:false,scope:'all',kind:'',query:'',currentId,favorites}
    const select=(key,values)=>'<label><span></span><select data-js="'+key+'">'+
      values.map(value=>'<option value="'+esc(value)+'"></option>').join('')+'</select></label>'
    const check=(key,text='')=>'<label class="jsFlag"><input type="checkbox" data-js="'+key+'"><span>'+text+'</span></label>'
    const button=(key,art,primary=false)=>'<button type="button" class="action'+(primary?' green':'')+'" data-js="'+key+'">'+icon(art)+'<span></span></button>'
    const types=[...new Set(effects.map(e=>e.kind))].sort()
    showModal('jsIndex',t('about.javaScriptCatalog'),'book',
      '<div class="jsPane"><div class="jsFilters">'+
      '<label class="jsSearch">'+icon('search')+'<input autocomplete="off" type="search" class="inp" data-js="query"></label>'+
      select('scope',['all','current','favorites'])+select('kind',['',...types])+
      '</div><div class="jsOptions">'+check('includeId','ID')+check('includeTiming')+
      '</div><div class="jsPreview"><div>'+icon('code')+'<b data-js="file"></b><span data-js="count"></span></div>'+
      '<textarea readonly spellcheck="false" tabindex="0" data-js="source"></textarea></div>'+
      '<div class="jsFoot"><span data-js="status" role="status" aria-live="polite"></span>'+
      button('clear','restart')+button('download','download')+button('copy','copy',true)+'</div></div>')
    panel=dialog.querySelector('.jsPane')
    update()
    localize()
  }
  return {open,localize,dispose(){events.dispose();panel=opts=aliases=null}}
}
