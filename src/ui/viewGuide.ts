import {t} from '../i18n/runtime.js'
import {listeners} from '../engine/listeners.js'
import {arrange} from './guideLayout.js'
import {guideViews} from './guideViews.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {icon} from './icons.js'

const HOLE=5,ICONS=12
const box=r=>({x:r.left,y:r.top,w:r.width,h:r.height})
const shown=node=>{
  if(!node||node.closest('[hidden]'))return false
  const r=node.getBoundingClientRect()
  return r.width>4&&r.height>4&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight&&getComputedStyle(node).visibility!=='hidden'
}

// Buttons that carry only a picture are named after their own tooltip, so
// the note never drifts away from the button. A trailing "(K)" is its key.
function pictures(selector){
  const seen=new Set(),rows=[]
  for(const button of selector?document.querySelectorAll(selector):[]){
    const label=button.getAttribute('aria-label')||button.title,mark=button.querySelector('svg')
    if(!mark||!label||seen.has(label)||rows.length>=ICONS||!shown(button))continue
    if([...button.querySelectorAll('span,b')].some(node=>node.textContent.trim()&&node.getBoundingClientRect().width>4))continue
    seen.add(label)
    const [,name,key]=label.replace(/^Eteru[^·]*· /,'').match(/^(.*?)(?:\s*[(（]([^()（）]{1,12})[)）])?$/)
    rows.push('<li>'+mark.outerHTML+'<span>'+esc(name.split(' · ')[0])+'</span>'+(key?'<kbd>'+esc(key)+'</kbd>':'')+'</li>')
  }
  return rows.length?`<ul${rows.length>6?' class="two"':''}>`+rows.join('')+'</ul>':''
}

function arrow({from,to}){
  const dx=to.x-from.x,dy=to.y-from.y,bend=Math.min(26,Math.hypot(dx,dy)*.18)
  const length=Math.hypot(dx,dy)||1,mx=(from.x+to.x)/2-dy/length*bend,my=(from.y+to.y)/2+dx/length*bend
  return `M${from.x.toFixed(1)} ${from.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`
}
const hole=r=>`M${r.x+8} ${r.y}h${r.w-16}q8 0 8 8v${r.h-16}q0 8-8 8h${16-r.w}q-8 0-8-8v${16-r.h}q0-8 8-8z`

