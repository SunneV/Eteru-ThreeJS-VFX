import {escapeHtml as esc} from '../ui/dom.js'
import {renderIcon as icon} from './icons.js'
import {clock} from './info.js'
import {bookButton} from './fieldGuide.js'
import {indicators} from './controls.js'
import {SHRINE_SECONDS} from './shrine.js'
import {payout,RETREAT_COST} from './storage.js'

export {lobby} from './lobby.js'
import {button,heading,money,stat} from './markup.js'
export {shop} from './shop.js'

const resume=()=>button('resume','Continue','svPrimary')

export {rewardBadge,draft,previewDescription,giftSymbol} from './draft.js'

export function trophy(run){
  const {rewards,rollCount,bonusCoins}=run.modal
  return `<section class="svPanel">${heading('Elite defeated · '+rollCount+' gifts','Trophy claimed')}
    ${rewards.map(r=>`<p style="color:${r.accent}">${icon(r.icon)} ${esc(r.title)}</p>`).join('')}
    <p>${money(bonusCoins)}</p>${button('collect','Continue','svPrimary')}</section>`
}

function slider(id,label,level){
  const value=Math.round(level*100)
  return `<label class="svVolume"><span>${label}</span>
    <input type="range" min="0" max="100" step="1" value="${value}" data-${id} aria-label="${label} volume">
    <output>${value}%</output></label>`
}

export function settings(save,inGame,markers){
  const toggle=(id,title,enabled)=>button(id,title+' · '+(enabled?'On':'Off'))
  return `<section class="svPanel">${heading('Survival','Settings')}
    <div class="svMenu">${toggle('sound','Sound',save.sound)}
    ${slider('volume','Master',save.volume)}
    ${slider('music','Music',save.music)}
    ${toggle('shake','Camera shake',save.shake)}
    ${button('quality','Effects · '+save.quality)}
    ${inGame?indicators.map(([id,code,title])=>toggle('marker/'+id,code.slice(-1)+' · '+title,markers[id])).join(''):''}
    ${inGame?'':button('new','New Game · Reset progress','svDestructive')}
    ${button(inGame?'pause':'home','Back','svPrimary')}</div></section>`
}

export function newGame(save){
  return `<section class="svPanel" role="alertdialog" aria-modal="true" aria-label="Reset Survival progress">
    ${heading('Eteru Survival','Start a new game?')}
    <p>This will permanently erase your Survival progress and settings in this browser.</p>
    <div class="svFacts">${money(save.coins)}${stat('Runs',save.runsPlayed)}${stat('Heroes',save.owned.length)}
      ${stat('Relics',save.relics.length)}${stat('Best time',clock(save.bestTime))}</div>
    <p>All Forge upgrades, oaths and records will be cleared. You’ll start again as the Knight with 0 coins.</p>
    <div class="svMenu">${button('settings','Keep my progress','svPrimary')}
      ${button('reset','Erase progress and start over','svDestructive')}</div>
  </section>`
}

export function pause(run,save){
  const {penalty,net}=payout(run)
  return `<section class="svPanel">${heading('Wave '+run.waveIndex+' · '+clock(run.elapsed),'Paused')}
    <p>Move with WASD or the arrows. Hold the left mouse button or Shift to aim a dash. Release to move. Move the mouse to aim your primary attack. Extra spells seek targets automatically. Unlock spells with gold in the Forge. Earn a Rare ultimate from a gift or an elite’s seal, then press Space to cast.</p>
    <p>Press M for the map. Gold marks treasure, pink marks elites. Each shrine works once per run. Stay in its ring for ${SHRINE_SECONDS} s to recharge and heal 25% HP. At full health, block the next hit instead.</p>
    <div class="svMenu">${resume()}${button('stats','Your build · Tab')}${bookButton(save,run)}${button('settings','Settings')}
    ${run.practice?'':'<small>Leaving early costs '+RETREAT_COST+'% of this run’s coins (−'+penalty+').</small>'}
    ${button('retire',run.practice?'Leave practice':'Leave with '+money(net))}</div></section>`
}

export {buildScreen} from './buildScreen.js'

export {results,selectMetric,selectReport} from './results.js'
