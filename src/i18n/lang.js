import {byId,categories,packKeyOf} from '../catalog/collection.js'
import {formatNumber,label,lang,t} from './runtime.js'
import {catalogTitle,description} from './catalogText.js'
export {lang,locale,setLanguage} from './runtime.js'

export const version='2026.12.27'
export function names(entry){
  if(lang==='en')return [entry.short,entry.name]
  const published=byId.get(entry.id)
  const title=published&&published.short===entry.short?catalogTitle(published):entry.short
  return [title,published&&published.name===entry.name&&packKeyOf(entry)!=='custom'?description(entry.name):entry.name]
}
export const category=i=>label('catalogTerms',categories[i])
export const timecode=v=>t('common.timeSeconds',{time:formatNumber(Math.max(0,v),2,2)})
