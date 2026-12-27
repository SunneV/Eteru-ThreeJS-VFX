import {button,icon,label} from './instruments.js'
import {guide,resetCareerDialog,tutorial} from './manual.js'
import {result} from './debrief.js'
import {graphicsModes} from './quality.js'
import {translatedHtml} from '../ui/dom.js'

function graphics({graphics,save,graphicsPending}){
  const name=translatedHtml('common.quality')
  const active=graphics??save?.graphics??'auto'
  const choices=graphicsModes.map(value=>button('graphics',translatedHtml('common.'+value),
    {value,pressed:active===value})).join('')
  return `<div class="sf-detail" role="group" aria-label="${name}"><small>${name}</small>
    <div>${choices}</div>
    <small data-profile-hint ${graphicsPending?'':'hidden'}>${label('profileHint')}</small></div>`
}

function pause(state){
  return `<h2>${label('paused')}</h2>
    ${button('dismiss',icon('play')+label('resume'),{style:'sf-primary'})}
    ${button('manual',icon('help')+label('manual'))}
    ${graphics(state)}
    ${button('leave',label('retreat'))}`
}

export function popup(state){
  if(!state.dialog)return ''
  const views={manual:guide,tutorial,resetCareer:resetCareerDialog,pause,display:data=>graphics(data)+button('dismiss',label('dismiss'))+button('restart',icon('reset')+label('restart'),{style:'sf-new-game'}),result}
  const body=views[state.dialog](state)
  return `<div class="sf-cover" data-popup="${state.dialog}"><section class="sf-panel sf-modal" role="dialog" aria-modal="true">${body}</section></div>`
}
