import * as english from './en/index.js'
import {defaultLanguage,languageFor} from './languages.js'

// Language affects presentation only. Document data, action IDs and URLs remain canonical.
export let lang=defaultLanguage.code,locale=defaultLanguage.locale
let active=english,revision=0,plurals
const listeners=new Set<(lang:string)=>void>(),numbers=new Map(),dates=new Map(),lookup=new Map()
const owns=(object,key)=>object&&Object.hasOwn(object,key)
const placeholder=/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g

export function onLanguageChange(listener){
  listeners.add(listener)
  return ()=>listeners.delete(listener)
}

const ready=new Map([[defaultLanguage.code,english]]),pending=new Map()
export function preloadLanguage(code){
  const entry=languageFor(code)
  if(!entry)return Promise.reject(new RangeError('Unsupported UI language'))
  if(ready.has(code))return Promise.resolve(ready.get(code))
  if(!pending.has(code)){
    pending.set(code,entry.load().then(pack=>{
      ready.set(code,pack)
      return pack
    }).finally(()=>pending.delete(code)))
  }
  return pending.get(code)
}

export async function setLanguage(code){
  const next=languageFor(code)
  if(!next)throw new RangeError('Unsupported UI language')
  const ticket=++revision
  if(next.code===lang)return true
  const messages=ready.get(next.code)??await preloadLanguage(next.code)
  // A slow import must never undo a newer selection.
  if(ticket!==revision)return false
  active=messages
  lang=next.code
  locale=next.locale
  plurals=undefined
  numbers.clear()
  dates.clear()
  lookup.clear()
  if(globalThis.document?.documentElement)document.documentElement.lang=lang
  for(const listener of [...listeners])listener(lang)
  return true
}

function value(domain,key){
  const group=active[domain]
  return owns(group,key)?group[key]:owns(english[domain],key)?english[domain][key]:undefined
}

export function t(id:string,args?:Record<string,unknown>,count?:number){
  const split=id.indexOf('.'),domain=id.slice(0,split),key=id.slice(split+1)
  let template
  if(count!==undefined){
    const rule=(plurals??=new Intl.PluralRules(locale)).select(count)
    template=value(domain,key+rule[0].toUpperCase()+rule.slice(1))??value(domain,key+'Other')
  }else template=value(domain,key)
  if(template===undefined)return id
  if(!args)return template
  return template.replace(placeholder,(raw,name)=>owns(args,name)?String(args[name]):raw)
}

// Only for known display names from read-only catalogs. Never translate user data.
export function label(domain,source){
  if(lang==='en'||!source||typeof source!=='string')return source
  let table=lookup.get(domain)
  if(!table){
    table=new Map()
    for(const [key,text] of Object.entries(english[domain]||{})){
      table.set(text,value(domain,key))
    }
    lookup.set(domain,table)
  }
  return table.get(source)??(domain==='common'?source:label('common',source))
}

export function formatNumber(value,maximumFractionDigits=2,minimumFractionDigits=0){
  const key=maximumFractionDigits*100+minimumFractionDigits
  let fmt=numbers.get(key)
  if(!fmt){
    fmt=new Intl.NumberFormat(locale,{minimumFractionDigits,maximumFractionDigits})
    numbers.set(key,fmt)
  }
  return fmt.format(value)
}

export function formatDate(value,options?){
  const key=JSON.stringify(options)
  let fmt=dates.get(key)
  if(!fmt){
    fmt=new Intl.DateTimeFormat(locale,options)
    dates.set(key,fmt)
  }
  return fmt.format(typeof value==='string'?new Date(value):value)
}
