import {check,kinds,validate as coreValidate,validateSettings} from '../core/document/validate.js'
import {publishedId} from '../core/document/adapter.js'
import {idOfKey,recordOf} from './catalog.js'

const hasId=id=>!!recordOf(id)
const refExists=ref=>{
  if(ref.startsWith('fx:'))return !!recordOf(publishedId(ref))
  if(ref.startsWith('key:'))return idOfKey(ref.slice(4))!==undefined
  return true
}

export const validate=(doc,opts={})=>coreValidate(doc,{hasId,refExists,...opts})
export {check,kinds,validateSettings}
