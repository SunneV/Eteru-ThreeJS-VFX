// Documents are plain data. Most edits replace only one subtree, so stop
// at identical references and avoid serializing two whole documents.
export function sameData(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false
  if(Array.isArray(a)){
    if(!Array.isArray(b)||a.length!==b.length)return false
    for(let i=0;i<a.length;i++)if(!sameData(a[i],b[i]))return false
    return true
  }
  if(Array.isArray(b))return false
  for(const key in a){
    if(Object.hasOwn(a,key)&&!sameData(a[key],Object.hasOwn(b,key)?b[key]:undefined))return false
  }
  // An absent setting and an explicit undefined both serialize as absent.
  for(const key in b){
    if(Object.hasOwn(b,key)&&b[key]!==undefined&&!Object.hasOwn(a,key))return false
  }
  return true
}

// A scene and the underlying effect retain separate histories. A failed
// asynchronous document load must not consume the user's undo target.
export function createEditorHistory(limit){
  const stack=[],future=[]
  let revision=0

  function save(before){
    stack.push(before)
    if(stack.length>limit)stack.shift()
    future.length=0
    revision++
  }
  function move(current,redo){
    const from=redo?future:stack,to=redo?stack:future
    if(!from.length)return null
    to.push(current)
    revision++
    return from.pop()
  }
  async function restore(current,redo,install){
    const target=move(current,redo)
    if(!target)return false
    const step=revision
    let applied=false
    try{
      applied=await install(target)
      return applied
    }finally{
      if(!applied&&step===revision)move(target,!redo)
    }
  }
  function clear(){
    stack.length=future.length=0
    revision++
  }
  return {stack,future,save,move,restore,clear}
}
