import {formOf} from '../../../core/registry.js'
import {byId} from '../../../catalog/collection.js'
import {viewKeys} from '../../../engine/formViews.js'
import {phoenixFiles} from './phoenix.js'
import {paintedFiles} from './pictures/index.js'

const native={phoenix:phoenixFiles}
// The effect as pictures, objects and scripts of Roblox, see isNative() in rules.js. Its
// size and tempo count from the published preset.
export async function nativeFiles(s,options?){
  const record=formOf(s.form)?.record
  if(!record)throw Error('The effect is not loaded yet')
  const data=record({seed:s.seed,colors:s.colors}),published=byId.get(s.id)
  const seconds=s.duration/(s.rate*s.energy)
  return [...native[s.form]({...data,camera:viewKeys(s.form,data.moments.take),
    scale:(s.scale??1)*s.size/(published?.size??s.size),speed:data.moments.take/seconds}),...await paintedFiles(data,options)]
}
