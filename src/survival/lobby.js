import {HEROES,WEAPONS,playableStage} from './data.js'
import {RELICS} from './forge.js'
import {renderIcon as icon} from './icons.js'
import {clock,number} from './info.js'
import {button,caption,money,stat,unlock} from './markup.js'
import {bookButton} from './fieldGuide.js'
import {SPELLS,STARTER_SPELLS,canFindUltimate,ultimateHint} from './spellbook.js'
import {affordable} from './shop.js'

function heroList(save,id){
  return HEROES.map(h=>{
    const owned=save.owned.includes(h.id)
    const ready=!owned&&save.coins>=h.price
    const label=h.name+' · '+WEAPONS[h.startWeapon].name+(owned?'':' · '+h.price.toLocaleString('en-US')+' gold')
    return `<button class="svHero" style="--ink:${h.accent}" aria-label="${label}"
      aria-pressed="${h.id===id}" data-do="hero/${h.id}" title="${label}">
      <img alt="" src="${h.portrait}">
      ${owned?'<b>'+icon(h.startWeapon)+'</b>':money(h.price)}${ready?'<i aria-label="Available"></i>':''}</button>`
  }).join('')
}

function equipment(save){
  const relic=RELICS[save.relic]
  const spells=affordable(save,'spells')
  const known=(save.spells||STARTER_SPELLS).length
  const relics=affordable(save,'relics')
  const upgrades=['offense','defense','utility'].reduce((n,s)=>n+affordable(save,s),0)
  const ready=relics>0||save.relics.length>0
  const hint=save.relics.length?save.relics.length+' owned':relics?relics+' available':'Empty slot'
  function row(action,glyph,title,info,status,ink,active){
    return `<button data-do="${action}" class="svEquip" style="--ink:${ink}">
      <span class="svInset">${icon(glyph)}</span>
      <span><b>${title}</b><small>${info}</small></span>
      <em class="${active?'available':''}">${status}</em>${icon('next')}</button>`
  }
  return `<div class="svEquipment">
    <div><small class="svTag">Equipment</small>${money(save.coins)}</div>
    ${row('section/relics',relic?.icon||'relic',relic?.name||'Choose a relic',
      relic?'Equipped relic':'Starting gift',relic?'Change':hint,relic?.accent||'#c5a5ff',!relic&&ready)}
    ${row('section/spells','orb','Spells',known+' / '+Object.keys(SPELLS).length+' in pool',spells?spells+' available':'Browse','#a7b6ff',spells)}
    ${row('shop','forge','Forge','Permanent upgrades',upgrades?upgrades+' available':'Browse','#ffbc67',upgrades)}
  </div>`
}

function start(save,h){
  const owned=save.owned.includes(h.id)
  const note=owned?'All coins earned on defeat or victory are yours.':
    save.coins>=h.price?'Practice for 60 s or recruit permanently.':
    'Practice for 60 s · '+money(h.price-save.coins)+' more to recruit'
  return `<div class="svLaunch">
    <div class="svRunActions">${owned?button('start','Begin run <kbd>Enter</kbd>','svPrimary'):
      button('trial','Try for free')+unlock(save,h)}</div>
    <small class="svCostNote">${note}</small>
  </div>`
}

export function lobby(save,model){
  const h=model.hero,p=model.profiles[h.startWeapon],stage=playableStage(save.selectedStage)
  const basic=WEAPONS[h.startWeapon],stats=model.stats
  return `<div class="svHead">${bookButton(save)}${button('settings',icon('settings')+' Settings')}</div>
  <div class="svHome" style="--hero:${h.accent}">
    <section class="svRoster">
      <small class="svTag">Eteru</small>
      <h1>Survival</h1>
      <div class="svLine"></div>
      <section class="svTeam" aria-label="Choose a hero">
        <header><span>Heroes</span><span>${save.owned.length} / ${HEROES.length} unlocked</span></header>
        <div class="svPortraits">${heroList(save,h.id)}</div>
      </section>
      <h2>${h.name}</h2><strong>${h.title}</strong>
      ${caption(HEROES,h.id,'summary')}
      <div class="svFacts">${stat('Health',stats.maxHp)}${stat('Speed',number(stats.moveSpeed)+' m/s')}${stat('Damage',number(p.damage))}</div>
      <button class="svPrimaryWatch" data-do="watch" style="--ink:${basic.accent}" title="Preview primary attack">
        ${icon(h.startWeapon)}<span><b>${basic.name}</b>
        <small>${number(p.range)} m · Every ${number(p.cycle||p.cooldown)} s</small></span><em>${icon('play')} Preview</em>
      </button>
    </section>
    <section class="svLoadout">
      <header class="svChapter" style="--art:url('${stage.image}')">
        <small class="svTag">Chapter ${stage.chapter}</small>
        <h2>${stage.name}</h2>
        <p>Survive six waves and defeat the ${stage.bossName}.</p>
      </header>
      <div class="svBest">${stat(icon('time')+' Best time',clock(save.bestTime))}${stat(icon('kills')+' Best kills',save.bestKills)}</div>
      ${equipment(save)}
      <div class="svDropInfo" title="${ultimateHint(model)}">
        ${icon('ultima')}<span>${canFindUltimate(model)?'Find a <b>Rare ultimate</b> during the run.':'Unlock ultimates in <b>Forge · Spells</b>.'}</span>
      </div>
      ${start(save,h)}
    </section>
  </div>`
}
