import {filterRows,previewLink,reviews,variants} from './model.js'
import {agentCards,card,icon} from './cards.js'
import {player as makePlayer} from './player.js'
import {feedback} from './feedback.js'

const $=q=>document.querySelector(q),put=(q,text)=>$(q).textContent=text
const visitKey='eteru-review-visits-1',importedKey='eteru-reviewed-before-neutral-1'
const visits=JSON.parse(localStorage.getItem(visitKey)||'{}')
// Migrate visits made before neutral ratings exactly once per browser.
if(!localStorage.getItem(importedKey)){
  localStorage.setItem(importedKey,JSON.stringify(Object.keys(visits).filter(k=>visits[k]>0)))
}
const imported=new Set(JSON.parse(localStorage.getItem(importedKey)).map(Number))
const player=makePlayer(),search=$('#search'),filter=$('#filter')
let rows=[],id=5017,mode='default',viewed=Number(sessionStorage.getItem('review-refresh'))
let state,review,previous='',revision,pending
sessionStorage.removeItem('review-refresh')
const comments=feedback(()=>({id,mode,rows,state,review,player}),sync,select)

function visit(){
  if(viewed===id)return
  viewed=id
  visits[id]=(visits[id]||0)+1
  localStorage.setItem(visitKey,JSON.stringify(visits))
}
function select(target){
  if(location.hash!=='#'+target)location.hash=target
  else route()
}
function comment(target){
  const panel=$('#feedback')
  panel.hidden=target===id&&!panel.hidden
  if(target!==id)select(target)
  else paint()
  if(!panel.hidden)$('textarea').focus()
}
function list(scroll){
  const nav=$('nav'),top=nav.scrollTop
  const view={active:id,media:state.media,visits,review,feedback:!$('#feedback').hidden,select,comment,rate:comments.rate}
  rows=filterRows(state,review,visits,filter.value,search.value)
  nav.replaceChildren(...rows.map(row=>card(row,view)))
  if(!rows.length)nav.textContent=filter.value==='recheck'?'Wszystkie poprawki ocenione ✓':'Brak wyników'
  nav.scrollTop=scroll==='top'?0:top
  if(scroll==='active')nav.querySelector('.chosen')?.scrollIntoView({block:'nearest'})
}
function modes(row){
  const tabs=$('#tabs')
  tabs.replaceChildren()
  for(const [key,label] of Object.entries(variants)){
    if(key===row.defaultMode||key!=='default'&&!state.media[id+'-'+key])continue
    const btn=document.createElement('button')
    const title=state.media[id+'-peony']?'Lotos':variants[row.defaultMode]||label
    btn.textContent=key==='default'?title:label
    btn.classList.toggle('active',key===mode)
    btn.setAttribute('aria-pressed',String(key===mode))
    btn.onclick=()=>select(id+(key==='default'?'':'-'+key))
    tabs.append(btn)
  }
  tabs.hidden=tabs.childElementCount===1
}
function shuffle(){
  const url=new URL($('#open').href)
  url.searchParams.set('seed',String(1+Math.floor(Math.random()*2147483646)))
  $('#shuffle').href=url
}
function paint(scroll?){
  if(!state)return
  const agents=location.hash==='#agenci'
  $('main').hidden=agents
  $('#agents').hidden=!agents
  player.hide(agents)
  const tab=agents?'team':filter.value==='combat'?'battle':filter.value==='recheck'?'recheck':'fx'
  for(const btn of document.querySelectorAll('#switch button'))btn.classList.toggle('active',btn.id===tab+'Tab')
  const count=state.list.filter(x=>state.media[x.id+'-default']).length
  const unrated=state.list.filter(x=>!review.rating(x.id)).length
  put('#task',state.title)
  put('#recheckTab','Po poprawkach · '+state.list.filter(review.recheck).length)
  const gifs=state.list.reduce((sum,row)=>{
    const modes=row.modes||Object.keys(variants).concat('before')
    const reference=!!state.media[row.id+'-before']&&!modes.includes('before')
    return sum+Number(reference)+modes.filter(m=>m!==row.defaultMode&&state.media[row.id+'-'+m]).length
  },0)
  put('#counts',count+' / '+state.list.length+' gotowych · '+unrated+' do oceny · '+gifs+' GIF')
  $('#bar').max=state.list.length
  $('#bar').value=count
  if(agents)return agentCards($('#agents'),state,target=>{filter.value='';search.value='';select(target)})
  const row=state.list.find(x=>x.id===id)||state.list[0]
  if(!row)return
  id=row.id
  if(!Object.hasOwn(variants,mode)||!state.media[id+'-'+mode]||mode===row.defaultMode)mode='default'
  visit()
  put('#name',row.name+'  #'+id)
  put('#detail',state.descriptions?.[id]||state.detail)
  put('#changeTitle',state.descriptions?.[id]?'Co zmieniłem':'W trakcie')
  $('#open').href=state.editor+'/'+previewLink(row,mode)
  $('#open').textContent=row.query?'Otwórz bitwę ↗':'Otwórz efekt ↗'
  shuffle()
  list(scroll)
  modes(row)
  player.show(row,mode,state.media)
  comments.paint()
}

