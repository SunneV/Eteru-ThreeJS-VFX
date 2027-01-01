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
import {validSeed,cueKey,studyLink,readLink} from './links.js'

const garden=document.documentElement.dataset.book==='meadow'
const [pack,records,runtime,{pages,collection}]=garden?[meadow,plants,flora,leaves]:[insects,animals,flight,bugs]

const forms=garden?plantsByForm:insectsByForm
const get=id=>document.getElementById(id)
const seed=get('seed'),time=get('time'),speed=get('speed'),weight=get('weight')
const play=get('play'),full=get('full'),screen=get('screen')
const compare=get('compare')
const shots=document.querySelectorAll('[data-shot]')
const catalogue=pack.catalog()
const fixed=(n,d=2)=>Number(n).toFixed(d).replace('.',',')
const line=time=>fixed(time)+' s'
let last=0,paired=false,playing=true,t=0,page,record,active,stage,previousPhase
let currentSeed,action=''
function mark(name){
  for(const button of shots)button.setAttribute('aria-pressed',String(button.dataset.shot===name))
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
      t=(t+dt*Number(speed.value))%record.duration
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
  const focus=closeUp(record.form,forms[record.form].plan(value))
  stage.load(active,value,Number(weight.value),paired,focus)
  currentSeed=value
  address()
}
function address(){
  history.replaceState(null,'',studyLink(active.id,currentSeed,weight.value,paired,action))
}
function playFrom(at,rate,name=''){
  action=name
  address()
  if(name.startsWith('detal-'))selectCamera('macro')
  else if(!name||get('camera').querySelector('[data-shot=macro][aria-pressed=true]'))selectCamera('film')
  jump(at)
  speed.value=rate
  last=0
  run(true)
  if(screen.getBoundingClientRect().top<0)screen.scrollIntoView({block:'start'})
}
function selectCamera(name){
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
    button.onclick=()=>playFrom(at,rate,cue)
    row.append(button)
  }
}
function open(id,number,power=1,views=1,start=''){
  action=''
  paired=views===2
  active=catalogue.find(c=>c.id===id)??catalogue[0]
  for(const a of get('choices').children)a.setAttribute('aria-current',a.dataset.id===String(active.id)?'true':'false')
  record=records[active.variant]
  page=pages[record.form]
  seed.setCustomValidity('')
  seed.value=String(validSeed(number)?number:active.id)
  weight.value=String(power>=.4&&power<=1.6?power:1)
  get('number').textContent='#'+active.id+' · V1'
  get('name').textContent=collection.flatMap(row=>row.slice(1)).find(([,key])=>key===record.form)[0]
  for(const key of ['latin','story','mass'])get(key).textContent=page[key]
  const marks=page.marks??['Lżejszy','Według seeda','Cięższy']
  marks.forEach((v,i)=>get('marks').children[i].textContent=v)
  get('sync').textContent='Ten sam seed, czas i kamera. Porównaj ruch w obu ujęciach.'
  time.max=String(record.duration)
  cues('motions',page.motions,'1')
  cues('moments',page.moments,'.25')
  change()
  selectCamera('film')
  speed.value=paired?'.25':'1'
  const jumpTo=[...document.querySelectorAll('[data-cue]')].find(button=>button.dataset.cue===start)
  if(jumpTo)jumpTo.click()
  else playFrom(paired?record.hit-.48:0,speed.value)
}
function list(){
  for(const preset of catalogue){
    const a=document.createElement('a')
    a.textContent=pages[records[preset.variant].form].label
    a.href='#'+preset.id+'/'+preset.id+'/1'
    a.dataset.id=String(preset.id)
    get('choices').append(a)
  }
  let n=0
  for(const [title,...species] of collection){
    const article=document.createElement('article'),head=document.createElement('h3'),rows=document.createElement('ol')
    head.textContent=title
    article.append(head,rows)
    get('lineup').append(article)
    for(const [common,key] of species){
      const i=records.findIndex(r=>r.form===key)
      const li=document.createElement('li'),index=document.createElement('b')
      index.textContent=String(++n).padStart(2,'0')
      li.append(index)
      if(i<0)li.append(common)
      else{
        const a=document.createElement('a'),id=catalogue[i].id
        a.textContent=common
        a.href='#'+id+'/'+id+'/1'
        a.onclick=e=>{
          e.preventDefault()
          open(id)
          screen.scrollIntoView({block:'center'})
        }
        li.append(a)
      }
      rows.append(li)
    }
  }
  get('total').textContent=records.length+' z '+n+' w 3D'
}
function bind(){
  get('again').onclick=get('cycle').onclick=()=>playFrom(0,'1')
  play.onclick=()=>run(!playing)
  get('back').onclick=()=>{run(false);jump(t-1/60)}
  get('next').onclick=()=>{run(false);jump(t+1/60)}
  time.oninput=()=>{run(false);jump(Number(time.value))}
  speed.onchange=()=>run(true)
  for(const button of shots)button.onclick=()=>selectCamera(button.dataset.shot)
  get('seeds').onsubmit=e=>{e.preventDefault();change()}
  seed.oninput=()=>seed.setCustomValidity('')
  get('dice').onclick=()=>{
    seed.setCustomValidity('')
    seed.value=String(crypto.getRandomValues(new Uint32Array(1))[0])
    change()
  }
  get('reset').onclick=()=>{paired=false;action='';seed.value=String(active.id);seed.setCustomValidity('');weight.value='1';change()}
  weight.oninput=()=>get('factor').textContent=fixed(weight.value,1)+'×'
  weight.onchange=change
  compare.onclick=()=>{
    if(!get('seeds').reportValidity()||!validSeed(Number(seed.value)))return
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
  document.querySelector('.jump').onclick=e=>{e.preventDefault();get('gatunki').scrollIntoView()}
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#gatunki')return
    open(...readLink(location.hash))
  })
}
try{
  stage=study(get('canvas'),()=>mark('manual'),runtime.kinds[0])
  bind()
  list()
  const plan=location.hash==='#gatunki'
  open(...readLink(location.hash))
  if(plan)get('gatunki').scrollIntoView()
  requestAnimationFrame(draw)
}catch(error){
  get('status').textContent='Nie udało się otworzyć widoku 3D. Sprawdź obsługę WebGL 2.'
  throw error
}
