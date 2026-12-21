import {t} from '../i18n/runtime.js'

// The default label belongs to the new-project session. An imported file
// explicitly named "Untitled" must never acquire it by string matching.
const placeholders=new WeakMap()
export function newProjectTitle(doc){
  placeholders.set(doc,doc.name)
  return doc
}
export function inheritProjectTitle(from,doc){
  if(from&&placeholders.has(from)&&placeholders.get(from)===doc.name)newProjectTitle(doc)
}
export function projectTitle(doc){
  return placeholders.has(doc)&&placeholders.get(doc)===doc.name?t('history.untitled'):doc.name
}
