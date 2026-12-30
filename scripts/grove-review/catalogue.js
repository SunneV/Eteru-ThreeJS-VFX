import {catalogTerms} from '../../src/i18n/pl/library.js'
import {prose} from '../../src/i18n/pl/descriptions.js'
import {entries} from '../../src/packs/grove/garden/list.js'
import {redraws} from '../../src/catalog/authored.js'
import {reviews,firstReviews} from './reviews.js'

const revised=new Set(redraws[0].layeredCrown)

const revision=new URL(document.currentScript?.src??location.href).search
const references=[
  ['Drzewo akwarelowe','Wysoka korona pochyla się przy podmuchu i wraca do pionu.'],
  ['Drzewo rozłożyste','Szerokie konary opadają i kolejno unoszą się po przejściu wiatru.'],
  ['Krzew akwarelowy','Fala wiatru przechodzi po liściach od jednej kępy do następnej.']
].map(([pl,opis],variant)=>({variant,pl,opis,id:4928+variant,group:'original'}))
const labels={all:'Wszystkie',revised:'Poprawione · '+revised.size,ancients:'Dęby Eteru',cliffs:'Na klifach',conifers:'Iglaste',sculpted:'Płaczące i formowane',broadleaf:'Liściaste',
  orchard:'Ogrodowe',palms:'Palmy',exotic:'Egzotyczne',shrubs:'Krzewy',flowers:'Kwitnące',original:'Wzorce'}
export const records=entries.map(e=>({...e,revised:revised.has(e.id),pl:catalogTerms['fx'+e.id+'Title'],opis:prose['fx'+e.id]})).concat(references)
const get=id=>document.getElementById(id)
const fold=s=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const decimal=n=>Number(n).toFixed(1).replace('.',',')
const element=(name,value)=>{
  const el=document.createElement(name)
  el.textContent=value
  return el
}

function describe(entry,edition){
  const first=firstReviews[entry.key]
  const review=edition===1?first:reviews[entry.key]
  const change=edition===3?decimal(first[0])+' → ':''
  get('name').textContent=entry.pl
  get('description').textContent=entry.opis
  get('group').textContent=labels[entry.group]+' · #'+entry.id
  get('rating').textContent=review?change+decimal(review[0])+' / 10':entry.variant<3?'Wzorzec':'W ocenie'
  get('goodHead').textContent=review?'Co działa':'Jak obejrzeć ruch'
  get('good').textContent=review?.[1]??'Zwolnij do ¼× i poruszaj suwakiem czasu. Podmuch zaczyna się po 1,4 sekundy.'
  get('badHead').textContent=review?'Co dopracować':'Na co zwrócić uwagę'
  get('bad').textContent=review?.[2]??(entry.variant<3
    ?'To jedna z trzech pierwotnych roślin. Zmiana wieku i śnieg są dostępne w nowych odmianach.'
    :'Obejrzyj rozwidlenia od spodu i górne piętra korony. Porównaj ugięcie gałęzi pod śniegiem.')
}

