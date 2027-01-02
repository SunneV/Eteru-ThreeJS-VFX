import {redraws} from '../catalog/authored.js'
import {versionOf,versionsOf,withVersion} from '../catalog/versions.js'
import {ensureKinds,kindsOf} from '../core/registry.js'
import {t} from '../i18n/runtime.js'
import {btn,pressed} from './editorButtons.js'
import {translatedHtml as th} from './dom.js'

const nameOf=v=>v===1?t('navigation.versionOriginal'):t('navigation.versionRedrawn',{number:v})

export const versionBarHtml=()=>`<div class="paper" id="versionBar" role="group" aria-label="${th('navigation.version')}" hidden>`+
  [0,...redraws].map((_,i)=>btn('version:'+(i+1),'V'+(i+1),nameOf(i+1),'',pressed(false))).join('')+'</div>'

// Switches an effect between its original and its redraws. An effect without
// a redraw has no bar, and only the versions it has get a button.
export function createVersionBar({hud,session,restart}){
  return {
    sync(){
      const bar=hud.querySelector('#versionBar')
      if(!bar)return
      const {state,currentDoc,creativeMode,combat}=session,own=versionsOf(state.id)
      const shown=own.length>1&&!currentDoc&&!creativeMode&&!combat
      if(bar.hidden===shown)bar.hidden=!shown
      document.body.classList.toggle('hasVersions',shown)
      if(!shown)return
      ;[...bar.children].forEach((button,i)=>{
        button.hidden=!own.includes(i+1)
        button.setAttribute('aria-pressed',versionOf(state)===i+1)
      })
    },
    actions:{
      async version({key}){
        const {state}=session,version=Number(key)
        if(version===versionOf(state)||!versionsOf(state.id).includes(version))return
        const next=withVersion(state,version)
        await ensureKinds([...kindsOf(next),'classic'])
        // Another effect may have opened while the version was loading.
        if(session.state===state)restart(next)
      }
    }
  }
}
