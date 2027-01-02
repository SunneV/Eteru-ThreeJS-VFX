// Browsers can deny the storage getter itself, even before getItem runs.
// Keep the editor usable in private windows and offline file previews.
function preferenceStore(scope){
  function read(key,fallback){
    try{
      return JSON.parse(globalThis[scope].getItem(key))??fallback
    }catch{
      return fallback
    }
  }
  function readSet(key){
    const value=read(key,null)
    return new Set(Array.isArray(value)?value:[])
  }
  function write(key,value){
    try{
      globalThis[scope].setItem(key,JSON.stringify(value))
      return true
    }catch{
      // The in-memory preference remains available for the current page.
      return false
    }
  }
  return {read,readSet,write}
}

export const preferences=preferenceStore('localStorage')
export const sessionPreferences=preferenceStore('sessionStorage')
