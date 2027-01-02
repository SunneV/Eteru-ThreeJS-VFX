import {lookOf} from '../core/registry.js'
import {stateFor} from '../core/document/state.js'
import {isFilm} from '../engine/look.js'
import {frameAt} from '../engine/storyboard.js'
import {applyLook} from './profiles.js'

export function previewState(preset,style?){
  const base=stateFor(preset)
  return style?{...base,...applyLook(base,style),lod:1}:{...base,lod:1}
}

// Both preview sizes use the authored shot or close-up when one exists.
// Only the default orbit and lens differ between the shelf and the rail.
export function framePreview(camera,s,at,{shelf=false}={}){
  const film=isFilm(s.style)
  if(!shelf)camera.fov=(film?37:36)+Math.max(0,1-camera.aspect)*23
  const frame=frameAt(s,at)
  if(frame){
    camera.position.fromArray(frame.eye)
    camera.lookAt(frame.aim[0],frame.aim[1],frame.aim[2])
    camera.fov=frame.lens
  }else if(lookOf(s).close){
    camera.position.set(0,7.3,5.4);camera.lookAt(0,.5,0)
  }else if(shelf){
    camera.position.set(1.3,4.52,12)
    camera.lookAt(0,2.25,0)
  }else if(film){
    camera.position.set(0,4.52,13.16);camera.lookAt(0,2.68,0)
  }else{
    camera.position.set(0,6.9,13);camera.lookAt(0,2.38,0)
  }
}
