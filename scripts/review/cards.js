const icons={
  yes:'M4 13l5 5L20 6',
  no:'M6 6l12 12M18 6 6 18',
  copy:'M9 8h11v13H9zM5 16H3V3h11v2',
  shuffle:'M3 5h3c6 0 6 14 12 14h3m-3-3 3 3-3 3M3 19h3c2 0 3-2 4-4M14 9c1-2 2-4 4-4h3m-3-3 3 3-3 3',
  bubble:'M5 4h14q2 0 2 2v10q0 2-2 2h-8l-6 4v-4q-2 0-2-2V6q0-2 2-2Z M7 9h10M7 13h7',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12Z M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12'
}
export function icon(name){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>'
}

export function card(row,view){
  const {active,media,visits,review,feedback,select,comment,rate}=view
  const {id,name}=row
  const selected=id===active,ready=!!media[id+'-default']
  const item=document.createElement('div')
  item.className='card'+(selected?' chosen':'')
  const title=document.createElement('button')
  title.className='title'
  title.title=name+' #'+id
  title.onclick=()=>select(id)
  const clip=id+(ready?'-default':'-before')
  if(media[clip]){
    const img=document.createElement('img')
    img.loading='lazy'
    img.alt=''
    img.src='/media/'+clip+'.jpg?v='+media[clip]
    title.append(img)
  }
  const text=document.createElement('div')
  text.textContent=name
  const line=document.createElement('small')
  line.textContent='#'+id
  const rating=review.rating(id)
  if(!rating){
    const status=document.createElement('span')
    status.className='status'
    status.textContent=review.cut(id)&&visits[id]?'· ponownie':'· bez oceny'
    line.append(status)
  }
  const badge=document.createElement('i')
  badge.className=ready?'finished':'waiting'
  badge.title=ready?'Gotowe':'W przygotowaniu'
  badge.setAttribute('aria-label',badge.title)
  badge.textContent=ready?'◆':'○'
  line.prepend(badge)
  if(visits[id]){
    const eye=document.createElement('span')
    eye.className='visits'
    eye.title='Liczba otwarć w tej przeglądarce'
    eye.innerHTML=icon('eye')
    eye.append(String(visits[id]))
    line.append(eye)
  }
  text.append(line)
  title.append(text)
  const actions=document.createElement('div')
  actions.className='actions'
  function action(label,kind,on,doIt){
    const btn=document.createElement('button')
    btn.innerHTML=icon(kind)
    btn.title=label
    btn.className=kind
    btn.setAttribute('aria-pressed',String(on))
    btn.setAttribute('aria-label',label+' · '+name)
    btn.onclick=doIt
    actions.append(btn)
    return btn
  }
  action('OK','yes',rating==='👍',()=>rate(id,'👍'))
  action('Nie OK','no',rating==='👎',()=>rate(id,'👎'))
  const note=action('Komentarz','bubble',feedback&&selected,()=>comment(id))
  if(review.comments.has(id))note.classList.add('noted')
  item.append(title,actions)
  return item
}

export function agentCards(dest,state,select){
  const samples={lead:'199-cleave',space:'5039-default',combat:'90009-default',brand:'4507-default'}
  dest.replaceChildren()
  for(const a of state.agents){
    const cell=document.createElement('section')
    cell.innerHTML='<img alt=""><div><h2></h2><b></b><p></p><progress></progress><small></small></div>'
    const src=a.sample||state.samples?.[a.key]||samples[a.key]
    const thumb=cell.querySelector('img')
    if(state.media[src]){
      thumb.src='/media/'+src+'.jpg?v='+state.media[src]
      thumb.title='Otwórz podgląd #'+src.split('-')[0]
      thumb.alt=thumb.title
      thumb.setAttribute('role','button')
      thumb.tabIndex=0
      thumb.onclick=()=>select(src.replace('-default',''))
      thumb.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')thumb.click()}
    }
    cell.querySelector('h2').textContent=a.title
    cell.querySelector('b').textContent=a.stage
    cell.querySelector('p').textContent=a.detail
    const meter=cell.querySelector('progress')
    meter.max=a.total
    meter.value=a.done
    const when=a.at?' · Raport '+new Date(a.at).toLocaleTimeString('pl-PL'):''
    cell.querySelector('small').textContent=a.done+' / '+a.total+' etapów'+when
    dest.append(cell)
  }
}
