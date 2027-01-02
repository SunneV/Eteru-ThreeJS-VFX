import {mountCraft} from './frontier/craft.js'

// Keep the positional export used by the standalone Frontier pack.
export function frontierCraft(group,r,uniforms,shared,hits,wards,strokes){
  return mountCraft(group,r,uniforms,shared,{hits,wards,strokes})
}
