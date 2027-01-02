import {formatNumber,label,t} from '../i18n/runtime.js'
import {giftTitle,waveTitle} from './words.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {renderIcon as icon} from './icons.js'
import {clock} from './info.js'
import {bookButton} from './fieldGuide.js'
import {indicators,markerTitle} from './controls.js'
import {SHRINE_SECONDS} from './shrine.js'
import {payout,RETREAT_COST} from './storage.js'

export {lobby} from './lobby.js'
export {welcome} from './welcome.js'
import {installHelp,turnButton} from './welcome.js'
import {button,heading,money,stat} from './markup.js'
export {shop} from './shop.js'

const resume=()=>button('resume',t('survival.continue'),'svPrimary')

export {rewardBadge,draft,previewDescription,giftSymbol} from './draft.js'

export function trophy(run){
  const {rewards,rollCount,bonusCoins}=run.modal
  return `<section class="svPanel">${heading(t('survivalGuide.trophyGifts',{count:rollCount},rollCount),t('survivalGuide.trophyTitle'))}
    ${rewards.map(r=>`<p style="color:${r.accent}">${icon(r.icon)} ${esc(giftTitle(r))}</p>`).join('')}
    <p>${money(bonusCoins)}</p>${button('collect',t('survival.continue'),'svPrimary')}</section>`
}

function slider(id,label,description,level){
  const value=Math.round(level*100)
  return `<label class="svVolume"><span>${label}</span>
    <input type="range" min="0" max="100" step="1" value="${value}" style="--pct:${value}%" data-${id} aria-label="${esc(description)}">
    <output>${value}%</output></label>`
}

export function settings(save,inGame,markers,touch?){
  const toggle=(id,title,enabled)=>button(id,title+' · '+(enabled?t('survivalMenu.on'):t('survivalMenu.off')))
  return `<section class="svPanel">${heading(t('survival.title'),t('survival.settings'))}
    <div class="svMenu">${toggle('sound',t('survivalMenu.sound'),save.sound)}
    ${slider('volume',t('survivalMenu.master'),t('survivalMenu.masterVolume'),save.volume)}
    ${slider('music',t('survivalMenu.music'),t('survivalMenu.musicVolume'),save.music)}
    ${toggle('shake',t('survivalMenu.shake'),save.shake)}
    ${button('quality',t('survivalMenu.effects',{quality:label('survivalMenu',save.quality)}))}
    ${button('fps',t('debug.fps')+' · '+t('survivalMenu.'+save.fps))}
    ${touch?.turns?turnButton(touch.upright):''}
    ${inGame?indicators.map(([id,code,title])=>toggle('marker/'+id,code.slice(-1)+' · '+markerTitle(title),markers[id])).join(''):''}
    ${inGame?'':button('new',t('survivalMenu.resetButton'),'svDestructive')}
    ${button(inGame?'pause':'home',t('survival.back'),'svPrimary')}</div>${touch?.install&&!inGame?installHelp():''}</section>`
}

export function newGame(save){
  return `<section class="svPanel" role="alertdialog" aria-modal="true" aria-label="${esc(t('survivalMenu.resetTitle'))}">
    ${heading('Eteru '+t('survival.title'),t('survivalMenu.confirmReset'))}
    <p>${t('survivalMenu.eraseWarning')}</p>
    <div class="svFacts">${money(save.coins)}${stat(t('survivalMenu.runs'),save.runsPlayed)}${stat(t('survivalForge.heroesLabel'),save.owned.length)}
      ${stat(t('survivalForge.relicsLabel'),save.relics.length)}${stat(t('survival.timeRecord'),clock(save.bestTime))}</div>
    <p>${t('survivalMenu.resetWarning')}</p>
    <div class="svMenu">${button('settings',t('survivalMenu.keepProgress'),'svPrimary')}
      ${button('reset',t('survivalMenu.resetConfirm'),'svDestructive')}</div>
  </section>`
}

export function pause(run,save,touch?){
  const {penalty,net}=payout(run)
  return `<section class="svPanel">${heading(waveTitle(run.waveIndex)+' · '+clock(run.elapsed),t('survival.gamePaused'))}
    ${touch?.on?'<p>'+t('survivalMenu.touchHelp',{seconds:SHRINE_SECONDS})+' '+t('survivalMenu.pinchHelp')+'</p>':
      '<p>'+t('survivalMenu.controls')+'</p><p>'+t('survivalMenu.mapHelp',{seconds:SHRINE_SECONDS})+'</p>'}
    <div class="svMenu">${resume()}${button('stats',t('survival.yourBuild')+(touch?.on?'':' · Tab'))}${bookButton(save,run)}${button('settings',t('survival.settings'))}
    ${run.practice?'':'<small>'+t('survivalMenu.retreatCost',{percent:RETREAT_COST,penalty:formatNumber(penalty)})+'</small>'}
    ${button('retire',run.practice?t('survivalMenu.leavePractice'):t('survivalMenu.leaveWith',{amount:money(net)}))}</div></section>`
}

export {buildScreen} from './buildScreen.js'

export {results,selectMetric,selectReport} from './results.js'
