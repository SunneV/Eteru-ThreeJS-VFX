import {effects} from '../catalog/collection.js'
import {names,category} from '../i18n/lang.js'

// This is a data export. Keep the stable renderer slug in type so consumers
// can dispatch directly without localization overhead.
const fold=value=>String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const documents=new Map()
function searchable(e){
  if(!documents.has(e.id))documents.set(e.id,fold([
    e.kind,...names(e),category(e.cat),e.inspiration,e.element,e.keywords
  ].join(' ')))
  return documents.get(e.id)
}

export function jsRows({includeId=false,includeTiming=false,
  query='',scope='all',currentId=0,favorites=new Set(),kind=''}={}){
  const search=fold(query.trim())
  const id=/^#?\d+$/.test(search)?Number(search.replace('#','')):null
  const words=search.split(/\s+/)
  const rows=[]
  for(const e of effects){
    if(scope==='current'&&e.id!==currentId)continue
    if(scope==='favorites'&&!favorites.has(e.id))continue
    if(kind&&kind!==e.kind)continue
    if(id!==null?e.id!==id:search&&!words.every(w=>searchable(e).includes(w)))continue
    const [name,description]=names(e)
    const row=includeId?{id:e.id}:{}
    Object.assign(row,{name,type:e.kind,description})
    if(includeTiming){
      const playback=e.shieldMode==='still'?'still':e.loop?'loop':'once'
      const durationSeconds=playback==='still'?null:+(e.duration/e.energy).toFixed(4)
      Object.assign(row,{playback,durationSeconds})
    }
    rows.push(row)
  }
  return rows
}

// Keep one item per line. The array alone is valid JSON. The declaration
// can also be pasted in an inline script without ending its script element.
function source(rows){
  const lines=rows.map(row=>{
    const fields=Object.entries(row).map(([key,value])=>JSON.stringify(key)+': '+JSON.stringify(value))
    return '  { '+fields.join(', ')+' }'
  })
  return ('const effects = [\n'+lines.join(',\n')+'\n];\n// Eteru-ThreeJS-VFX · SunneV · Apache-2.0\n')
    .replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029')
}
export function serialize(options={}){return source(jsRows(options))}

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
  let panel,opts,version=0
  const $=q=>panel.querySelector(q)
  const active=()=>panel&&dialog.contains(panel)
  const count=n=>n.toLocaleString('en-US')
  const scopeText=()=>opts.scope==='current'?'Selected':opts.scope==='favorites'?'Favorites':'Catalog'

  function status(text,emphasis=false){
    const target=$('[data-js="status"]')
    target.textContent=text
    target.classList.toggle('isResult',emphasis)
  }
  function update(){
    version++
    const rows=jsRows(opts),n=rows.length
    const code=$('[data-js="source"]')
    code.value=source(rows)
    code.scrollTop=code.scrollLeft=0
    code.lang='en'
    $('[data-js="count"]').textContent=count(n)+' / '+count(effects.length)
    $('[data-js="file"]').textContent='Eteru-ThreeJS-VFX-effects.js'
    $('[data-js="copy"]').disabled=!n
    $('[data-js="download"]').disabled=!n
    $('[data-js="copy"] span').textContent='Copy ('+count(n)+')'
    $('[data-js="clear"]').hidden=!opts.query&&!opts.kind&&opts.scope==='all'
    status(n?scopeText()+' · Each variant has its own entry.':
      'No results. Try a different filter or search.')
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
    status(ok?'Code copied to clipboard.':
      'Code selected. Press Ctrl+C or ⌘C to copy.',true)
  }

  dialog.addEventListener('click',e=>{
    if(!active())return
    const button=e.target.closest('button[data-js]')
    if(!button||button.disabled||!panel.contains(button))return
    switch(button.dataset.js){
      case 'copy':copy();break
      case 'download':
        try{download($('[data-js="source"]').value)}
        catch{status('Download unavailable. Use the Copy button.',true)}
        break
      case 'clear':
        opts.query='';opts.scope='all';opts.kind=''
        $('[data-js="query"]').value=''
        $('[data-js="scope"]').selectedIndex=0
        $('[data-js="kind"]').selectedIndex=0
        update()
        break
    }
  })
  dialog.addEventListener('input',e=>{
    if(!active()||!panel.contains(e.target)||e.target.dataset.js!=='query')return
    opts.query=e.target.value
    update()
  })
  dialog.addEventListener('change',e=>{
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
    const option=(key,label,selected=false)=>'<option value="'+esc(key)+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>'
    const select=(key,label,items)=>'<label>'+label+'<select data-js="'+key+'" aria-label="'+label+'">'+items+'</select></label>'
    const check=(key,label)=>'<label class="jsFlag"><input type="checkbox" data-js="'+key+'">'+label+'</label>'
    const button=(key,title,art,primary=false)=>'<button type="button" class="action'+(primary?' green':'')+'" data-js="'+key+'">'+icon(art)+'<span>'+title+'</span></button>'
    const query='Name, description or #ID'
    const types=[...new Set(effects.map(e=>e.kind))].sort()
    showModal('jsIndex','JavaScript catalog','book',
      '<div class="jsPane"><div class="jsFilters">'+
      '<label class="jsSearch">'+icon('search')+'<input autocomplete="off" type="search" class="inp" data-js="query" aria-label="'+query+'" placeholder="'+query+'"></label>'+
      select('scope','Scope',option('all','All effects')+option('current','Selected #'+currentId)+option('favorites','Favorites ('+favorites.size+')'))+
      select('kind','Type',option('','Any type')+types.map(k=>option(k,k)).join(''))+
      '</div><div class="jsOptions">'+
      check('includeId','ID')+check('includeTiming','Playback and time (s)')+
      '</div><div class="jsPreview"><div>'+icon('code')+'<b data-js="file"></b><span data-js="count"></span></div>'+
      '<textarea readonly spellcheck="false" tabindex="0" data-js="source" aria-label="JavaScript source"></textarea></div>'+
      '<div class="jsFoot"><span data-js="status" role="status" aria-live="polite"></span>'+
      button('clear','Clear','restart')+button('download','Save .js','download')+
      button('copy','Copy','copy',true)+'</div></div>')
    panel=dialog.querySelector('.jsPane')
    update()
  }
  return {open}
}
