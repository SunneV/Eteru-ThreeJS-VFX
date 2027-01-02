import {listeners} from '../engine/listeners.js'
import {defaultLanguage,languages,languageFor} from '../i18n/languages.js'
import {lang,onLanguageChange,preloadLanguage,setLanguage,t} from '../i18n/runtime.js'
import {preferences} from './preferences.js'

const preference='eteru.ui.language'
export const languageSlot='<eteru-language data-language-slot></eteru-language>'

const flag=entry=>'<img alt="" width="24" height="18" src="./assets/flags/'+entry.flag+'.svg">'
const code=entry=>'<b>'+entry.code.toUpperCase()+'</b>'
const chevron='<svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true"><path d="m1 1 4 4 4-4" stroke="currentColor" stroke-width="1.5"/></svg>'

export function restoreLanguage(){
  const entry=languageFor(preferences.read(preference,'en'))||defaultLanguage
  document.documentElement.lang=lang
  if(entry.code!==lang)return setLanguage(entry.code).catch(()=>false)
}

function renderButton(el){
  const entry=languageFor(lang)
  el.title=t('common.changeLanguage')+' · '+entry.name
  el.setAttribute('aria-label',el.title)
  el.innerHTML=flag(entry)+code(entry)+chevron
}

// The same element can live in a native modal, the HUD or an editor toolbar.
// A menu belongs to the page, never to a gameplay frame or a transient panel.
function defineButton(){
  if(!globalThis.customElements||customElements.get('eteru-language'))return
  customElements.define('eteru-language',class extends HTMLElement{
    connectedCallback(){
      this.tabIndex=0
      this.setAttribute('role','button')
      this.setAttribute('aria-haspopup','dialog')
      this.setAttribute('aria-controls','languageMenu')
      this.setAttribute('aria-expanded','false')
      renderButton(this)
    }
  })
}

export function homeLanguages(){
  const options=languages.map(entry=>
    '<button type="button" lang="'+entry.code+'" aria-label="'+entry.name+'" title="'+entry.name+
    '" data-home-language="'+entry.code+'" aria-pressed="'+(entry.code===lang)+'">'+flag(entry)+code(entry)+'</button>')
  return '<nav class="homeLanguages" aria-label="'+t('common.changeLanguage')+'">'+options.join('')+'</nav>'
}

function menuMarkup(){
  return '<header><h2 id="languageHeading"></h2><button type="button" class="languageClose">×</button></header>'+
    '<div class="languageGrid">'+languages.map(entry=>
      '<button type="button" lang="'+entry.code+'" data-locale="'+entry.code+'">'+
      flag(entry)+'<span>'+entry.name+'</span>'+code(entry)+'</button>').join('')+
    '</div><p role="status" hidden></p>'
}

function prepareLanguages(){
  const queue=languages.filter(entry=>entry.code!==lang)
  let timer
  function next(){
    const entry=queue.shift()
    if(!entry)return
    preloadLanguage(entry.code).catch(()=>{}).finally(()=>{
      if(timer!==null)timer=setTimeout(next,85)
    })
  }
  timer=setTimeout(next,350)
  return ()=>{clearTimeout(timer);timer=null}
}

