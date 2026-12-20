import {listeners} from '../engine/listeners.js'

// Each EventSource owns its callbacks. The browser handles reconnection for
// transient failures, while terminal failures and manual disconnect unbind it.
export function openLiveStream(url,{ready,receive,disconnected}){
  const source=new EventSource(url)
  const events=listeners()
  let closed=false
  function close(){
    if(closed)return
    closed=true
    events.dispose()
    source.onopen=source.onmessage=null
    source.close()
  }
  function message(event,type){
    if(!closed)receive(event.data,type)
  }
  source.onopen=()=>{if(!closed)ready()}
  source.onmessage=event=>message(event,'live')
  for(const type of ['live','hello','cooking','ready']){
    events.on(source,type,event=>message(event,type))
  }
  events.on(source,'error',event=>{
    if(closed)return
    if(event?.data){message(event,'error');return}
    const terminal=source.readyState===2
    if(terminal)close()
    disconnected(terminal)
  })
  return {close}
}
