import pack from '../../src/packs/insects/pack.js'
import {records} from '../../src/packs/insects/list.js'
import {collection,pages} from './catalogue.js'
import {study} from './stage.js'

const get=id=>document.getElementById(id)
const seed=get('seed'),time=get('time'),speed=get('speed'),weight=get('weight')
const play=get('play'),full=get('full'),screen=get('screen')
const compare=get('compare')
const shots=document.querySelectorAll('[data-shot]')
const catalogue=pack.catalog()
const fixed=(n,d=2)=>Number(n).toFixed(d).replace('.',',')
const decimal=value=>Number.isInteger(value)&&value>=0&&value<=4294967295
const line=time=>fixed(time)+' s'
let last=0,paired=false,playing=true,t=0,page,record,active,stage,previousPhase
function mark(name){
  for(const button of shots)button.setAttribute('aria-pressed',String(button.dataset.shot===name))
}
function run(on){
  playing=on
  play.setAttribute('aria-label',on?'Pauza':'Odtwórz')
  get('icon').setAttribute('d',on?'M8 5v14m8-14v14':'M6 5l12 7-12 7Z')
}
function jump(at){
  t=Math.min(record.duration,Math.max(0,at))
  stage.refresh()
}
function draw(now){
  const dt=last?Math.min(.08,(now-last)/1000):0
  last=now
  if(!document.hidden){
    if(playing)t=(t+dt*Number(speed.value))%record.duration
    stage.frame(t,dt,playing)
    time.value=String(t)
    get('clock').textContent=fixed(t)+' / '+line(record.duration)
    const phase=page.phases.findLast(([at])=>at<=t)[1]
    if(phase!==previousPhase)get('phase').textContent=previousPhase=phase
    get('status').hidden=true
  }
  requestAnimationFrame(draw)
}
function change(){
  const value=Number(seed.value)
  if(!seed.value||!decimal(value)){
    seed.setCustomValidity('Wpisz liczbę od 0 do 4294967295.')
    seed.reportValidity()
    return
  }
  get('factor').textContent=paired?'0,4×  /  1,6×':fixed(weight.value,1)+'×'
  compare.setAttribute('aria-pressed',String(paired))
  compare.textContent=paired?'Wróć do jednego widoku':'Porównaj obciążenia'
  screen.classList.toggle('paired',paired)
  get('sync').hidden=get('captions').hidden=!paired
  get('marks').hidden=weight.hidden=paired
  stage.load(active,value,Number(weight.value),paired)
  const link=[active.id,value,weight.value]
  if(paired)link.push(2)
  history.replaceState(null,'','#'+link.join('/'))
}
function open(id,number,power=1,views=1){
  paired=views===2
  active=catalogue.find(c=>c.id===id)??catalogue[0]
  record=records[active.variant]
  page=pages[record.form]
  seed.setCustomValidity('')
  seed.value=String(decimal(number)?number:active.id)
  weight.value=String(power>=.4&&power<=1.6?power:1)
  get('number').textContent='#'+active.id+' · V1'
  get('name').textContent=collection.flatMap(row=>row.slice(1)).find(([,key])=>key===record.form)[0]
  for(const key of ['latin','story','mass'])get(key).textContent=page[key]
  time.max=String(record.duration)
  get('moments').replaceChildren()
  for(const [text,at] of page.moments){
    const button=document.createElement('button')
    button.textContent=text
    button.title='Pokaż od '+line(at)+' w zwolnionym tempie'
    button.onclick=()=>{
      jump(at)
      speed.value='.25'
      run(true)
      if(screen.getBoundingClientRect().top<0)screen.scrollIntoView({block:'start'})
    }
    get('moments').append(button)
  }
  change()
  stage.view('film')
  mark('film')
  speed.value=paired?'.25':'1'
  jump(paired?record.hit-.48:record.previewAt)
  run(!matchMedia('(prefers-reduced-motion: reduce)').matches)
}
function list(){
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
  play.onclick=()=>run(!playing)
  get('back').onclick=()=>{run(false);jump(t-1/60)}
  get('next').onclick=()=>{run(false);jump(t+1/60)}
  time.oninput=()=>{run(false);jump(Number(time.value))}
  speed.onchange=()=>run(true)
  for(const button of shots)button.onclick=()=>{stage.view(button.dataset.shot);mark(button.dataset.shot)}
  get('seeds').onsubmit=e=>{e.preventDefault();change()}
  seed.oninput=()=>seed.setCustomValidity('')
  get('dice').onclick=()=>{
    seed.setCustomValidity('')
    seed.value=String(crypto.getRandomValues(new Uint32Array(1))[0])
    change()
  }
  get('reset').onclick=()=>{paired=false;seed.value=String(active.id);seed.setCustomValidity('');weight.value='1';change()}
  weight.oninput=()=>get('factor').textContent=fixed(weight.value,1)+'×'
  weight.onchange=change
  compare.onclick=()=>{
    if(!get('seeds').reportValidity()||!decimal(Number(seed.value)))return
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
    open(...location.hash.slice(1).split('/').map(Number))
  })
}
try{
  stage=study(get('canvas'),()=>mark('manual'))
  bind()
  list()
  const plan=location.hash==='#gatunki'
  open(...location.hash.slice(1).split('/').map(Number))
  if(plan)get('gatunki').scrollIntoView()
  requestAnimationFrame(draw)
}catch(error){
  get('status').textContent='Nie udało się otworzyć widoku 3D. Sprawdź obsługę WebGL 2.'
  throw error
}
