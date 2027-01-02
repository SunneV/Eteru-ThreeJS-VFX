import {nextReview,variants} from './model.js'

const $=q=>document.querySelector(q)
const put=(q,text)=>$(q).textContent=text
const draftKey=(review,id,mode)=>[id,mode,review.cut(id)].join('-')

export function feedback(current,sync,select){
  const box=$('textarea'),drafts=new Map()
  let thread=[],index=0,selection='',saving=false,timer

  function notice(message){
    clearTimeout(timer)
    put('#saved',message)
    timer=setTimeout(()=>put('#saved',''),3600)
  }

  function historyEntry(){
    const n=thread[index]
    const version=current().review.present(n)?'':'Przed poprawką · '
    const frame=n.frame==null?'':' · '+Math.round(n.frame*100)+'%'
    put('#message',version+(n.author||'Ty')+' · '+variants[n.mode]+frame+' — '+n.body)
    put('#number',(index+1)+' / '+thread.length)
    $('#older').disabled=index===0
    $('#newer').disabled=index===thread.length-1
  }
  $('#older').onclick=()=>{index--;historyEntry()}
  $('#newer').onclick=()=>{index++;historyEntry()}

  function paint(){
    const {id,mode,review}=current()
    const key=draftKey(review,id,mode)
    if(key!==selection){
      if(selection&&box.value)drafts.set(selection,box.value)
      else drafts.delete(selection)
      selection=key
      box.value=drafts.get(key)||''
    }
    const vote=review.rating(id,mode)
    for(const btn of document.querySelectorAll<HTMLElement>('#vote button')){
      btn.classList.toggle('active',vote===btn.dataset.vote)
      btn.setAttribute('aria-pressed',String(vote===btn.dataset.vote))
    }
    thread=review.notes.get(id)||[]
    const notes=$('#notes')
    notes.replaceChildren()
    if(!thread.length)return
    const show=document.createElement('button')
    const last=thread.findLast(review.present)
    show.textContent=last?'Opinie ('+thread.filter(review.present).length+') · '+last.body:
      'Historia ('+thread.length+') · poprawiono, oceń ponownie'
    show.onclick=()=>{index=thread.length-1;historyEntry();$('dialog').showModal()}
    notes.append(show)
    if($('dialog').open&&thread[index])historyEntry()
  }

  async function rate(target,mark){
    const {id,mode,rows,state,review,player}=current()
    if(!state||saving)return
    const active=target===id,variant=active?mode:'default'
    const key=draftKey(review,target,variant),from=selection
    const text=active?box.value:drafts.get(key)||''
    if(!text.trim()&&!mark){box.focus();return}
    const data={id:target,mode:variant,body:(mark+' '+text.trim()).trim(),
      frame:active?player.frame():null,after:review.cut(target)}
    saving=true
    try{
      const response=await fetch('/note',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      if(response.status===409){
        await sync()
        notice('Efekt zmieniono. Oceń nową wersję.')
        return
      }
      if(!response.ok)throw Error('Save failed')
      if(selection===key&&box.value===text)box.value=''
      if(drafts.get(key)===text)drafts.delete(key)
      await sync()
      const next=nextReview(rows,target,state,current().review)
      notice(mark&&!next?'Kolejka oceniona ✓':'Zapisano ✓')
      if(mark&&selection===from&&next&&location.hash!=='#agenci')select(next.id)
    }catch{notice('Błąd zapisu. Ponów.')}
    finally{saving=false}
  }

  for(const btn of document.querySelectorAll<HTMLElement>('#vote button'))btn.onclick=()=>rate(current().id,btn.dataset.vote)
  $('#feedback form').onsubmit=e=>{e.preventDefault();rate(current().id,'')}
  box.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
      e.preventDefault()
      rate(current().id,e.ctrlKey?'👍':'')
    }
  }
  return {paint,rate,canReload:()=>!saving&&!box.value&&!drafts.size&&!$('dialog').open}
}
