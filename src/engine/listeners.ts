// DOM event targets and Three's EventDispatcher both support this pair.
export function listeners(){
  const bindings=[]
  function on(target,type,callback,capture:boolean|AddEventListenerOptions=false){
    target.addEventListener(type,callback,capture)
    bindings.push({target,type,callback,capture})
  }
  function dispose(){
    for(const {target,type,callback,capture} of bindings)
      target.removeEventListener(type,callback,capture)
    bindings.length=0
  }
  return {on,dispose}
}
