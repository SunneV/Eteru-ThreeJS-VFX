import {study} from './stage.js'
import {catalogue,records} from './catalogue.js'

const get=id=>document.getElementById(id)
const press=(el,on)=>el.setAttribute('aria-pressed',String(on))
const seed=get('seed'),snow=get('snow'),wind=get('wind'),scrub=get('time')
const stage=get('landscape'),viewer=get('viewer'),detail=get('focus'),light=get('sun')
const fixed=n=>Number(n).toFixed(1).replace('.',',')
const stamp=t=>t<1.4?'Spokój':t<4.1?'Podmuch':t<5.1?'Odciążenie':t<8.5?'Powrót':'Wyciszenie'
const settings={front:[0,.11],side:[Math.PI/2,.12],top:[0,1.52],under:[.28,-.89]}
let tree,twin,show,current,paired=false,age=1,now=.68,previous=0,playing=true,active=true
let refresh=true,edition=2
const beforeAfter=()=>edition===3

function resize(){
  const view=get('tree').parentElement
  const w=view.clientWidth,h=view.clientHeight,dpr=Math.min(devicePixelRatio,1.7)
  tree.resize(w,h,dpr)
  if(paired)twin.resize(w,h,dpr)
  refresh=true
}
function readSeed(){return Number(seed.value)>>>0}
function writeLink(){
  const data=[current.id,readSeed(),age,Number(snow.value),Number(wind.value),beforeAfter()?2:Number(paired)]
  if(detail.value!=='0'||light.value!=='45'||edition===1)data.push(Number(detail.value),Number(light.value))
  if(edition===1)data.push(1)
  const code=data.join('/')
  if(location.hash!=='#'+code)history.replaceState(null,'','#'+code)
}
function describe(){
  const shrub=['shrubs','flowers'].includes(current.group)||current.variant===2
  detail.options[4].hidden=current.variant<3
  detail.options[2].textContent=shrub?'Pędy':'Pień'
  detail.options[1].textContent=current.group==='ancients'?'Korzenie':current.group==='cliffs'?'Skała':'Nasada'
  get('cover').textContent=snow.value+'%'
  const before=beforeAfter()
  get('labelA').textContent=before?'Przed':'Bez śniegu'
  get('labelB').textContent=before?'Po korekcie':'Śnieg '+snow.value+'%'
  get('winter').setAttribute('aria-label',before?'Model po korekcie':'Ten sam model pod śniegiem')
  get('editions').hidden=!current.revised
  for(const key of get('editions').children)press(key,edition===Number(key.dataset.version))
  get('force').textContent=Number(wind.value)===0?'Cisza':fixed(Number(wind.value)/2.4)+'×'
  for(const key of get('ages').children)press(key,age===Number(key.dataset.age))
  get('ages').hidden=get('weather').hidden=current.variant<3
  press(get('compare'),paired&&!before)
  get('compare').textContent=paired&&!before?'Wróć do jednego widoku':'Porównaj ruch bez śniegu i pod śniegiem'
}
let cream=false,bonePaper=true
function paper(){
  const wood=detail.value==='4'
  get('tip').textContent=wood?'Przeciągnij, by obrócić · kółko myszy przybliża konary':
    'Przeciągnij, by obrócić · Shift + ruch myszy porusza liście'
  const pale=wood?bonePaper:cream
  stage.classList.toggle('cream',pale)
  press(get('paper'),pale)
}
function open(home=false,keepSection=false){
  const original=current.variant<3
  if(!current.revised){
    if(beforeAfter())paired=false
    edition=2
  }
  if(original)paired=false
  if(original&&detail.value==='4')detail.value=0
  if(paired&&!twin){
    twin=study(get('winter'))
    twin.controls.disconnect()
  }
  const pair=get('pair')
  const change=paired===pair.hidden
  pair.hidden=!paired
  stage.classList.toggle('paired',paired)
  paper()
  const macro=detail.value!=='0'&&detail.value!=='4'
  const reframe=macro!==stage.classList.contains('macro')
  stage.classList.toggle('macro',macro)
  if(change||reframe)resize()
  const key=readSeed()
  seed.value=key
  const cover=original?0:Number(snow.value)/100
  const settings={variant:current.variant,seed:key,stage:age,natural:Number(light.value)/100,ribbons:.51,detail:Number(detail.value)}
  const both=beforeAfter()
  const main={...settings,compare:both,refined:edition===2}
  tree.open({...main,snow:paired&&!both?0:cover},home)
  if(paired)twin.open({...main,refined:edition!==1,snow:cover},home)
  show(current,edition)
  describe()
  if(!keepSection)writeLink()
  refresh=true
  previous=0
}
function choose(record){
  current=record
  detail.value=0
  seed.value=current.id
  open(true)
}
function loadLink(keepSection=false){
  const [id,key,growth,amount,force,compare,view,sun,version]=location.hash.slice(1).split('/').map(Number)
  current=records.find(r=>r.id===id)??records.find(r=>r.key==='heartOak')
  age=[0,1,2].includes(growth)?growth:1
  seed.value=Number.isFinite(key)?key>>>0:current.id
  snow.value=Number.isFinite(amount)?amount:0
  wind.value=Number.isFinite(force)?force:2.4
  detail.value=[1,2,3,4].includes(view)?view:0
  light.value=[0,100].includes(sun)?sun:45
  edition=compare===2?3:version===1?1:2
  paired=compare===1||beforeAfter()
  open(true,keepSection)
}

