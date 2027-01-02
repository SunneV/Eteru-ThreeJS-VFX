import {spawn} from 'node:child_process'

// Call only after listen() succeeds. The destination is derived exclusively
// from the numeric port assigned by the operating system.
export function openLocal(port:number){
  const url='http://127.0.0.1:'+port+'/'
  console.log('Eteru VFX · '+url+' · Ctrl+C to stop')
  if(process.env.NO_OPEN)return
  const windows=process.platform==='win32'
  const command=windows?'cmd.exe':process.platform==='darwin'?'open':'xdg-open'
  const child=spawn(command,windows?['/d','/c','start','""',url]:[url],
    {windowsHide:true,windowsVerbatimArguments:windows,stdio:'ignore'})
  child.once('error',()=>console.warn('Open '+url+' in your browser.'))
  child.unref()
}
