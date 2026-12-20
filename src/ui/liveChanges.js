const names={vfx_editor:'Read project',vfx_search:'Search library',vfx_get:'Read effect',vfx_schema:'Read schema',
  vfx_validate:'Validate',vfx_edit:'Edit',vfx_compose:'Compose',vfx_export:'Export',vfx_preview:'Render preview',
  vfx_storyboard_render:'Render storyboard',vfx_capabilities:'Inspect studio',vfx_engines:'Check formats',
  vfx_library:'Read My FX',vfx_director:'Direct spell',vfx_gizmo:'Edit handles',vfx_variants:'Make variants',
  vfx_shader:'Generate shader',vfx_compare:'Visual diff',vfx_bevy_parity:'Bevy parity',vfx_profile:'Profile GPU',
  vfx_optimize:'Optimize',vfx_review:'Check frames',vfx_playback:'Playback',vfx_video:'Export MP4'}
export const toolLabel=name=>names[name]??'Live update'

// Only the project visible when Share was pressed can publish snapshots.
// Sharing is independent of subscribing to the local activity feed.
export function shareEditor(snapshot,changed,notify,endpoint){
  let client='',revision='',fingerprint='',lastSent='',lastTime=0,timer,sending=false,allowHandles=false
  const post=async(data,keepalive=false)=>{
    const response=await fetch(endpoint,{method:'POST',mode:'same-origin',redirect:'error',
      headers:{'X-Eteru-Studio':'editor','Content-Type':'application/json'},body:JSON.stringify(data),keepalive})
    if(!response.ok)throw Error(response.status===413?'Shared project exceeds 1 MiB':await response.text()||'Sharing unavailable')
  }
  function stop(){
    if(!client)return
    const id=client
    client=revision=fingerprint=lastSent=''
    allowHandles=false
    clearInterval(timer)
    post({client:id,stop:true},true).catch(()=>{})
    changed()
  }
  async function send(){
    if(!client||sending)return
    const id=client
    const current=snapshot()
    if(!current?.doc)return stop()
    const content=JSON.stringify([current.doc,current.selectedLayer,allowHandles])
    if(content!==fingerprint){fingerprint=content;revision=crypto.randomUUID()}
    const state=[revision,current.selectedLayer,current.playhead,current.playing].join('/')
    if(state===lastSent&&Date.now()-lastTime<4000)return
    sending=true
    try{
      await post({...current,revision,client:id,allowHandles})
      if(id===client){lastTime=Date.now();lastSent=state}
      else await post({client:id,stop:true})
    }catch(error){
      if(id===client){stop();notify?.(error.message)}
    }finally{sending=false}
  }
  function start(){
    if(client)return
    client=crypto.randomUUID()
    timer=setInterval(send,650)
    send()
    changed()
  }
  window.addEventListener('pagehide',stop)
  function dispose(){
    window.removeEventListener('pagehide',stop)
    stop()
  }
  return {start,stop,dispose,get active(){return !!client},get direct(){return allowHandles},
    toggleDirect(){
      if(!client)return
      allowHandles=!allowHandles
      revision=fingerprint=''
      send();changed()
    },
    matches(item){
      if(!item.revision)return true
      const current=snapshot()
      return item.revision===revision&&fingerprint===JSON.stringify([current?.doc,current?.selectedLayer,allowHandles])
    }}
}
