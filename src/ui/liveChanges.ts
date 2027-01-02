import {t} from '../i18n/runtime.js'

const names={
  vfx_editor:'liveTools.editor',
  vfx_search:'liveTools.search',
  vfx_get:'liveTools.get',
  vfx_schema:'liveTools.schema',
  vfx_validate:'liveTools.validate',
  vfx_edit:'liveTools.edit',
  vfx_compose:'liveTools.compose',
  vfx_export:'liveTools.export',
  vfx_preview:'liveTools.preview',
  vfx_storyboard_render:'liveTools.storyboardRender',
  vfx_capabilities:'liveTools.capabilities',
  vfx_engines:'liveTools.engines',
  vfx_library:'liveTools.library',
  vfx_ratings:'liveTools.ratings',
  vfx_director:'liveTools.director',
  vfx_gizmo:'liveTools.gizmo',
  vfx_variants:'liveTools.variants',
  vfx_shader:'liveTools.shader',
  vfx_compare:'liveTools.compare',
  vfx_bevy_parity:'liveTools.bevyParity',
  vfx_profile:'liveTools.profile',
  vfx_optimize:'liveTools.optimize',
  vfx_review:'liveTools.review',
  vfx_playback:'liveTools.playback',
  vfx_video:'liveTools.video'
}
export const toolLabel=name=>t(Object.hasOwn(names,name)?names[name]:'liveTools.update')

// Only the project visible when Share was pressed can publish snapshots.
// Sharing is independent of subscribing to the local activity feed.
export function shareEditor(snapshot,changed,notify,endpoint){
  let client='',revision='',fingerprint='',lastSent='',lastTime=0,timer,sending=false,allowHandles=false
  const post=async(data,keepalive=false)=>{
    const response=await fetch(endpoint,{method:'POST',mode:'same-origin',redirect:'error',
      headers:{'X-Eteru-Studio':'editor','Content-Type':'application/json'},body:JSON.stringify(data),keepalive})
    if(!response.ok)throw Error(response.status===413?t('live.oversize'):await response.text()||t('live.unavailable'))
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