export function mountLanguageMenu(){
  if(!globalThis.customElements||!globalThis.HTMLElement)return ()=>{}
  defineButton()
  const events=listeners(),dialog=document.createElement('dialog')
  dialog.id='languageMenu'
  dialog.setAttribute('aria-labelledby','languageHeading')
  dialog.innerHTML=menuMarkup()
  document.body.append(dialog)
  const heading=dialog.querySelector('h2'),close=dialog.querySelector('.languageClose')
  const rows=[...dialog.querySelectorAll('[data-locale]')],notice=dialog.querySelector('p')
  let anchor,selection=0
  function update(){
    const preparing=document.querySelector('#preparingScene')
    if(preparing)preparing.textContent=t('navigation.preparingScene')
    const recover=document.querySelector<HTMLElement>('#recover')
    if(recover){
      recover.textContent=t('navigation.showTools')
      recover.title=recover.textContent+' (H)'
    }
    document.querySelector('#editor')?.setAttribute('aria-label',t('navigation.effectSettings'))
    document.querySelector('#spellReview')?.setAttribute('aria-label',t('navigation.spellReview'))
    if(preparing&&!preparing.closest('[hidden]'))document.querySelector('#view')?.setAttribute('aria-label',t('navigation.text3dPreviewDragToOrbitAndScroll'))
    for(const button of document.querySelectorAll('eteru-language'))renderButton(button)
    heading.textContent=t('common.language')
    close.setAttribute('aria-label',t('common.close'))
    for(const row of rows)row.setAttribute('aria-pressed',String((row as HTMLElement).dataset.locale===lang))
  }
  function announce(detail){document.dispatchEvent(new CustomEvent('eteru:language-menu',{detail}))}
  function position(){
    if(!anchor||!dialog.open)return
    const box=anchor.getBoundingClientRect()
    const {offsetWidth:w,offsetHeight:h}=dialog
    dialog.style.left=Math.max(10,Math.min(innerWidth-w-10,box.right-w))+'px'
    const y=box.bottom+8+h<innerHeight?box.bottom+8:Math.max(10,box.top-8-h)
    dialog.style.top=Math.min(innerHeight-h-10,y)+'px'
  }
  function hide(){
    if(!anchor)return
    anchor.setAttribute('aria-expanded','false')
    if(dialog.open)dialog.close()
    const target=anchor.isConnected?anchor:[...document.querySelectorAll('eteru-language')].find((el:HTMLElement)=>el.offsetWidth)
    anchor=undefined
    announce(false)
    target?.focus({preventScroll:true})
  }
  function open(el){
    if(anchor)return
    anchor=el
    notice.hidden=true
    el.setAttribute('aria-expanded','true')
    announce(true)
    dialog.showModal()
    position()
    ;(rows.find((row:HTMLElement)=>row.dataset.locale===lang) as HTMLElement).focus({preventScroll:true})
  }
  async function choose(button){
    const token=++selection,home=button.dataset.homeLanguage
    try{
      const changed=await setLanguage(home||button.dataset.locale)
      if(!changed||token!==selection)return
      preferences.write(preference,lang)
      if(home)button.focus({preventScroll:true})
      else hide()
    }catch{
      if(token!==selection)return
      if(home&&button.isConnected){
        const status=document.querySelector<HTMLElement>('#notice')
        status.textContent=t('common.loadError')
        status.hidden=false
        return
      }
      notice.textContent=t('common.loadError')
      notice.hidden=false
    }
  }
  events.on(document,'pointerdown',event=>{
    if(event.target.closest?.('eteru-language'))event.stopPropagation()
  },true)
  events.on(document,'click',event=>{
    const home=event.target.closest?.('[data-home-language]')
    if(home){event.stopPropagation();choose(home);return}
    const button=event.target.closest?.('eteru-language')
    if(button){event.stopPropagation();open(button)}
  },true)
  function warmOption(event){
    const row=event.target.closest?.('[data-locale]')
    if(row)preloadLanguage(row.dataset.locale).catch(()=>{})
  }
  events.on(document,'pointerover',event=>{
    const button=event.target.closest?.('[data-home-language]')
    if(button)preloadLanguage(button.dataset.homeLanguage).catch(()=>{})
  })
  events.on(dialog,'pointerover',warmOption)
  events.on(dialog,'focusin',warmOption)
  events.on(dialog,'click',event=>{
    event.stopPropagation()
    const row=event.target.closest('[data-locale]')
    if(row)choose(row)
    else if(event.target===close||event.target===dialog)hide()
  })
  events.on(dialog,'cancel',event=>{event.preventDefault();hide()})
  events.on(window,'resize',position)
  events.on(window,'keydown',event=>{
    if(!dialog.open){
      const trigger=event.target.closest?.('eteru-language')
      if(!trigger||!['Enter',' '].includes(event.key))return
      event.preventDefault()
      event.stopPropagation()
      if(!event.repeat)open(trigger)
      return
    }
    event.stopPropagation()
    const i=rows.indexOf(document.activeElement)
    const columns=(rows[0] as HTMLElement).offsetTop===(rows[1] as HTMLElement).offsetTop?2:1
    const move={ArrowRight:i+1,ArrowLeft:i-1,ArrowDown:i+columns,ArrowUp:i-columns,Home:0,End:rows.length-1}
    if(event.key==='Escape'){event.preventDefault();hide()}
    else if(Object.hasOwn(move,event.key)){
      event.preventDefault()
      ;(rows[(move[event.key]+rows.length)%rows.length] as HTMLElement).focus()
    }
  },true)
  update()
  const off=onLanguageChange(update),cancel=prepareLanguages()
  return ()=>{cancel();off();events.dispose();hide();dialog.remove()}
}
