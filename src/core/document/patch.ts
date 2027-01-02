// JSON Merge Patch (RFC 7396) and JSON Patch (RFC 6902) over plain JSON.
// Both return a new value and never mutate their input.
const unsafe=new Set(['__proto__','constructor','prototype'])
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
export function mergePatch(target,patch){
  if(!isObject(patch))return structuredClone(patch)
  const out=isObject(target)?structuredClone(target):{}
  for(const [key,value] of Object.entries(patch)){
    if(unsafe.has(key))throw Object.assign(Error('merge patch: forbidden key '+key),{code:'invalid_patch'})
    if(value===null)delete out[key]
    else out[key]=mergePatch(out[key],value)
  }
  return out
}

const fail=(i,message)=>{throw Object.assign(Error('patch op '+i+': '+message),{code:'invalid_patch'})}
function parse(path,i){
  if(path==='')return []
  if(typeof path!=='string'||!path.startsWith('/'))fail(i,'path must be a JSON Pointer such as "/palette/0"')
  return path.slice(1).split('/').map(s=>s.replaceAll('~1','/').replaceAll('~0','~'))
}
function locate(doc,tokens,i){
  let parent=doc
  for(const token of tokens.slice(0,-1)){
    if(unsafe.has(token))fail(i,'forbidden key '+token)
    parent=Array.isArray(parent)?parent[index(parent,token,i,false)]:isObject(parent)&&Object.hasOwn(parent,token)?parent[token]:undefined
    if(parent===undefined||parent===null||typeof parent!=='object')fail(i,'path does not exist')
  }
  const last=tokens.at(-1)
  if(unsafe.has(last))fail(i,'forbidden key '+last)
  return [parent,last]
}
function index(array,token,i,append){
  if(append&&token==='-')return array.length
  if(!/^(0|[1-9]\d*)$/.test(token))fail(i,'bad array index '+token)
  const n=Number(token)
  if(n>array.length-(append?0:1))fail(i,'array index out of range')
  return n
}
function get(doc,tokens,i){
  let value=doc
  for(const token of tokens){
    if(Array.isArray(value))value=value[index(value,token,i,false)]
    else if(isObject(value)&&Object.hasOwn(value,token))value=value[token]
    else fail(i,'path does not exist')
  }
  return value
}
function remove(doc,tokens,i){
  const [parent,key]=locate(doc,tokens,i)
  if(Array.isArray(parent))return parent.splice(index(parent,key,i,false),1)[0]
  if(!Object.hasOwn(parent,key))fail(i,'path does not exist')
  const value=parent[key];delete parent[key];return value
}
function add(doc,tokens,value,i){
  if(!tokens.length)return value
  const [parent,key]=locate(doc,tokens,i)
  if(Array.isArray(parent))parent.splice(index(parent,key,i,true),0,value)
  else parent[key]=value
  return doc
}
const equal=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b))
const sorted=v=>Array.isArray(v)?v.map(sorted):isObject(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v
export function applyOps(target,ops){
  if(!Array.isArray(ops))throw Object.assign(Error('JSON Patch must be an array of operations'),{code:'invalid_patch'})
  let doc=structuredClone(target)
  ops.forEach((op,i)=>{
    if(!isObject(op))fail(i,'must be an object')
    const path=parse(op.path,i)
    switch(op.op){
      case 'add':doc=add(doc,path,structuredClone(op.value),i);break
      case 'remove':if(!path.length)fail(i,'cannot remove the root');remove(doc,path,i);break
      case 'replace':
        if(!path.length){doc=structuredClone(op.value);break}
        get(doc,path,i);remove(doc,path,i);doc=add(doc,path,structuredClone(op.value),i);break
      case 'move':{
        const from=parse(op.from,i)
        if(op.path.startsWith(op.from+'/'))fail(i,'cannot move a value into itself')
        const value=remove(doc,from,i);doc=add(doc,path,value,i);break
      }
      case 'copy':doc=add(doc,path,structuredClone(get(doc,parse(op.from,i),i)),i);break
      case 'test':if(!equal(get(doc,path,i),op.value))fail(i,'test failed at '+op.path);break
      default:fail(i,'unknown op "'+op.op+'" (add, remove, replace, move, copy, test)')
    }
  })
  return doc
}
