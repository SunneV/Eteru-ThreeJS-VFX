const states={done:'Gotowe',active:'W toku',verify:'Weryfikacja',next:'W kolejce'}
function line(tag,text){
  const element=document.createElement(tag)
  element.textContent=text
  return element
}

export function progress(root,ui,host){
  let page='ships',timer,missing=false
  let info=JSON.parse(root.querySelector('[data-progress]').textContent)
  const tabs=ui.tabs.querySelectorAll('button')
  if(!host.progress&&!info.at)ui.tabs.hidden=true
  function render(){
    if(page==='ships')return
    const entries=info[page]??[]
    const agents=page==='agents'
    const completed=entries.filter(row=>row[1]==='done').length
    ui.heading.textContent=agents?'Zespół Eteru VFX':'Etapy pracy · '+completed+' z '+entries.length
    const stamp=info.at?new Date(info.at).toLocaleString('pl-PL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''
    ui.updated.textContent=(missing?'Brak połączenia · ':host.progress?'Aktualizacja · ':'Stan na ')+stamp
    ui.entries.replaceChildren()
    if(!entries.length)ui.entries.append(line('p','Czekam na raport.'))
    entries.forEach(([title,status,task,detail],i)=>{
      const row=document.createElement('article')
      row.dataset.state=status
      const mark=line('b',status==='done'?'✓':agents?title.slice(0,1):String(i+1).padStart(2,'0'))
      const body=document.createElement('div')
      body.append(line('h3',title),line('p',task))
      if(detail)body.append(line('small',detail))
      row.append(mark,body,line('strong',states[status]??status))
      ui.entries.append(row)
    })
  }
  // Both tabs read the same snapshot. A tab switch can reuse the request
  // in progress, and only its owner schedules the next refresh.
  let polling=false
  async function poll(){
    clearTimeout(timer)
    if(polling||!host.progress||page==='ships'||document.hidden)return
    polling=true
    try{info=await host.progress();missing=false}
    catch{missing=true}
    finally{polling=false}
    if(page==='ships'||document.hidden)return
    render()
    timer=setTimeout(poll,4000)
  }
  function select(key){
    page=key
    ui.work.hidden=page==='ships'
    ui.deck.hidden=!ui.work.hidden
    for(const button of tabs)button.setAttribute('aria-pressed',String(page===button.dataset.page))
    host.page?.(page)
    render()
    poll()
  }
  for(const button of tabs)button.onclick=()=>select(button.dataset.page)
  document.addEventListener('visibilitychange',poll)
  if(host.page&&['#agents','#progress'].includes(location.hash))select(location.hash.slice(1))
}
