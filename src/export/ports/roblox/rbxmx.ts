// Writes a Roblox model file (.rbxmx). Properties name their type, the way the
// format does: {string:'…'}, {bool:true}, {token:3}, {NumberSequence:[[0,1],[1,0]]}.
const escaped=text=>String(text).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
const axes=['X','Y','Z']
const number=x=>String(+Number(x).toFixed(6))
const write={
  string:escaped,bool:x=>x?'true':'false',int:x=>String(Math.round(x)),token:x=>String(x),float:number,double:number,
  Color3:c=>['R','G','B'].map((k,i)=>`<${k}>${number(c[i])}</${k}>`).join(''),
  Vector2:v=>['X','Y'].map((k,i)=>`<${k}>${number(v[i])}</${k}>`).join(''),
  Vector3:v=>axes.map((k,i)=>`<${k}>${number(v[i])}</${k}>`).join(''),
  CoordinateFrame:v=>axes.map((k,i)=>`<${k}>${number(v[i])}</${k}>`).join('')+[1,0,0,0,1,0,0,0,1].map((x,i)=>`<R${Math.floor(i/3)}${i%3}>${x}</R${Math.floor(i/3)}${i%3}>`).join(''),
  NumberRange:([a,b])=>number(a)+' '+number(b)+' ',
  NumberSequence:keys=>keys.map(([t,v])=>number(t)+' '+number(v)+' 0 ').join(''),
  ColorSequence:keys=>keys.map(([t,c])=>number(t)+' '+c.map(number).join(' ')+' 0 ').join(''),
  Content:url=>url?`<url>${escaped(url)}</url>`:'<null></null>',
  // The end mark of a CDATA block may not stand inside of one.
  ProtectedString:text=>'<![CDATA['+text.replaceAll(']]>',']]]]><![CDATA[>')+']]>',
  BinaryString:bytes=>base64(bytes)
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
export function base64(bytes){
  const out=[]
  for(let i=0;i<bytes.length;i+=3){
    const n=bytes[i]<<16|(bytes[i+1]??0)<<8|(bytes[i+2]??0)
    out.push(alphabet[n>>18],alphabet[n>>12&63],i+1<bytes.length?alphabet[n>>6&63]:'=',i+2<bytes.length?alphabet[n&63]:'=')
  }
  return out.join('')
}
// Attributes of an instance, the binary form that Studio reads.
export function attributes(values){
  const out=[],enc=new TextEncoder(),u32=n=>out.push(n&255,n>>8&255,n>>16&255,n>>>24),text=s=>{const b=enc.encode(s);u32(b.length);out.push(...b)}
  const list=Object.entries(values)
  u32(list.length)
  for(const [key,value] of list){
    text(key)
    if(typeof value==='boolean')out.push(3,value?1:0)
    else if(typeof value==='number')out.push(6,...new Uint8Array(new Float64Array([value]).buffer))
    else{out.push(2);text(value)}
  }
  return Uint8Array.from(out)
}
// item: {class,name,properties,children}
export function rbxmx(items){
  let id=0
  const one=({class:kind,name,properties={},children=[]},pad)=>{
    const lines=[`${pad}<Item class="${kind}" referent="RBX${id++}">`,`${pad}  <Properties>`,`${pad}    <string name="Name">${escaped(name)}</string>`]
    for(const [key,typed] of Object.entries(properties)){
      const [type,value]=Object.entries(typed)[0]
      lines.push(`${pad}    <${type} name="${key}">${write[type](value)}</${type}>`)
    }
    lines.push(`${pad}  </Properties>`,...children.map(c=>one(c,pad+'  ')),`${pad}</Item>`)
    return lines.join('\n')
  }
  return `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">\n${items.map(i=>one(i,'  ')).join('\n')}\n</roblox>\n`
}
const LIMIT=199000
export const script=(kind,name,source,children=[],properties={})=>{
  if(source.length>LIMIT)throw Error('Roblox scripts hold 200,000 characters, '+name+' has '+source.length)
  return {class:kind,name,properties:{Source:{ProtectedString:source},...properties},children}
}
export const moduleScript=(name,source,children?)=>script('ModuleScript',name,source,children)
// RunContext 2: a client script that also runs inside of Workspace.
export const clientScript=(name,source)=>script('Script',name,source,[],{RunContext:{token:2}})
