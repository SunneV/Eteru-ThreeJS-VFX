import {packOf} from '../core/registry.js'
import {packKeyOf} from '../catalog/collection.js'
import {label,lang,onLanguageChange,t} from './runtime.js'
import {descriptionParts} from './descriptionParts.js'

// Only authored catalog entries use these lookups. A project can contain
// free text identical to a catalog label and must keep the author's wording.
export function catalogTerm(value){
  return label('library',label('catalogTerms',label('filters',value)))
}
export function catalogTitle(entry){
  return packOf(packKeyOf(entry))?.search?.localizedTitles?label('catalogTerms',entry.short):entry.short
}
const rendered=new Map()
onLanguageChange(()=>rendered.clear())

function phrase(value){
  const found=label('prose',value)
  if(found!==value)return found
  const cue=label('cues',value)
  if(cue!==value)return cue
  if(value.endsWith('.')){
    const name=value.slice(0,-1)
    const result=label('prose',label('cues',name))
    if(result!==name)return result
  }
  return value
}
function parts(text){
  const tokens=descriptionParts(text)
  let result=phrase(tokens[0])
  for(let i=1;i<tokens.length;i+=2){
    const value=phrase(tokens[i+1])
    if(tokens[i]===', then ')result=t('library.descriptionJoin',{a:result,b:value})
    else result+=(tokens[i]===' '&&['ja','zh'].includes(lang)?'':tokens[i])+value
  }
  return result
}

export function description(text){
  if(lang==='en'||!text)return text
  if(!rendered.has(text))rendered.set(text,parts(text))
  return rendered.get(text)
}

const gestures=new Map([
  ['The first motif appears','motifFirst'],['The final gesture leaves its trace','motifLast'],
  ['Two layers overlap','motifTogether'],['The next gesture comes into view','motifNext']
])
export function cueText(text){
  if(lang==='en'||!text)return text
  const number=text.match(/^(.+) (\d+)$/)
  if(number)return phrase(number[1])+' '+number[2]
  const motif=text.indexOf(' — “')
  if(motif>=0){
    const key=gestures.get(text.slice(0,motif))
    const [a,b]=Array.from(text.matchAll(/“([^”]+)”/g),m=>description(m[1]))
    if(key&&a){
      const name=b?t('library.motifPair',{a,b}):t('library.motifSingle',{name:a})
      return t('library.'+key,{name})
    }
  }
  return description(text)
}

export function localizedPhases(phases){
  if(lang==='en')return phases
  return phases.map(p=>({...p,title:cueText(p.title),detail:cueText(p.detail)}))
}