function pause(on){
  playing=!on
  get('play').textContent=playing?'Ⅱ':'▶'
  get('play').setAttribute('aria-label',playing?'Pauza':'Odtwórz')
}
function camera(){
  const rotate=get('rotate')
  function spin(on){press(rotate,tree.controls.autoRotate=on)}
  detail.onchange=()=>{
    paper()
    stage.classList.toggle('macro',detail.value!=='0'&&detail.value!=='4')
    resize()
    tree.focus(Number(detail.value))
    if(paired)twin.focus(Number(detail.value))
    writeLink()
    refresh=true
  }
  light.onchange=()=>open()
  rotate.onclick=()=>spin(!tree.controls.autoRotate)
  for(const button of document.querySelectorAll('[data-shot]')){
    button.onclick=()=>{
      spin(false)
      tree.turn(...settings[button.dataset.shot])
      refresh=true
    }
  }
  get('paper').onclick=()=>{
    if(detail.value==='4')bonePaper=!bonePaper
    else cream=!cream
    paper()
  }
  function expand(on){
    viewer.classList.toggle('expanded',on)
    get('full').setAttribute('aria-label',on?'Zmniejsz widok':'Powiększ widok')
    resize()
  }
  get('full').onclick=()=>expand(!viewer.classList.contains('expanded'))
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')expand(false)
    if(e.target.matches('input,button,select,a'))return
    if(e.key===' '){e.preventDefault();pause(playing)}
    if(e.key==='ArrowRight')get('next').click()
    if(e.key==='ArrowLeft')get('prev').click()
  })
}

function bind(){
  camera()
  get('play').onclick=()=>pause(playing)
  scrub.oninput=()=>{pause(true);now=Number(scrub.value);refresh=true}
  wind.oninput=()=>{describe();writeLink();refresh=true}
  snow.oninput=()=>{
    describe()
    const cover=Number(snow.value)/100
    if(!paired||beforeAfter())tree.snow(cover)
    if(paired)twin.snow(cover)
    writeLink()
    refresh=true
  }
  for(const button of get('editions').children){
    button.onclick=()=>{
      const next=Number(button.dataset.version)
      if(next===edition)return
      paired=next===3||(paired&&!beforeAfter())
      edition=next
      open()
    }
  }
  get('compare').onclick=()=>{
    paired=beforeAfter()||!paired
    if(beforeAfter())edition=2
    if(paired&&Number(snow.value)===0)snow.value=100
    open()
  }
  for(const button of get('ages').children){
    button.onclick=()=>{age=Number(button.dataset.age);open()}
  }
  get('shuffle').onclick=()=>{
    seed.value=crypto.getRandomValues(new Uint32Array(1))[0]
    open()
  }
  get('restore').onclick=()=>{
    age=1
    detail.value=0
    light.value=45
    seed.value=current.id
    snow.value=0
    wind.value=2.4
    paired=false
    edition=2
    open(true)
  }
  seed.onchange=()=>open()
  seed.onkeydown=e=>{if(e.key==='Enter')seed.blur()}
  window.addEventListener('hashchange',()=>{
    if(/^#\d+/.test(location.hash)){
      loadLink()
      get('viewer').scrollIntoView()
    }else if(['#oceny','#katalog','#poprawki'].includes(location.hash)){
      get(location.hash==='#oceny'?'marks':'pictures').click()
      if(location.hash==='#poprawki')get('filters').querySelector('[data-key=revised]').click()
      get('katalog').scrollIntoView()
    }
  })
  new ResizeObserver(resize).observe(stage)
  new IntersectionObserver(items=>{active=items[0].isIntersecting;previous=0}).observe(viewer)
}

function advance(ms){
  if(active){
    const dt=previous?Math.min(.11,(ms-previous)*.001):0
    previous=ms
    if(playing)now=(now+dt*Number(get('speed').value))%10
    const rendered=tree.draw(now,Number(wind.value),playing||refresh)
    if(paired&&rendered){
      twin.turn(...tree.pose())
      twin.draw(now,Number(wind.value))
    }
    if(rendered){
      const seconds=fixed(now)+' s',phase=Number(wind.value)?stamp(now):'Bez wiatru'
      if(get('clock').textContent!==seconds)get('clock').textContent=seconds
      if(get('motion').textContent!==phase)get('motion').textContent=phase
    }
    if(playing)scrub.value=now
    refresh=false
  }
  requestAnimationFrame(advance)
}

try{
  show=catalogue(choose)
  tree=study(get('tree'),get('orbit'))
  resize()
  const catalogueLink=['#katalog','#oceny','#poprawki'].includes(location.hash)
  loadLink(catalogueLink)
  bind()
  if(catalogueLink)requestAnimationFrame(()=>get('katalog').scrollIntoView())
  get('status').hidden=true
  requestAnimationFrame(advance)
}catch(error){
  console.error(error)
  get('status').textContent='Nie można uruchomić sceny 3D. Sprawdź obsługę WebGL 2 w przeglądarce.'
}
