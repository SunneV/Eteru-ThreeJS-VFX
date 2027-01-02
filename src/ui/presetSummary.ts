import {controlsOf} from '../core/registry.js'
import {reactions} from '../core/reactionSettings.js'
import {isStudy} from '../catalog/restored.js'
import {contextTags} from '../catalog/contextFilters.js'
import {EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {breakdownOf} from '../catalog/breakdown.js'
import {playback,variations} from '../catalog/groups.js'
import {taxonomyOf} from '../catalog/taxonomy.js'
import {catalogTerm} from '../i18n/catalogText.js'
import {names,timecode} from '../i18n/lang.js'

// The current preset in the rail can have edited playback and shot count.
// Titles, descriptions and family membership always come from the catalog.
export function presetSummary(entry,current=entry){
  const [title,desc]=names(entry)
  return {
    title,desc,tax:taxonomyOf(entry),type:playback(current),
    count:Boolean(controlsOf(current).count),variants:variations(entry).length
  }
}

export function librarySummary(entry,span){
  const summary:ReturnType<typeof presetSummary> & {
    parts?:number,impact?:string,tags?:ReturnType<typeof contextTags>,tool?:string
  }=presetSummary(entry)
  const tags=contextTags(entry)
  const impact=Number.isFinite(entry.cine?.hit)&&(!isStudy(entry)||entry.contacts?.length)
  summary.desc=catalogTerm(reactions[entry.surfaceResponse]?.brief)??summary.desc
  summary.parts=breakdownOf(entry).components.length
  summary.impact=impact?timecode(span*entry.cine.hit):null
  summary.tags=tags
  summary.tool=tags.weapon!=='none'?catalogTerm(EQUIPMENT_LABELS[tags.weapon]):null
  return summary
}
