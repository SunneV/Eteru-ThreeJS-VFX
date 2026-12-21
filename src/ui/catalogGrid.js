import {languageSlot} from './languageMenu.js'
import {icon} from './icons.js'
import {lang,onLanguageChange,t} from '../i18n/runtime.js'

// The native dialogs own their own language picker so it remains accessible
// while the browser marks everything outside the modal as inert.
export function catalogHeader(glyph,save=''){
  return '<div class="acTop">'+glyph+'<strong></strong><label>'+icon('search')+
    '<input type="search"></label>'+save+languageSlot+
    '<button data-dismiss>'+icon('close')+'</button></div>'
}

export function translateCatalog(box,{title,find,placeholder,close},translate,render){
  const search=box.querySelector('input')
  function refresh(){
    box.setAttribute('aria-label',t(title))
    box.querySelector('.acTop strong').textContent=t(title)
    search.setAttribute('aria-label',t(find))
    search.placeholder=t(placeholder)
    box.querySelector('[data-dismiss]').setAttribute('aria-label',t(close))
    translate?.()
    if(!box.open)return
    const saved=[...box.querySelectorAll('.acList,.acActions,.acGrid')].map(el=>[el,el.scrollTop,el.scrollLeft])
    render(false)
    for(const [el,top,left] of saved){el.scrollTop=top;el.scrollLeft=left}
  }
  refresh()
  return onLanguageChange(refresh)
}

// Attack and barrier catalogs have a fixed order. Keep the matching nodes
// mounted when a filter changes, including the active keyboard target.
export function catalogGrid(host,emptyId,createCard){
  const cards=new Map()
  const empty=host.ownerDocument.createElement('div')
  empty.className='acEmpty'
  const clear=host.ownerDocument.createElement('button')
  clear.dataset.clear=''
  const caption=host.ownerDocument.createElement('span')
  empty.append(caption,clear)

  return function paint(entries,updateCard){
    const visible=new Set(entries)
    for(const [entry,card] of cards){
      if(visible.has(entry))continue
      card.element.remove()
      cards.delete(entry)
    }
    if(!entries.length){
      clear.textContent=t('combatLibrary.clear')
      caption.textContent=t(emptyId)+' '
      if(!empty.parentElement)host.append(empty)
      return
    }
    empty.remove()
    let cursor=host.firstElementChild
    for(const entry of entries){
      let card=cards.get(entry)
      if(!card){
        card=createCard(entry)
        cards.set(entry,card)
      }
      if(card.language!==lang){
        card.translate?.()
        card.language=lang
      }
      updateCard(card,entry)
      if(cursor===card.element)cursor=cursor.nextElementSibling
      else host.insertBefore(card.element,cursor)
    }
  }
}
