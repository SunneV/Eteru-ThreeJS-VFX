import {button,icon,label} from './instruments.js'
import {guide,resetCareerDialog,tutorial} from './manual.js'
import {result} from './debrief.js'
import {graphicsModes} from './quality.js'
import {musicLevel} from './campaign.js'
import {translatedHtml} from '../ui/dom.js'

function settings({graphics,save,graphicsPending}){
  const name=translatedHtml('common.quality')
  const active=graphics??save?.graphics??'auto'
  const level=Math.round(musicLevel(save?.music)*100)
  const choices=graphicsModes.map(value=>button('graphics',translatedHtml('common.'+value),
    {value,pressed:active===value})).join('')
  return `<div class="sf-detail" role="group" aria-label="${name}"><small>${name}</small>
    <div>${choices}</div>
    <small data-profile-hint ${graphicsPending?'':'hidden'}>${label('profileHint')}</small></div>
    <div class="sf-slider sf-music">
      <label for="sf-music"><svg class="sf-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 18V6l11-3v12M9 10l11-3M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0"/>
      </svg>${translatedHtml('survivalMenu.music')}</label>
      <input id="sf-music" type="range" min="0" max="100" step="1" value="${level}" data-sf-music
        style="--level:${level}%" aria-label="${translatedHtml('survivalMenu.musicVolume')}">
      <output for="sf-music" data-sf-music-value>${level}%</output>
    </div>`
}

function pause(state){
  return `<h2>${label('paused')}</h2>
    ${button('dismiss',icon('play')+label('resume'),{style:'sf-primary'})}
    ${button('manual',icon('help')+label('manual'))}
    ${settings(state)}
    ${button('leave',label('retreat'))}`
}

export function popup(state){
  if(!state.dialog)return ''
  const views={manual:guide,tutorial,resetCareer:resetCareerDialog,pause,display:data=>settings(data)+button('dismiss',label('dismiss'))+button('restart',icon('reset')+label('restart'),{style:'sf-new-game'}),result}
  const body=views[state.dialog](state)
  return `<div class="sf-cover" data-popup="${state.dialog}"><section class="sf-panel sf-modal" role="dialog" aria-modal="true">${body}</section></div>`
}
