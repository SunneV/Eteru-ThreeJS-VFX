import {readFileSync as read,readdirSync as entries,existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,relative} from 'node:path'
import {parse} from 'acorn'
import {ancestor} from 'acorn-walk'
import {languages} from '../src/i18n/languages.js'
import * as english from '../src/i18n/en/index.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const slots=value=>(value.match(/\{[a-zA-Z]\w*\}/g)||[]).sort().join(' ')
const validText=v=>typeof v==='string'&&v.trim()&&!/[\u0000\uFFFD]|<[/!a-z][^>]*>/i.test(v)
const has=(ns,key)=>Object.hasOwn(english[ns]??{},key)

export async function dictionaries(){
  const failures=[]
  for(const entry of languages){
    const {code,flag}=entry
    if(!existsSync(join(root,'assets/flags',flag+'.svg')))failures.push(code+' missing flag')
    const pack=await entry.load()
    const categories=new Intl.PluralRules(entry.locale).resolvedOptions().pluralCategories
    for(const [ns,en] of Object.entries(english)){
      const dict=pack[ns]??{}
      const missing=Object.keys(en).filter(key=>!Object.hasOwn(dict,key))
      if(missing.length)failures.push(code+' '+ns+' missing '+missing.length+' including '+missing.slice(0,3).join(', '))
      for(const [key,text] of Object.entries(dict)){
        const suffix=key.match(/(Few|Many|Zero|Two)$/)?.[0]
        const base=suffix?key.slice(0,-suffix.length):''
        const original=en[key]??(suffix&&has(ns,base+'One')&&has(ns,base+'Other')&&
          categories.includes(suffix.toLowerCase() as Intl.LDMLPluralRule)?en[base+'Other']:undefined)
        const id=code+' '+ns+'.'+key
        if(original===undefined)failures.push(id+' is not in the source')
        else if(!validText(text))failures.push(id+' must contain plain text')
        else if(slots(text)!==slots(original))failures.push(id+' placeholders differ')
      }
    }
    for(const ns of Object.keys(pack))if(!Object.hasOwn(english,ns))failures.push(code+' unknown namespace '+ns)
  }
  return failures
}

function* modules(folder){
  for(const item of entries(folder,{withFileTypes:true})){
    const path=join(folder,item.name)
    if(item.isDirectory())yield* modules(path)
    else if(path.endsWith('.js'))yield path
  }
}

// Action names, project titles and technical IDs are data. Audit display sinks
// and direct references to translation helpers, including renamed imports.
const copyAttributes=new Set(['title','alt','placeholder','aria-label','aria-description'])
const textProps=new Set([...copyAttributes,'innerText','textContent'])
const technical=/^(?:[A-Z0-9+./ -]{1,14}|Three\.js|GitHub|WebGL 2|YouTube|Eteru(?: VFX)?|SunneV|Apache-2\.0 ·|Eteru-VFX-effects\.js|eteru-vfx|stdio|vfx_capabilities|vfx_editor|GoatCounter|WASD|Ctrl|Space|Shift|Enter|Esc|Escape|Tab|WebM|WebAudio|WebP|MP4|macOS)$/u
const human=text=>text&&/[a-zA-Z]{3}/.test(text)&&!technical.test(text)
const messageSinks=new Set(['toast','notify','alert','confirm','prompt'])

export function auditSource(text,file){
  const tree=parse(text,{ecmaVersion:'latest',sourceType:'module',locations:true})
  const translate=new Set(),failures=[]
  const fail=(node,what)=>failures.push(file+':'+node.loc.start.line+' '+what)
  function check(node,raw){
    const value=raw?.trim()
    if(human(value))fail(node,'untranslated '+value.slice(0,78))
  }
  function html(node,s){
    if(!/<\/?[a-z][\w-]*(?:\s|>|$)|(?:title|aria-label|alt|placeholder|aria-description)="/i.test(s))return
    for(const m of s.matchAll(/(?:title|aria-label|alt|placeholder|aria-description)="([^"<>]*)"|>([^<>]+)</g))check(node,m[1]??m[2])
  }
  for(const stmt of tree.body){
    if(stmt.type!=='ImportDeclaration')continue
    for(const spec of stmt.specifiers)if(spec.type==='ImportSpecifier'&&spec.imported.type==='Identifier'&&['translatedHtml','t'].includes(spec.imported.name))translate.add(spec.local.name)
  }
  ancestor(tree,{
    ObjectExpression(node){
      if(!file.startsWith('src/i18n/'))return
      const seen=new Set()
      for(const prop of node.properties){
        if(prop.type!=='Property'||prop.computed)continue
        const k=prop.key.type==='Identifier'?prop.key.name:prop.key.type==='Literal'?prop.key.value:undefined
        if(seen.has(k))fail(prop,'duplicate key '+k)
        seen.add(k)
      }
    },
    CallExpression(node){
      const callee=node.callee
      const name=callee.type==='Identifier'?callee.name:
        callee.type==='MemberExpression'&&callee.property.type==='Identifier'?callee.property.name:undefined
      const [a,b]=node.arguments
      const id=a?.type==='Literal'?a.value:undefined
      if(translate.has(name)&&typeof id==='string'&&/^\w+\.\w+$/.test(id)){
        const [ns,key]=id.split('.')
        if(!has(ns,key)&&!(has(ns,key+'One')&&has(ns,key+'Other')))fail(a,'missing '+id)
      }
      if(messageSinks.has(name)&&typeof id==='string')check(a,id)
      if(name==='setAttribute'&&typeof id==='string'&&copyAttributes.has(id)&&b?.type==='Literal'&&typeof b.value==='string')check(b,b.value)
    },
    AssignmentExpression(node){
      if(node.left.type==='MemberExpression'&&node.left.property.type==='Identifier'&&
        textProps.has(node.left.property.name)&&node.right.type==='Literal'&&typeof node.right.value==='string')check(node,node.right.value)
    },
    Literal(node){
      if(typeof node.value==='string'&&!file.startsWith('src/i18n/'))html(node,node.value)
    },
    TemplateElement(node){
      if(!file.startsWith('src/i18n/'))html(node,node.value.cooked??'')
    }
  })
  return failures
}

export function sources(){
  const errors=[]
  for(const group of ['i18n','ui','survival','combat']){
    for(const path of modules(join(root,'src',group))){
      const file=relative(root,path).replaceAll('\\','/')
      errors.push(...auditSource(read(path,'utf8'),file))
    }
  }
  return errors
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const issues=sources()
  if(!process.argv.includes('--source-only'))issues.push(...await dictionaries())
  for(const error of issues)console.error(error)
  if(issues.length)process.exitCode=1
  else console.log('Verified '+languages.length+' locales across '+Object.keys(english).length+' namespaces.')
}
