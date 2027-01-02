import {shipByKey,ships} from './roster.js'
import {limit,restore,snapshot,report,results,verdicts,nextOpen} from './state.js'
import {progress} from './progress.js'
import {viewer} from './viewer.js'

function tile(row,image){
  const button=document.createElement('button'),thumb=new Image()
  const check=document.createElement('i'),comment=document.createElement('b')
  const seen=document.createElement('small')
  seen.setAttribute('aria-hidden','true')
  button.type='button'
  button.dataset.ship=row.key
  thumb.src=image
  thumb.alt=''
  check.setAttribute('aria-hidden','true')
  comment.setAttribute('aria-hidden','true')
  button.append(thumb,row.name,check,comment,seen)
  return {button,check,comment,seen}
}

export function dashboard(host){
  const root=document.getElementById('eteru-fleet-review')
  const ui=Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-ui]')].map((el:HTMLElement)=>[el.dataset.ui,el])) as
    Record<string,HTMLElement> & {
      note:HTMLTextAreaElement, plain:HTMLTextAreaElement,
      share:HTMLButtonElement, export:HTMLButtonElement
    }
  const images=JSON.parse(root.querySelector('[data-images]').textContent)
  const buttons=[...root.querySelectorAll('[data-vote]')]
  const tiles=new Map()
  let state=restore(host.initial),busy=false,summary=false
  const save=()=>host.save(snapshot(state))
  const preview=viewer(ui,images,change=>{Object.assign(state,change);save()})
  progress(root,ui,host)
  const message=text=>{ui.message.textContent=text}
  for(const row of ships){
    const entry=tile(row,images[row.key][0])
    tiles.set(row.key,entry)
    entry.button.onclick=()=>select(row.key)
    ui.hangar.insertBefore(entry.button,ui.report)
  }
  function mark({key,name,role}){
    const {button,check,comment,seen}=tiles.get(key)
    const vote=state.reviews[key]?.vote,visits=state.visits[key]??0
    const hasNote=!!(state.drafts[key]??state.reviews[key]?.note)?.trim()
    const label=[name,role,verdicts[vote]??'Do oceny','Odwiedziny '+visits]
    if(hasNote)label.push('Uwagi')
    seen.hidden=!visits
    seen.textContent=visits>999?'999+':String(visits)
    check.dataset.mark=vote??''
    check.hidden=!vote
    check.textContent=vote==='ok'?'✓':vote?'×':''
    comment.hidden=!hasNote
    button.setAttribute('aria-label',label.join(', '))
    button.dataset.tooltip=label.join(' · ')
    button.setAttribute('aria-pressed',String(key===state.key&&!summary))
  }
  function render(){
    const row=shipByKey.get(state.key),review=state.reviews[state.key]
    const count=Object.keys(state.reviews).length
    ui.count.textContent=count+' z '+ships.length+' ocenionych'
    ui.bar.style.width=(100*count/ships.length)+'%'
    ui.share.disabled=ui.export.disabled=count===0
    ui.ident.hidden=ui.review.hidden=summary
    ui.summary.hidden=!summary
    ui.report.setAttribute('aria-expanded',String(summary))
    ui.plain.hidden=true
    for(const ship of ships)mark(ship)
    if(summary)return renderResults()
    ui.number.textContent='#'+row.number
    ui.name.textContent=row.name
    ui.type.textContent=row.role+' · '+row.yard
    ui.status.textContent=verdicts[review?.vote]??'Do oceny'
    ui.status.dataset.mark=review?.vote??''
    ui.focus.textContent=row.focus
    const text=state.drafts[row.key]??review?.note??''
    if(ui.note.value!==text)ui.note.value=text
    ui.undo.hidden=!review
    for(const button of buttons)button.setAttribute('aria-pressed',String((button as HTMLElement).dataset.vote===review?.vote))
    const pin=state.pin?'Odepnij rzut':'Przypnij rzut do porównania'
    ui.pin.setAttribute('aria-pressed',String(!!state.pin))
    ui.pin.setAttribute('aria-label',pin)
    ui.pin.dataset.tooltip=pin
    preview.load(row,shipByKey.get(state.pin)??row,state)
  }
  function renderResults(){
    const entries=results(state.reviews)
    ui.results.replaceChildren()
    if(!entries.length)ui.results.textContent='Jeszcze nie oceniono żadnego statku.'
    for(const row of entries){
      const button=document.createElement('button'),name=document.createElement('span')
      const mark=document.createElement('span'),note=document.createElement('span')
      button.type='button'
      button.className='result'
      name.textContent=row.name
      mark.textContent=verdicts[row.vote]
      mark.dataset.mark=row.vote
      note.textContent=row.note||'—'
      button.append(name,mark,note)
      button.onclick=()=>select(row.key)
      ui.results.append(button)
    }
  }
  function select(key){
    if(busy||!shipByKey.has(key))return
    if(state.key!==key||summary)state.visits[key]=(state.visits[key]||0)+1
    state.key=key
    summary=false
    message('')
    render()
    save()
  }
  function step(delta){
    const index=ships.findIndex(row=>row.key===state.key)
    select(ships[(index+delta+ships.length)%ships.length].key)
  }
  async function decide(vote){
    if(busy||summary)return
    const {key}=state,ship=shipByKey.get(key),note=ui.note.value.trim()
    busy=ui.note.readOnly=true
    try{
      await host.record({key,vote,note})
      if(vote){
        state.reviews[key]={vote,note}
        delete state.drafts[key]
        const next=nextOpen(key,state.reviews)
        if(next){
          state.key=next
          state.visits[next]=(state.visits[next]||0)+1
        }
        message(ship.name+' · '+verdicts[vote]+(next?'':' · Oceniono całą flotę'))
      }else{
        delete state.reviews[key]
        if(note)state.drafts[key]=note
        message('Cofnięto ocenę · '+ship.name)
      }
      render()
      save()
    }catch(error){
      message(error?.stale?'Model się zmienił. Odśwież widok przed oceną.':'Nie zapisano oceny. Spróbuj ponownie.')
    }finally{
      busy=ui.note.readOnly=false
    }
  }
  async function copy(text){
    try{
      await navigator.clipboard.writeText(text)
      message('Skopiowano')
    }catch{
      ui.plain.value=text
      ui.plain.hidden=false
      ui.plain.select()
      message('Zaznaczony tekst możesz skopiować.')
    }
  }
  ui.note.maxLength=limit
  ui.note.oninput=()=>{
    if(ui.note.value===(state.reviews[state.key]?.note??''))delete state.drafts[state.key]
    else state.drafts[state.key]=ui.note.value
    mark(shipByKey.get(state.key))
    message(ui.note.value.length>=limit-20?(limit-ui.note.value.length)+' znaków do limitu':
      'Wybierz ocenę, żeby zatwierdzić uwagę.')
    save()
  }
  ui.pin.onclick=()=>{
    state.pin=state.pin?null:state.key
    render()
    save()
  }
  ui.copy.onclick=()=>copy(ui.number.textContent+' '+ui.name.textContent)
  ui.previous.onclick=()=>step(-1)
  ui.next.onclick=()=>step(1)
  ui.undo.onclick=()=>decide(null)
  for(const button of buttons)(button as HTMLElement).onclick=()=>decide((button as HTMLElement).dataset.vote)
  ui.report.onclick=ui.close.onclick=()=>{
    if(!busy){summary=!summary;message('');render()}
  }
  ui.export.onclick=()=>copy(report(state.reviews))
  ui.share.textContent=host.shareLabel
  ui.share.onclick=async()=>{
    const text=report(state.reviews)
    if(!text)return
    if(!host.share)return copy(text)
    ui.share.disabled=true
    try{await host.share(text)}
    catch{message('Przekazanie przerwane. Oceny są dostępne w zestawieniu.')}
    finally{ui.share.disabled=false}
  }
  root.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||(e.target as Element).matches('input,textarea,select')||summary||ui.deck.hidden)return
    if(e.key==='ArrowRight')step(1)
    else if(e.key==='ArrowLeft')step(-1)
    else if(e.key==='ArrowUp')decide('ok')
    else if(e.key==='ArrowDown')decide('revise')
    else return
    e.preventDefault()
  })
  host.listen(saved=>{
    if(busy)return
    state=restore(saved)
    render()
  },select)
  render()
}
