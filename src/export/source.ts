// In development the local server creates these assets on demand. The HTML
// builder replaces this module with embedded bytes and needs no URL at runtime.
async function asset(name){
  const response=await fetch(new URL('../../__eteru_vfx/'+name,import.meta.url),{cache:'no-store'})
  if(!response.ok)throw Error('Run npm run dev or open dist/index.html.')
  return response
}
export async function sourceArchive(){
  return new Uint8Array(await (await asset('source.zip')).arrayBuffer())
}
export async function moduleTemplate(kinds){
  const q=Array.isArray(kinds)&&kinds.length?'?kinds='+encodeURIComponent([...new Set(kinds)].sort().join(',')):''
  return (await asset('effect.mjs'+q)).text()
}