// One modal layer above every view, dialogs included. It shows all notes at
// once where they fit and one after another where they do not.
export function createViewGuide({view,shortcuts}){
  let layer,events,watcher,notes=[],single=false,index=0
  const $=selector=>layer.querySelector(selector)

  function collect(name){
    const found=[]
    for(const [key,selector,title,icons] of guideViews[name]??[]){
      const node=[...document.querySelectorAll(selector)].find(shown)
      if(node)found.push({key,node,title,icons})
    }
    return found
  }
  function markup(name){
    return '<svg class="guideShade" aria-hidden="true"><defs><marker id="guideTip" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1 9 5 1 9z"/></marker></defs>'+
      '<path class="guideDim" fill-rule="evenodd"/><g class="guideLines"></g></svg>'+
      notes.map(({key,title,icons},i)=>`<section class="guideNote" tabindex="0" data-note="${i}" aria-labelledby="note-${key}"><h3 id="note-${key}">${th(title)}</h3><p>${th('guide.'+key)}</p>${pictures(icons)}</section>`).join('')+
      `<footer class="guideBar"><strong>${th('guide.title')}</strong><span class="guideHint">${th('guide.hint')}</span>`+
      `<span class="guideSteps"><button type="button" data-guide="-1" aria-label="${th('creativePath.previous')}" title="${th('creativePath.previous')}">${icon('left')}</button><b></b>`+
      `<button type="button" data-guide="1" aria-label="${th('creativePath.next')}" title="${th('creativePath.next')}">${icon('right')}</button></span>`+
      (name==='survival'?'':`<button type="button" data-guide="keys">${icon('keyboard')}<span>${th('about.keyboardShortcuts')}</span></button>`)+
      `<button type="button" class="guideClose" data-guide="close">${th('common.close')}</button></footer>`
  }

  function draw(){
    if(!layer)return
    const width=innerWidth,height=innerHeight,cards=[...layer.querySelectorAll('.guideNote')]
    const holes=notes.map(({node})=>{
      const r=box(node.getBoundingClientRect())
      const x=Math.max(2,r.x-HOLE),y=Math.max(2,r.y-HOLE)
      return {x,y,w:Math.min(width-2,r.x+r.w+HOLE)-x,h:Math.min(height-2,r.y+r.h+HOLE)-y}
    })
    for(const card of cards)card.hidden=false
    const sizes=cards.map(card=>({w:Math.ceil(card.offsetWidth),h:Math.ceil(card.offsetHeight)}))
    const area={x:0,y:0,w:width,h:height}
    // The bar settles on the calmest height, the middle when all are equal.
    const rail=$('.guideBar'),wide=rail.offsetWidth,tall=rail.offsetHeight
    const spots=[.5,.4,.6,.3,.7,.2,.8,.93].map((share,i)=>{
      const spot={x:(width-wide)/2,y:height*share-tall/2,w:wide,h:tall}
      const covered=holes.reduce((sum,r)=>sum+Math.max(0,Math.min(r.x+r.w,spot.x+wide)-Math.max(r.x,spot.x))*Math.max(0,Math.min(r.y+r.h,spot.y+tall)-Math.max(r.y,spot.y)),0)
      return {spot,cost:covered+i}
    })
    const bar=spots.reduce((a,b)=>b.cost<a.cost?b:a).spot
    rail.style.setProperty('--bar-y',Math.round(bar.y)+'px')
    // The bar takes part as a finished note, so nothing lands on it.
    const free=(boxes,taken)=>arrange(boxes.map(i=>holes[i]),boxes.map(i=>sizes[i]),area,14,[taken])
    const everything=notes.map((_,i)=>i)
    const all=width>=900&&height>=560?free(everything,bar):null
    single=!all
    layer.classList.toggle('single',single)
    const foot=single?box(rail.getBoundingClientRect()):bar
    index=Math.min(index,notes.length-1)
    const places=all??everything.map(i=>i===index?free([i],foot)?.[0]:null)
    let lines=''
    places.forEach((place,i)=>{
      const card=cards[i]
      card.hidden=single&&i!==index
      if(card.hidden)return
      // An area as large as the screen gets its note on top, without an arrow.
      const spot=place??{x:(width-sizes[i].w)/2,y:Math.max(10,(foot.y-sizes[i].h)/2)}
      card.style.transform=`translate(${Math.round(spot.x)}px,${Math.round(spot.y)}px)`
      if(place)lines+=`<path data-line="${i}" marker-end="url(#guideTip)" d="${arrow(place)}"/>`
    })
    const open=single?[holes[index]]:holes
    $('.guideDim').setAttribute('d',`M0 0H${width}V${height}H0z`+open.map(hole).join(''))
    $('.guideLines').innerHTML=open.map((r,i)=>`<path class="guideFrame" data-line="${single?index:i}" d="${hole(r)}"/>`).join('')+lines
    $('.guideSteps b').textContent=index+1+' / '+notes.length
  }
  function mark(i){
    for(const node of layer.querySelectorAll('[data-line],[data-note]'))node.classList.toggle('on',+(node.dataset.line??node.dataset.note)===i)
  }
  function step(by){
    if(single){
      const inNote=document.activeElement?.closest?.('.guideNote')
      index=(index+by+notes.length)%notes.length
      draw();mark(index)
      // A hidden note loses the focus, and keys would reach the editor.
      if(inNote)layer.querySelector('[data-note="'+index+'"]').focus({preventScroll:true})
      return
    }
    const cards=[...layer.querySelectorAll('.guideNote')],now=cards.indexOf(document.activeElement)
    cards[(now+by+cards.length)%cards.length].focus()
  }
  function close(){
    if(!layer)return
    events.dispose()
    watcher?.disconnect()
    const old=layer
    layer=null
    old.close?.()
    old.remove()
  }

  function open(){
    if(layer){close();return true}
    const name=view()
    notes=collect(name)
    if(!notes.length)return false
    layer=document.createElement('dialog')
    layer.id='viewGuide'
    layer.setAttribute('aria-label',t('guide.title'))
    layer.innerHTML=markup(name)
    document.body.append(layer)
    layer.showModal?.()
    index=0
    events=listeners()
    events.on(layer,'cancel',e=>{e.preventDefault();close()})
    events.on(layer,'click',e=>{
      const command=e.target.closest('[data-guide]')?.dataset.guide
      if(command==='1'||command==='-1')step(+command)
      else if(command==='keys'){close();shortcuts()}
      else if(command==='close'||!e.target.closest('.guideNote,.guideBar'))close()
      e.stopPropagation()
    })
    // Keys belong to the guide while it is open, not to the editor below.
    events.on(layer,'keydown',e=>{
      e.stopPropagation()
      if(e.key==='Escape'||e.key==='?'){e.preventDefault();close()}
      else if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();step(1)}
      else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();step(-1)}
    })
    events.on(layer,'focusin',e=>{const note=e.target.closest('[data-note]');if(note)mark(+note.dataset.note)})
    events.on(layer,'pointerover',e=>{const note=e.target.closest('[data-note]');if(note)mark(+note.dataset.note)})
    let timer
    events.on(window,'resize',()=>{clearTimeout(timer);timer=setTimeout(draw,60)})
    // A view that is still opening moves its panels: follow it.
    watcher=globalThis.MutationObserver&&new MutationObserver(()=>{
      if(view()===name){draw();return}
      close();open()
    })
    watcher?.observe(document.body,{attributes:true,attributeFilter:['class','data-workspace']})
    draw()
    if(single)mark(0)
    $('.guideClose').focus({preventScroll:true})
    return true
  }
  return {open,close,get opened(){return !!layer}}
}
