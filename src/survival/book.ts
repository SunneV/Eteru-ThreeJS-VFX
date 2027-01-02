import {t} from '../i18n/runtime.js'
import {records,species} from './bestiary.js'
import {fieldGuide} from './fieldGuide.js'

const labels={home:'survivalForge.heroesLabel',pause:'survival.pause',playing:'survival.resume'}

export function createBook({engine,canvas,events,show,write,back}){
  let origin,source,save,found,id,preview,drag,currentAction
  const render=()=>fieldGuide(found,id,currentAction,t(labels[origin]))

  function select(key,action?){
    if(!origin||!species.includes(key))return
    id=key
    drag=null
    if(found[id]&&!found[id].read){
      found[id].read=true
      if(source.bestiary[id])source.bestiary[id].read=true
      const old=save.bestiary[id]
      if(old){
        save=write({bestiary:{...save.bestiary,[id]:{...old,read:true}}})
      }
    }
    preview=engine.showPreview(source,{enemy:id,action})
    currentAction=action
    show('bestiary',render)
  }

  function open(page,snapshot,run,model){
    if(!labels[page])return
    origin=page
    source=run||model
    save=snapshot
    found=records(save.bestiary,run)
    engine.setPaused(true)
    const unread=species.find(key=>found[key]&&!found[key].read)
    select(unread||id||species[0])
  }

  function close(){
    if(!origin)return
    const to=origin
    engine.closePreview()
    origin=preview=drag=source=save=found=null
    back(to)
  }

  function step(direction){
    select(species[(species.indexOf(id)+direction+species.length)%species.length])
  }
  events.on(canvas,'pointerdown',e=>{
    if(!preview?.run.specimen||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={pointer:e.pointerId,x:e.clientX}
  })
  events.on(canvas,'pointermove',e=>{
    if(drag?.pointer!==e.pointerId)return
    preview.rotate((e.clientX-drag.x)*.016)
    drag.x=e.clientX
  })
  events.on(canvas,'lostpointercapture',()=>{drag=null})
  return {open,close,select,step,demonstrate(action){select(id,action)}}
}
