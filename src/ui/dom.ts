import {t} from '../i18n/runtime.js'

// Use escaped text for both HTML content and quoted attributes.
// Inline CSS needs a more restrictive value than HTML escaping provides.
export function escapeHtml(value){
  return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'","&#39;")
}

export const translatedHtml=(id:string,args?:Record<string,unknown>,count?:number)=>escapeHtml(t(id,args,count))

// Callers provide trusted templates with escaped data. Keep focus and listeners
// when the generated controls have not changed. Another owner (Combat Studio)
// can replace the same node, so also check the first mounted child.
const mounted=new WeakMap()
export function updateMarkup(host,html){
  const previous=mounted.get(host)
  if(previous?.html===html&&previous.first===host.firstChild)return false
  host.innerHTML=html
  mounted.set(host,{html,first:host.firstChild})
  return true
}

export const isHexColor=value=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)
export const hexColor=value=>isHexColor(value)?value:'#000000'
