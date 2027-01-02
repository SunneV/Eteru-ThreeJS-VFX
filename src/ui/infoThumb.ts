import {byId} from '../catalog/collection.js'
import {versionOf} from '../catalog/versions.js'
import {attachThumb} from './thumbs.js'

// The picture in the open "About this effect" panel. It shows the version on
// the stage, so a redraw never wears the picture of its original.
export function createInfoThumb(editor){
  let box,detach
  return {
    sync(state){
      const next=editor.querySelector('.infoThumb')
      if(next===box)return
      detach?.()
      box=next
      detach=null
      if(!box)return
      const record=byId.get(state.id)??state,{form,mods,shieldMode,duration}=state
      detach=attachThumb(box,versionOf(state)>1?{...record,form,mods,shieldMode,duration}:record,state)
    }
  }
}
