import '../src/runtime.js'
import {createStage} from '../src/engine/scene.js'
import {stateFor} from '../src/core/document/state.js'
import {byId} from '../src/catalog/collection.js'

export function createLocal(canvas,entry){
  const settings={...stateFor(byId.get(entry.id)),viewMode:'cinema',mood:'studio',repeat:true}
  const stage=createStage(canvas,settings)
  let t=0,disposed=false
  const observer=new ResizeObserver(()=>{if(!disposed)stage.resize()})
  function dispose(){
    if(disposed)return
    disposed=true
    observer.disconnect()
    stage.dispose()
  }
  try{
    observer.observe(canvas)
    stage.resize()
  }catch(error){dispose();throw error}
  return {
    dispose,
    reset(){if(!disposed){t=0;stage.reset()}},
    set(values){
      if(disposed)return
      Object.assign(settings,values)
      stage.configure({...settings})
    },
    tick(dt){
      if(disposed)return
      t=(t+dt)%settings.duration
      stage.draw(t,dt,dt>0)
    }
  }
}
