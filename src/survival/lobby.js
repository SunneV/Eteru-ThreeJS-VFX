import {languageSlot} from '../ui/languageMenu.js'
import {guideButton} from '../ui/workspaceNav.js'
import {formatNumber,t} from '../i18n/runtime.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {forgeName,gold,heroText,metres,seconds,skillText,speed,worldName} from './words.js'
import {HEROES,WEAPONS,playableStage} from './data.js'
import {RELICS} from './forge.js'
import {renderIcon as icon} from './icons.js'
import {clock,number} from './info.js'
import {button,caption,money,stat,unlock} from './markup.js'
import {bookButton} from './fieldGuide.js'
import {SPELLS,STARTER_SPELLS,canFindUltimate,ultimateHint} from './spellbook.js'
import {affordable} from './shop.js'

const startingWeapons=HEROES.map(hero=>WEAPONS[hero.startWeapon])

function heroList(save,id){
  return HEROES.map(h=>{
    const owned=save.owned.includes(h.id)
    const ready=!owned&&save.coins>=h.price
    const label=esc(heroText(h.name)+' · '+skillText(WEAPONS[h.startWeapon].name)+(owned?'':' · '+gold(formatNumber(h.price))))
    return `<button class="svHero" style="--ink:${h.accent}" aria-label="${label}"
      aria-pressed="${h.id===id}" data-do="hero/${h.id}" title="${label}">
      <img alt="" src="${h.portrait}">
      ${owned?'<b>'+icon(h.startWeapon)+'</b>':money(h.price)}${ready?'<i aria-label="'+esc(t('survival.available'))+'"></i>':''}</button>`
  }).join('')
}

function equipment(save){
  const relic=RELICS[save.relic]
  const spells=affordable(save,'spells')
  const known=(save.spells||STARTER_SPELLS).length
  const relics=affordable(save,'relics')
  const upgrades=['offense','defense','utility'].reduce((n,s)=>n+affordable(save,s),0)
  const ready=relics>0||save.relics.length>0
  const count=n=>t('survival.availableCount',{count:n})
  const hint=save.relics.length?t('survivalMenu.ownedCount',{count:save.relics.length}):relics?count(relics):t('survivalMenu.emptySlot')
  function row(action,glyph,title,info,status,ink,active){
    return `<button data-do="${action}" class="svEquip" style="--ink:${ink}">
      <span class="svInset">${icon(glyph)}</span>
      <span><b>${title}</b><small>${info}</small></span>
      <em class="${active?'available':''}">${status}</em>${icon('next')}</button>`
  }
  return `<div class="svEquipment">
    <div><small class="svTag">${t('survivalMenu.equipment')}</small>${money(save.coins)}</div>
    ${row('section/relics',relic?.icon||'relic',relic?forgeName(relic.name):t('survival.chooseRelic'),
      relic?t('survivalMenu.equippedRelic'):t('survival.starterGift'),relic?t('survivalMenu.change'):hint,relic?.accent||'#c5a5ff',!relic&&ready)}
    ${row('section/spells','orb',t('survivalForge.spellsLabel'),t('survivalMenu.spellCount',{count:known,total:Object.keys(SPELLS).length}),spells?count(spells):t('survivalMenu.browse'),'#a7b6ff',spells)}
    ${row('shop','forge',t('survival.forge'),t('survivalMenu.permanentUpgrades'),upgrades?count(upgrades):t('survivalMenu.browse'),'#ffbc67',upgrades)}
  </div>`
}

function start(save,h){
  const owned=save.owned.includes(h.id)
  const note=owned?t('survivalMenu.keepCoins'):
    save.coins>=h.price?t('survivalMenu.practiceOrRecruit'):
    t('survivalMenu.shortRecruit',{price:money(h.price-save.coins)})
  return `<div class="svLaunch">
    <div class="svRunActions">${owned?button('start',t('survivalMenu.begin')+' <kbd>Enter</kbd>','svPrimary'):
      button('trial',t('survival.tryFree'))+unlock(save,h)}</div>
    <small class="svCostNote">${note}</small>
  </div>`
}

export function lobby(save,model){
  const h=model.hero,p=model.profiles[h.startWeapon],stage=playableStage(save.selectedStage)
  const basic=WEAPONS[h.startWeapon],stats=model.stats
  return `<div class="svHead">${bookButton(save)}${button('settings',icon('settings')+' '+t('survival.settings'))}${guideButton()}${languageSlot}</div>
  <div class="svHome" style="--hero:${h.accent}">
    <section class="svRoster">
      <small class="svTag">Eteru</small>
      <h1>${t('survival.title')}</h1>
      <div class="svLine"></div>
      <section class="svTeam" aria-label="${esc(t('survivalMenu.chooseHero'))}">
        <header><span>${t('survivalForge.heroesLabel')}</span><span>${t('survivalMenu.unlockedCount',{count:save.owned.length,total:HEROES.length})}</span></header>
        <div class="svPortraits">${heroList(save,h.id)}</div>
      </section>
      ${caption(HEROES,h.id,'name',heroText,'h2')}<strong>${heroText(h.title)}</strong>
      ${caption(HEROES,h.id,'summary',heroText)}
      <div class="svFacts">${stat(t('survivalStats.health'),stats.maxHp)}${stat(t('survivalStats.speed'),speed(number(stats.moveSpeed)))}${stat(t('survivalStats.damage'),number(p.damage))}</div>
      <button class="svPrimaryWatch" data-do="watch" style="--ink:${basic.accent}" title="${esc(t('survivalMenu.primaryPreview'))}">
        ${icon(h.startWeapon)}<span>${caption(startingWeapons,basic.id,'name',skillText,'b')}
        <small>${t('survivalMenu.attackRate',{range:metres(number(p.range)),interval:seconds(number(p.cycle||p.cooldown))})}</small></span><em>${icon('play')} ${t('survival.preview')}</em>
      </button>
    </section>
    <section class="svLoadout">
      <header class="svChapter" style="--art:url('${stage.image}')">
        <small class="svTag">${t('survival.chapter',{number:stage.chapter})}</small>
        <h2>${worldName(stage.name)}</h2>
        <p>${t('survivalMenu.mission',{boss:worldName(stage.bossName)})}</p>
      </header>
      <div class="svBest">${stat(icon('time')+' '+t('survival.timeRecord'),clock(save.bestTime))}${stat(icon('kills')+' '+t('survival.killRecord'),formatNumber(save.bestKills))}</div>
      ${equipment(save)}
      <div class="svDropInfo" title="${esc(ultimateHint(model))}">
        ${icon('ultima')}<span>${canFindUltimate(model)?t('survivalMenu.findRare',{ultimate:'<b>'+t('survival.rareUltimate')+'</b>'}):
          t('survivalMenu.enrol',{shop:'<b>'+t('survival.forge')+' · '+t('survivalForge.spellsLabel')+'</b>'})}</span>
      </div>
      ${start(save,h)}
    </section>
  </div>`
}