export function catalogue(choose){
  get('size').textContent=entries.length
  const search=get('search'),filters=get('filters'),cards=new Map()
  const table=get('oceny'),rows=new Map()
  let group=location.hash==='#poprawki'?'revised':'all'
  let visible=records,active,activeEdition,sort=0,marks=location.hash==='#oceny'
  function renderTable(){
    const body=table.tBodies[0]
    for(const entry of visible){
      if(!rows.has(entry)){
        const review=reviews[entry.key]
        const row=document.createElement('tr')
        const identity=element('th',''),name=element('a',entry.pl)
        identity.scope='row'
        name.href=cards.get(entry).href
        name.onclick=cards.get(entry).onclick
        identity.append(name,element('span','#'+entry.id+' · '+labels[entry.group]+(entry.revised?' · V2':'')))
        const score=element('td',review?decimal(review[0])+' / 10':entry.variant<3?'Wzorzec':'W ocenie')
        if(entry.revised){
          const compare=element('a','Porównaj z V1')
          compare.className='pairLink'
          compare.href='#'+entry.id+'/'+entry.id+'/1/0/2.4/2'
          compare.setAttribute('aria-label','Porównaj z V1 · '+entry.pl)
          compare.onclick=()=>{
            if(location.hash===compare.hash)get('viewer').scrollIntoView()
          }
          identity.append(compare)
          score.append(element('span','V1 · '+decimal(firstReviews[entry.key][0])))
        }
        row.append(identity,score,
          element('td',review?.[1]??entry.opis),element('td',review?.[2]??(entry.variant<3?'Punkt odniesienia dla nowych roślin.':'Trwa przegląd ruchu i geometrii.')))
        rows.set(entry,row)
      }
    }
    body.replaceChildren(...visible.map(entry=>rows.get(entry)))
  }
  const filter=()=>{
    const q=fold(search.value.trim())
    visible=records.filter(e=>{
      const match=(group==='all'||group===e.group||(group==='revised'&&e.revised))&&fold([e.pl,e.id,e.name,e.tags,labels[e.group]].join(' ')).includes(q)
      cards.get(e).hidden=!match
      return match
    })
    get('pictures').setAttribute('aria-pressed',String(!marks))
    get('marks').setAttribute('aria-pressed',String(marks))
    get('cards').hidden=marks
    table.hidden=!marks||!visible.length
    if(marks){
      if(sort)visible.sort((a,b)=>{
        const x=reviews[a.key]?.[0],y=reviews[b.key]?.[0]
        if(x==null||y==null)return Number(x==null)-Number(y==null)
        return (x-y)*sort
      })
      renderTable()
    }
    for(const f of filters.children)f.setAttribute('aria-pressed',String(f.dataset.key===group))
    get('empty').hidden=visible.length!==0
    get('count').textContent=visible.length===records.length?`${entries.length} + ${references.length} wzorce`:String(visible.length)
  }
  for(const entry of records){
    const card=element('a','')
    card.className='card'
    card.href='#'+entry.id
    card.dataset.id=entry.id
    if(entry.revised)card.dataset.revised='2'
    const picture=new Image()
    picture.alt=''
    picture.loading='lazy'
    picture.src='grove/portraits/'+entry.id+'.png'+revision
    card.append(picture,element('b',entry.pl),element('span','#'+entry.id+' · '+labels[entry.group]+(entry.revised?' · V2':'')))
    if(reviews[entry.key])card.append(element('em',decimal(reviews[entry.key][0])+' / 10'))
    card.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey)return
      e.preventDefault()
      choose(entry)
      get('viewer').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
    get('cards').append(card)
    cards.set(entry,card)
  }
  for(const [key,name] of Object.entries(labels)){
    if(key!=='all'&&key!=='revised'&&!records.some(e=>e.group===key))continue
    const button=element('button',name)
    button.dataset.key=key
    button.onclick=()=>{group=key;filter()}
    filters.append(button)
  }
  get('clear').onclick=()=>{search.value='';group='all';filter()}
  get('marks').onclick=()=>{marks=true;filter()}
  get('pictures').onclick=()=>{marks=false;filter()}
  get('sort').onclick=e=>{
    sort=sort===1?-1:1
    e.currentTarget.textContent=sort===1?'Ocena ↑':'Ocena ↓'
    e.currentTarget.parentElement.setAttribute('aria-sort',sort===1?'ascending':'descending')
    filter()
  }
  search.oninput=filter
  filter()
  function move(delta){
    const items=visible.length?visible:records
    const i=items.indexOf(active)
    choose(items[i<0?0:(i+delta+items.length)%items.length])
  }
  get('prev').onclick=()=>move(-1)
  get('next').onclick=()=>move(1)
  return (entry,edition)=>{
    if(active===entry&&activeEdition===edition)return
    if(active)cards.get(active).setAttribute('aria-current','false')
    cards.get(entry).setAttribute('aria-current','true')
    active=entry
    activeEdition=edition
    describe(entry,edition)
  }
}
