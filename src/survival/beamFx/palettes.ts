import * as T from 'three'
import {elements} from '../../combat/plan.js'

const {wind,lunar,fire}=elements
function ink(element,edge,body=element.colors[1]){
  const [shadow,,,,dust,hit]=element.colors
  return [shadow,body,edge,element.colors[3],dust??edge,hit??body].map(s=>new T.Color(s))
}

export const channel=ink(wind,'#75efda')
export const vortex=ink(lunar,'#75efda','#8453fb')
export const slash=ink(fire,'#ff9960')
export const crescent=ink(lunar,'#e598ff','#9d43fb')

export const dawn=ink(lunar,'#93ecff','#4161ee')
export const dusk=ink(lunar,'#ffc6ef','#ec449e')

export function paint(target,source){
  for(let i=0;i<target.length;i++)target[i].copy(source[i])
}
