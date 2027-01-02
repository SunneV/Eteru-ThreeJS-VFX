import insects from '../../src/packs/insects/pack.js'
import meadow from '../../src/packs/meadow/pack.js'
import flight,{forms as insectsByForm} from '../../src/packs/insects/runtime.js'
import flora,{forms as plantsByForm} from '../../src/packs/meadow/runtime.js'
import {records as animals} from '../../src/packs/insects/list.js'
import {records as plants} from '../../src/packs/meadow/list.js'
import * as bugs from './catalogue.js'
import * as leaves from './plants.js'
import {closeUp} from './macro.js'
import {study} from './stage.js'
import {detailView} from './detail.js'
import {lineup,navigatorFor} from './navigation.js'
import {validSeed,cueKey,studyLink,readLink} from './links.js'

const garden=document.documentElement.dataset.book==='meadow'
const [pack,records,runtime,{pages,collection}]=garden?[meadow,plants,flora,leaves]:[insects,animals,flight,bugs]

const forms=garden?plantsByForm:insectsByForm
const get=id=>document.getElementById(id)
const seed=get('seed') as HTMLInputElement,time=get('time') as HTMLInputElement,speed=get('speed') as HTMLSelectElement,weight=get('weight') as HTMLInputElement
const play=get('play'),full=get('full'),screen=get('screen')
const compare=get('compare')
const detail=get('detail')
if(garden)detail.remove()
else detail.hidden=false
const shots=document.querySelectorAll('[data-shot]')
const catalogue=pack.catalog()
const fixed=(n,d=2)=>Number(n).toFixed(d).replace('.',',')
const line=time=>fixed(time)+' s'
let nav,last=0,paired=false,playing=true,t=0,page,record,active,stage,previousPhase
let currentSeed,pinnedSeed,action='',detailStart,visitedDetail=false
function watchingDetail(){
  return detail.getAttribute('aria-pressed')==='true'
}
function showRate(){
  if(garden)return
  get('wingRate').textContent=visitedDetail?speed.selectedOptions[0].textContent:'¼×'
  const target=page.focus?.label??'Skrzydła'
  detail.title=watchingDetail()?'Powtórz zbliżenie · '+target:visitedDetail?
    'Śledź od bieżącego momentu · '+target:'Zobacz w zwolnionym tempie · '+target
}
function mark(name){
  if(name!==detail.dataset.shot&&(action==='nasady'||action==='zblizenie')){
    action=''
    address()
  }
  for(const button of shots)button.setAttribute('aria-pressed',String((button as HTMLElement).dataset.shot===name))
  showRate()
}
function run(on){
  playing=on
  play.setAttribute('aria-label',on?'Pauza':'Odtwórz')
  get('icon').setAttribute('d',on?'M8 5v14m8-14v14':'M6 5l12 7-12 7Z')
}
function syncClock(){
  time.value=String(t)
  get('clock').textContent=fixed(t)+' / '+line(record.duration)
  const phase=page.phases.findLast(([at])=>at<=t)[1]
  if(phase!==previousPhase)get('phase').textContent=previousPhase=phase
}
function jump(at){
  t=Math.min(record.duration,Math.max(0,at))
  syncClock()
  stage.refresh()
}
function draw(now){
  const dt=last?Math.min(.08,(now-last)/1000):0
  last=now
  if(!document.hidden){
    if(playing){
      t+=dt*Number(speed.value)
      if(t>=record.duration&&!nav.advance())t%=record.duration
      syncClock()
    }
    stage.frame(t,dt,playing)
    if(!get('status').hidden)get('status').hidden=true
  }
  requestAnimationFrame(draw)
}
function change(){
  const value=Number(seed.value)
  if(!seed.value||!validSeed(value)){
    seed.setCustomValidity('Wpisz liczbę od 0 do 4294967295.')
    seed.reportValidity()
    return
  }
  get('factor').textContent=paired?'0,4×  /  1,6×':fixed(weight.value,1)+'×'
  compare.setAttribute('aria-pressed',String(paired))
  compare.textContent=paired?'Wróć do jednego widoku':page.compare??'Porównaj obciążenia'
  screen.classList.toggle('paired',paired)
  get('sync').hidden=get('captions').hidden=!paired
  get('marks').hidden=weight.hidden=paired
  const plan=forms[record.form].plan(value)
  const macro=closeUp(record.form,plan)
  const inspect=garden?undefined:(loads,rail)=>detailView(record,plan,loads,rail,macro)
  detailStart=stage.load(active,value,Number(weight.value),paired,macro,inspect)
  currentSeed=value
  address()
}
function applySeed(){
  change()
  pinnedSeed=currentSeed===active.id?undefined:currentSeed
}
function address(){
  history.replaceState(null,'',studyLink(active.id,currentSeed,weight.value,paired,action))
}
function playFrom(at,rate,name=''){
  action=name
  address()
  if(name.startsWith('detal-'))selectCamera('macro')
  else if(!name||get('camera').querySelector('[data-shot=macro][aria-pressed=true]'))selectCamera('film')
  resume(at,watchingDetail()?speed.value:rate)
}
function resume(at,rate){
  jump(at)
  speed.value=rate
  showRate()
  last=0
  run(true)
  if(screen.getBoundingClientRect().top<0)screen.scrollIntoView({block:'start'})
}
function selectCamera(name){
  if(name===detail.dataset.shot){
    nav.stop()
    if(!visitedDetail||watchingDetail()){
      action=page.focus?'zblizenie':'nasady'
      address()
      resume(detailStart,visitedDetail?speed.value:'.25')
    }
    visitedDetail=true
  }
  stage.view(name)
  mark(name)
}
function cues(id,items,rate){
  const row=get(id)
  row.replaceChildren()
  for(const [text,at] of items){
    const button=document.createElement('button')
    button.textContent=text
    button.title='Odtwórz od '+line(at)
    const cue=cueKey(id,text)
    button.dataset.cue=cue
    button.onclick=()=>{nav.stop();playFrom(at,rate,cue)}
    row.append(button)
  }
}
function cycle(id){
  open(id,pinnedSeed,Number(weight.value),paired?2:1,'',true)
}
function open(id,number,power=1,views=1,start='',automatic=false){
  action=''
  visitedDetail=false
  paired=views===2
  active=catalogue.find(c=>c.id===id)??catalogue.find(c=>c.id===nav.first)
  nav.select(active.id,automatic)
  record=records[active.variant]
  page=pages[record.form]
  if(!garden){
    const title=page.focus?.label??'Skrzydła'
    detail.dataset.shot=page.focus?'focus':'wings'
    get('subject').textContent=title
    detail.setAttribute('aria-label',title)
  }
  seed.setCustomValidity('')
  seed.value=String(validSeed(number)?number:active.id)
  weight.value=String(power>=.4&&power<=1.6?power:1)
  get('number').textContent='#'+active.id+' · V1'
  const frames=get('frames') as HTMLAnchorElement
  if(frames&&!garden){
    frames.href='anatomia.html#'+active.id
    frames.setAttribute('aria-label','Klatka po klatce · '+page.label)
    frames.hidden=false
  }
  const rating=get('rating') as HTMLAnchorElement
  if(rating){
    rating.href='ratings.html#fx'+active.id
    rating.setAttribute('aria-label','Oceń film · '+page.label)
  }
  for(const key of ['latin','story','mass'])get(key).textContent=page[key]
  const marks=page.marks??['Lżejszy','Według seeda','Cięższy']
  marks.forEach((v,i)=>get('marks').children[i].textContent=v)
  get('sync').textContent='Ten sam seed, czas i kamera. Porównaj ruch w obu ujęciach.'
  time.max=String(record.duration)
  cues('motions',page.motions,'1')
  cues('moments',page.moments,'.25')
  // A pinned seed can equal the next catalog ID. Only a manual choice
  // decides whether to follow the default seeds again.
  if(automatic)change()
  else applySeed()
  selectCamera('film')
  if(!automatic)speed.value=paired?'.25':'1'
  const jumpTo=[...document.querySelectorAll<HTMLElement>('[data-cue]')].find((button:HTMLElement)=>button.dataset.cue===start) as HTMLElement
  if(!garden&&(start==='nasady'||start==='zblizenie'))selectCamera(detail.dataset.shot)
  else if(jumpTo)jumpTo.click()
  else playFrom(paired&&!automatic?record.hit-.48:0,speed.value)
}
function bind(){
  get('again').onclick=get('cycle').onclick=()=>playFrom(0,'1')
  play.onclick=()=>run(!playing)
  get('back').onclick=()=>{run(false);jump(t-1/60)}
  get('next').onclick=()=>{run(false);jump(t+1/60)}
  time.oninput=()=>{run(false);jump(Number(time.value))}
  speed.onchange=()=>{showRate();run(true)}
  for(const button of shots)(button as HTMLElement).onclick=()=>selectCamera((button as HTMLElement).dataset.shot)
  get('seeds').onsubmit=e=>{e.preventDefault();applySeed()}
  seed.oninput=()=>seed.setCustomValidity('')
  get('dice').onclick=()=>{
    seed.setCustomValidity('')
    seed.value=String(crypto.getRandomValues(new Uint32Array(1))[0])
    applySeed()
  }
  get('reset').onclick=()=>{paired=false;action='';seed.value=String(active.id);seed.setCustomValidity('');weight.value='1';applySeed()}
  weight.oninput=()=>get('factor').textContent=fixed(weight.value,1)+'×'
  weight.onchange=change
  compare.onclick=()=>{
    if(!(get('seeds') as HTMLInputElement).reportValidity()||!validSeed(Number(seed.value)))return
    paired=!paired
    change()
    if(paired&&screen.getBoundingClientRect().top<0)screen.scrollIntoView({block:'start'})
  }
  full.hidden=!document.fullscreenEnabled
  full.onclick=async()=>document.fullscreenElement?document.exitFullscreen():screen.requestFullscreen()
  document.onfullscreenchange=()=>{
    full.title=document.fullscreenElement?'Zamknij pełny ekran':'Pełny ekran'
    full.setAttribute('aria-label',full.title)
  }
  document.addEventListener('visibilitychange',()=>{last=0})
  document.querySelector<HTMLElement>('.jump').onclick=e=>{e.preventDefault();get('gatunki').scrollIntoView()}
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#gatunki')return
    open(...readLink(location.hash) as Parameters<typeof open>)
  })
}
try{
  stage=study(get('canvas'),()=>mark('manual'),runtime.kinds[0])
  bind()
  nav=navigatorFor(lineup(collection,records,catalogue,pages),open,cycle)
  const plan=location.hash==='#gatunki'
  open(...readLink(location.hash) as Parameters<typeof open>)
  if(plan)get('gatunki').scrollIntoView()
  requestAnimationFrame(draw)
}catch(error){
  get('status').textContent='Nie udało się otworzyć widoku 3D. Sprawdź obsługę WebGL 2.'
  throw error
}
