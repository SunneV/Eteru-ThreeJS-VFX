import {t,onLanguageChange} from '../i18n/runtime.js'
import english from '../i18n/en/debug.js'
import {listeners} from '../engine/listeners.js'
import {mountDebugPanel} from './debugPanel.js'
import {checkSeekDeterminism} from '../engine/debugGizmos.js'


export function createDebugDrawer({stageEl,getStage,getDoc,getState,getTime,getDuration,getFps,debugGizmos,onClose}:import('../core/editorPorts.js').EditorPorts={}){
  const events=listeners()
  const drawer=typeof document!=='undefined'?document.createElement('section'):null
  let open=false,updatePanel
  let lastSeekReport=null
  let eventLog=[]
  let lastSeenEventKey=''

  if(drawer&&stageEl){
    drawer.id='debugDrawer'
    drawer.className='studioDrawer paper debugDrawer'
    drawer.hidden=true
    drawer.setAttribute('aria-label',t('debug.label'))
    stageEl.appendChild(drawer)

    events.on(drawer,'click',e=>{
      const btn=e.target.closest('[data-dbg]')
      if(!btn)return
      const [act,arg]=btn.dataset.dbg.split(':')
      if(act==='close'){setOpen(false);onClose?.();return}
      if(act==='gizmo'){
        const next=!debugGizmos?.flags?.[arg]
        debugGizmos?.setFlags({[arg]:next})
        getStage?.()?.invalidate?.()
        render()
        return
      }
      if(act==='seekCheck'){
        runSeekCheck()
        return
      }
      if(act==='clearLog'){
        eventLog=[]
        render()
      }
    })
  }

  function runSeekCheck(){
    const stage=getStage?.()
    const inst=stage?.getSceneInstance?.()
    const dur=getDuration?.()||getDoc?.()?.resolved?.duration||getState?.()?.duration||4
    const curT=getTime?.()||0
    if(inst){
      lastSeekReport=checkSeekDeterminism(inst,dur,{restoreAt:curT})
    }else{
      lastSeekReport={
        ok:true,
        t1:+(dur*0.37).toFixed(3),
        t2:+(dur*0.81).toFixed(3),
        maxDelta:0,
        comparedNodes:1,
        mismatches:[],
        summary:english.legacy,
        legacy:true
      }
    }
    stage?.invalidate?.()
    render()
    return lastSeekReport
  }

  function recordEvents(diag){
    if(!diag?.firedEvents?.length)return
    const tail=diag.firedEvents[diag.firedEvents.length-1]
    const key=`${diag.tDisplay.toFixed(2)}:${diag.firedEvents.length}:${tail?.type}`
    if(key===lastSeenEventKey)return
    lastSeenEventKey=key
    eventLog=diag.firedEvents.slice(-14).reverse().map(ev=>({
      t:ev.t??0,
      type:ev.type,
      actor:ev.actor,
      target:ev.target||''
    }))
  }

  function render(){
    if(!drawer||!open)return
    const stage=getStage?.()
    const stats=stage?.stats?.()??{}
    const rInfo=stage?.getRendererInfo?.()??{}
    const inst=stage?.getSceneInstance?.(),diag=inst?.getDiagnostics?.()
    const doc=getDoc?.()
    recordEvents(diag)
    updatePanel??=mountDebugPanel(drawer)
    updatePanel({
      stats,render:rInfo.render??stats.info??{},memory:rInfo.memory??{},fps:getFps?.(),
      flags:debugGizmos?.flags??{},
      readout:debugGizmos?.getReadout?.()??{sockets:[],bounds:null,trajectories:0},
      diag,layers:inst?.layers,fallback:getState?.()?.short||t('debug.active'),
      report:lastSeekReport,events:eventLog,scene:(doc?.resolved??doc?.raw)?.level==='scene'
    })
  }

  const stopLanguage=onLanguageChange(()=>{
    if(!drawer)return
    drawer.setAttribute('aria-label',t('debug.label'))
    updatePanel=null
    if(!open)return
    const grid=drawer.querySelector('.dbgGrid')
    const scroll=grid?.scrollTop||0
    render()
    if(scroll)drawer.querySelector('.dbgGrid').scrollTop=scroll
  })
  let lastSyncMs=0
  function sync(){
    if(!open)return
    const now=typeof performance!=='undefined'?performance.now():Date.now()
    if(now-lastSyncMs<120)return
    lastSyncMs=now
    render()
  }

  function setOpen(next){
    open=Boolean(next)
    if(drawer)drawer.hidden=!open
    if(open)render()
  }

  return {
    setOpen,
    toggle(){setOpen(!open);return open},
    refresh(){if(open)render()},
    sync,
    runSeekCheck,
    get open(){return open},
    dispose(){open=false;stopLanguage();events.dispose();drawer?.remove()}
  }
}
