import {listeners} from '../engine/listeners.js'
import {icon} from './icons.js'
import {mountGraph,editTiming,cues,cueAt} from './nodeGraphView.js'

export function bindGraphInput(drawer,stageEl,model){
  const {on,dispose}=listeners()
  const {choose,find,draw,seek,filter,selected,setOpen,onClose,changeFlag,timingEvents}=model
  let expanded=false
  if(!drawer||!stageEl)return dispose
  drawer.id='nodeGraphDrawer'
  drawer.className='studioDrawer paper'
  drawer.hidden=true
  drawer.setAttribute('aria-label','Node Graph Inspector')
  stageEl.appendChild(drawer)
  mountGraph(drawer)
  on(drawer,'click',click)
  on(drawer,'keydown',key)
  on(find('input'),'input',()=>filter(true))
  on(drawer,'change',e=>{
    if(!e.target.matches('[data-cue]')||e.target.value==='')return
    const cue=cues(selected())[Number(e.target.value)]
    if(cue&&cueAt(cue)!==null)seek(cueAt(cue))
  })

  function click(e){
    const target=e.target.closest('[data-ng],[data-node-id]')
    if(!target)return
    if(target.dataset.nodeId){
      const inIndex=target.classList.contains('ngItem')
      choose(target.dataset.nodeId,!inIndex)
      if(!inIndex)find('.ngNode.selected')?.focus?.({preventScroll:true})
      return
    }
    const act=target.dataset.ng
    if(act==='close'){setOpen(false);onClose?.();return}
    if(act==='peek'){
      const peek=drawer.classList.toggle('ngPeek')
      target.setAttribute('aria-pressed',String(peek))
      target.setAttribute('aria-label',peek?'Show graph':'Show scene')
      target.title=peek?'Show graph':'Show scene with graph controls'
      return
    }
    if(act==='expand'){
      expanded=!expanded
      drawer.classList.toggle('ngExpanded',expanded)
      target.innerHTML=icon(expanded?'exit':'full')
      target.setAttribute('aria-label',expanded?'Restore graph':'Expand graph')
      return
    }
    if(act.startsWith('tab:')){
      model.showTab(act)
      return
    }
    if(act.startsWith('shot:')||act.startsWith('cut:')){
      const {shots,cut}=model
      const i=Number(act.split(':')[1])+(act.startsWith('shot:')?cut:0)
      if(shots[i]){
        seek(shots[i].at[0])
        const ref=find('[data-ng="'+act+'"]')
        const focus=ref&&!ref.disabled?ref:find('.ngShotTitle')
        focus?.focus?.({preventScroll:true})
      }
      return
    }
    // Node ids themselves contain colons, including custom user names.
    const split=act.indexOf(':'),id=act.slice(split+1)
    if(id!==model.selectedId)return
    if(act.startsWith('timing:'))return editTiming(find('.ngFooter'),selected(),model.duration,changeFlag,timingEvents)
    if(act.startsWith('cancel:'))return draw(false)
    if(act.startsWith('jump:'))seek(selected().at[0])
    else changeFlag(act.slice(0,split),target)
  }

  function key(e){
    const {visible}=model
    if(e.key==='Escape'&&find('.ngEdit')){
      e.stopPropagation()
      draw(false)
      return
    }
    if(e.key==='Escape'&&find('input').value){
      e.stopPropagation()
      e.preventDefault()
      find('input').value=''
      filter(false)
      return
    }
    if(e.key===' '&&e.target.closest('button'))e.stopPropagation()
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')e.stopPropagation()
    if(e.key==='Enter'&&e.target===find('input')){visible[0]?.el.focus?.();return}
    if((e.key!=='ArrowUp'&&e.key!=='ArrowDown')||!e.target.closest('.ngIndex'))return
    e.preventDefault()
    const old=visible.findIndex(entry=>entry.el===e.target)
    const i=Math.max(0,Math.min(visible.length-1,old+(e.key==='ArrowDown'?1:-1)))
    if(!visible[i])return
    visible[i].el.focus?.()
    choose(visible[i].node.id)
  }

  return dispose
}
