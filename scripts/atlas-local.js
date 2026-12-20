import '../src/runtime.js'
import {createStage} from '../src/engine/scene.js'
import {stateFor} from '../src/core/document/state.js'
import {byId} from '../src/catalog/collection.js'

export function createLocal(canvas,entry){
  const settings={...stateFor(byId.get(entry.id)),viewMode:'cinema',mood:'studio',repeat:true}
  const stage=createStage(canvas,settings)
  let t=0
  new ResizeObserver(()=>stage.resize()).observe(canvas)
  stage.resize()
  return {
    reset(){t=0;stage.reset()},
    set(values){Object.assign(settings,values);stage.configure({...settings})},
    tick(dt){
      t=(t+dt)%settings.duration
      stage.draw(t,dt,dt>0)
    }
  }
}
