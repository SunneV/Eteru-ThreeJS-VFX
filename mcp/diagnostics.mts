// stderr keeps the MCP stdout stream usable as newline-delimited JSON.
export function diagnostic(scope,write=line=>console.error(line)){
  return (...parts)=>{
    const text=parts.join(' ').replace(/[\x00-\x1f\x7f]+/g,' ').slice(0,800)
    write(new Date().toISOString()+' [Eteru VFX] ['+scope+'] '+text)
  }
}

// A broken Live file would otherwise print the same failure every 120 ms.
// Report the first failure and the recovery. Never include the file contents.
export function monitor(operation,log=diagnostic('Live')){
  let last
  return (error?)=>{
    const code=error?(error.code||error.name||'Error'):undefined
    if(code===last)return
    if(error)log(operation,'failed',code)
    else log(operation,'recovered')
    last=code
  }
}
