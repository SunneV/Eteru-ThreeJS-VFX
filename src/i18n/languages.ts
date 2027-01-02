// Codes are ISO 639-1. Regions select type, punctuation and flag artwork separately.
export const languages=Object.freeze([
  {code:'en',locale:'en-GB',flag:'gb',name:'English',load:()=>import('./en/index.js')},
  {code:'pl',locale:'pl-PL',flag:'pl',name:'Polski',load:()=>import('./pl/index.js')},
  {code:'de',locale:'de-DE',flag:'de',name:'Deutsch',load:()=>import('./de/index.js')},
  {code:'ja',locale:'ja-JP',flag:'jp',name:'日本語',load:()=>import('./ja/index.js')},
  {code:'ko',locale:'ko-KR',flag:'kr',name:'한국어',load:()=>import('./ko/index.js')},
  {code:'zh',locale:'zh-CN',flag:'cn',name:'简体中文',load:()=>import('./zh/index.js')},
  {code:'es',locale:'es-ES',flag:'es',name:'Español',load:()=>import('./es/index.js')},
  {code:'pt',locale:'pt-PT',flag:'pt',name:'Português',load:()=>import('./pt/index.js')},
  {code:'fr',locale:'fr-FR',flag:'fr',name:'Français',load:()=>import('./fr/index.js')},
  {code:'tr',locale:'tr-TR',flag:'tr',name:'Türkçe',load:()=>import('./tr/index.js')},
  {code:'th',locale:'th-TH',flag:'th',name:'ไทย',load:()=>import('./th/index.js')},
  {code:'uk',locale:'uk-UA',flag:'ua',name:'Українська',load:()=>import('./uk/index.js')},
  {code:'it',locale:'it-IT',flag:'it',name:'Italiano',load:()=>import('./it/index.js')},
  {code:'cs',locale:'cs-CZ',flag:'cz',name:'Čeština',load:()=>import('./cs/index.js')},
  {code:'hu',locale:'hu-HU',flag:'hu',name:'Magyar',load:()=>import('./hu/index.js')},
  {code:'ru',locale:'ru-RU',flag:'ru',name:'Русский',load:()=>import('./ru/index.js')}
].map(entry=>Object.freeze(entry)))
export const defaultLanguage=languages[0]
const byCode=new Map(languages.map(entry=>[entry.code,entry]))
export function languageFor(value){
  if(typeof value!=='string')return
  const tag=value.trim().toLowerCase().replaceAll('_','-')
  return byCode.get(tag)||languages.find(entry=>entry.locale.toLowerCase()===tag)
}
