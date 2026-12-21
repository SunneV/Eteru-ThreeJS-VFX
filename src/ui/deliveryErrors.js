import diagnostics from '../i18n/en/deliveryErrors.js'
import {lang,t} from '../i18n/runtime.js'

// The core validator, resolver and file writers also serve non-editor callers.
// Match their public English diagnostics here, keeping paths and data intact.
const literals=new Map(),templates=[]
for(const [key,text] of Object.entries(diagnostics)){
  const id='deliveryErrors.'+key
  const parts=text.split(/\{([A-Za-z]+)\}/)
  if(parts.length===1)literals.set(text,id)
  else if(key!=='invalidDocument'&&key!=='missingReference')templates.push({id,parts})
}

function argumentsOf(message,parts){
  if(!message.startsWith(parts[0])||!message.endsWith(parts.at(-1)))return null
  let offset=parts[0].length
  const args={}
  for(let i=1;i<parts.length;i+=2){
    const delimiter=parts[i+1]
    const end=i===parts.length-2?message.length-delimiter.length:message.indexOf(delimiter,offset)
    if(end<offset)return null
    args[parts[i]]=message.slice(offset,end)
    offset=end+delimiter.length
  }
  return args
}

export function deliveryMessage(message){
  if(lang==='en'||typeof message!=='string')return message
  if(literals.has(message))return t(literals.get(message))
  for(const {id,parts} of templates){
    const args=argumentsOf(message,parts)
    if(args)return t(id,args)
  }
  return message
}