function route(){
  if(!state)return
  const [target,option]=location.hash.slice(1).split('-')
  if(target==='poprawione'||target==='bitwy'){
    filter.value=target==='bitwy'?'combat':'recheck'
    search.value=''
    const queue=filterRows(state,review,visits,filter.value,'')
    const focus=target==='bitwy'&&queue.find(row=>row.id===90012)
    id=focus?.id||queue[0]?.id||id
    mode='default'
  }else if(target!=='agenci'){
    id=Number(target)||5017
    mode=option||'default'
  }
  paint('active')
}
async function refresh(){
  try{
    const res=await fetch('/state')
    if(!res.ok)throw Error('Offline')
    const text=await res.text()
    if(previous!==text){
      const next=JSON.parse(text),first=!state
      if(first)revision=next.revision
      state=next
      review=reviews(state,imported)
      if(first)route()
      else paint()
      previous=text
    }
    if(revision!==state.revision&&comments.canReload()){
      sessionStorage.setItem('review-refresh',String(viewed))
      location.reload()
    }
    put('#live','● Połączono')
  }catch{put('#live','○ Ponawiam połączenie')}
}
async function sync(){
  if(pending)await pending
  pending=refresh()
  try{await pending}finally{pending=null}
}
function move(step){
  if(!rows.length)return
  const i=rows.findIndex(x=>x.id===id)
  select(rows[i<0?0:(i+step+rows.length)%rows.length].id)
}
window.onhashchange=route
window.onresize=()=>paint('active')
search.oninput=()=>paint('top')
filter.onchange=()=>{
  paint('top')
  if(rows.length&&!rows.some(x=>x.id===id))select(rows[0].id)
}
$('#fxTab').onclick=()=>{
  search.value=''
  filter.value=''
  select(id+(mode==='default'?'':'-'+mode))
}
$('#teamTab').onclick=()=>select('agenci')
$('#battleTab').onclick=()=>select('bitwy')
$('#recheckTab').onclick=()=>select('poprawione')
$('#next').onclick=()=>move(1)
$('#prev').onclick=()=>move(-1)
document.addEventListener('keydown',e=>{
  if((e.target as Element).matches('input,select,textarea')||$('dialog').open||e.altKey||e.ctrlKey||$('main').hidden)return
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault()
    if(!e.repeat)comments.rate(id,e.key==='ArrowUp'?'👍':'👎')
  }
  if(e.key==='ArrowRight')move(1)
  if(e.key==='ArrowLeft')move(-1)
})
$('#vote button:first-child').innerHTML=icon('yes')
$('#vote button:last-child').innerHTML=icon('no')
$('#shuffle').innerHTML=icon('shuffle')
$('#shuffle').onclick=shuffle
$('#copy').innerHTML=icon('copy')
$('#copy').onclick=async()=>{
  const text=$('#name').textContent.replace(/  /g,' ')
  try{await navigator.clipboard.writeText(text);$('#copy').innerHTML=icon('yes')}
  catch{
    const area=document.createElement('textarea')
    document.body.append(area)
    area.value=text
    area.select()
    $('#copy').innerHTML=icon(document.execCommand('copy')?'yes':'no')
    area.remove()
  }
  setTimeout(()=>$('#copy').innerHTML=icon('copy'),1500)
}
sync()
setInterval(sync,1800)
