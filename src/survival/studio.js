// Lazy-loaded Eteru Survival workspace shell:
// One-click Hero Select -> Survival Menu (0 coins + Stage) -> One-click Stage Select (Graveyard) -> Live 3D Run.
import {listeners} from '../engine/listeners.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {workspaceNav} from '../ui/workspaceNav.js'
import {CHEST_TYPES,HEROES,MAX_PASSIVE_SLOTS,MAX_WEAPON_SLOTS,PASSIVES,SLASH_UPGRADES,STAGES,WEAPONS,getHero,getStage} from './data.js'
import {STAT_META} from './stats.js'
import {renderIcon} from './icons.js'
import {addSurvivalCoins,loadSurvivalSave,recordRunStats,saveSurvivalSave} from './storage.js'
import {createSurvivalEngine} from './engine.js'

const fmtTime=sec=>{
  const s=Math.max(0,Math.floor(sec||0))
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
}

export function startSurvival({stageEl,toast,onClose}){
  let disposed=false
  let screen='heroSelect' // 'heroSelect' | 'menu' | 'stageSelect' | 'playing'
  let save=loadSurvivalSave()
  let selectedHeroId=save.selectedHero||'knight'
  let selectedStageId=save.selectedStage||'graveyard'
  let statsOpen=false
  let activeModal=null
  let bannerTimer=0
  let lastNow=0
  let hudTick=0
  let engine=null

  const events=listeners()
  const root=document.createElement('section')
  root.id='survivalStudio'
  root.setAttribute('aria-label','Eteru Survival')
  root.innerHTML=`
    <canvas class="svCanvas" aria-label="Eteru Survival 3D arena"></canvas>
    <div class="svTopNav">${workspaceNav('survival')}</div>
    <div class="svScreen"></div>
    <div class="svHud" hidden>
      <div class="svHudTop">
        <div class="svLoadout">
          <div class="svSlotRow" data-sv="weapons"></div>
          <div class="svSlotRow svPassiveRow" data-sv="passives"></div>
          <button type="button" class="svChipBtn" data-sv-act="toggleStats" aria-pressed="false">Stats [Tab]</button>
          <div class="svMarkerToggles" role="group" aria-label="Ground marker toggles">
            <button type="button" class="svMarkerBtn isDanger isOn" data-sv-marker="danger" aria-pressed="true" title="Toggle Red Enemy Markers [1]"><i></i>1 Danger</button>
            <button type="button" class="svMarkerBtn isHeal isOn" data-sv-marker="heal" aria-pressed="true" title="Toggle Green Heal Markers [2]"><i></i>2 Heal</button>
            <button type="button" class="svMarkerBtn isPlayer isOn" data-sv-marker="player" aria-pressed="true" title="Toggle Player Ground Indicators [3]"><i></i>3 Player</button>
          </div>
        </div>
        <div class="svCenterTop">
          <div class="svWavePill">
            <strong data-sv="stageName">Graveyard</strong>
            <span data-sv="wave">Wave 1</span>
            <time data-sv="timer">00:00</time>
          </div>
          <div class="svBossBar" data-sv="bossWrap" hidden>
            <div class="svBossLabel"><span data-sv="bossName"></span><span data-sv="bossHpText"></span></div>
            <div class="svBarTrack"><i data-sv="bossFill"></i></div>
          </div>
          <div class="svBanner" data-sv="banner" hidden></div>
        </div>
        <div class="svRightTop">
          <div class="svCounter"><span class="svIconTint">${renderIcon('kills','svSvgMini')}</span><b data-sv="kills">0</b></div>
          <div class="svCounter svCoinCounter"><span class="svIconTint">${renderIcon('coins','svSvgMini')}</span><b data-sv="coins">0</b></div>
          <div class="svPerf" data-sv="perf">60 FPS · 0 DC · 19m</div>
          <button type="button" class="svIconBtn" data-sv-act="pause" title="Pause (Esc)">⏸</button>
          <button type="button" class="svIconBtn" data-sv-act="exitMenu" title="Return to Menu">Menu</button>
        </div>
      </div>

      <aside class="svStatsDrawer" data-sv="statsDrawer" hidden>
        <header>
          <strong>Character Stats</strong>
          <button type="button" class="svIconBtn" data-sv-act="toggleStats">✕</button>
        </header>
        <div class="svStatsBody" data-sv="statsBody"></div>
      </aside>

      <div class="svIndicators" data-sv="indicators"></div>
      <div class="svWorldLabels" data-sv="worldLabels"></div>
      <div class="svFloaters" data-sv="floaters"></div>

      <div class="svBottomStack">
        <div class="svVitalWrap">
          <div class="svHpBar">
            <i data-sv="hpFill"></i>
            <span data-sv="hpText">10 / 10</span>
          </div>
          <div class="svXpRow">
            <span class="svLvBadge" data-sv="level">LV 1</span>
            <div class="svXpBar"><i data-sv="xpFill"></i></div>
          </div>
        </div>
        <div class="svSkills">
          <div class="svSkill svSkillAuto">
            <small>AUTO</small>
            <b>${renderIcon('slash','svSvgSkill')} Eteru Slash</b>
            <span data-sv="slashLv">60° · 3.6m · ×1</span>
          </div>
          <div class="svSkill" data-sv="dashSlot">
            <small>LMB</small>
            <b>${renderIcon('dash','svSvgSkill')} Dash</b>
            <span class="svDots" data-sv="dashDots">●</span>
          </div>
          <div class="svSkill isLocked" data-sv="parrySlot">
            <small>RMB</small>
            <b>${renderIcon('shield_parry','svSvgSkill')} Shield</b>
            <span data-sv="parryState">Locked</span>
          </div>
          <div class="svSkill isLocked" data-sv="ultimaSlot">
            <small>SPACE</small>
            <b>${renderIcon('ultima','svSvgSkill')} Ultima</b>
            <span data-sv="ultimaState">Find Seal</span>
          </div>
        </div>
        <div class="svKeyHint">WASD move · Cursor aims · LMB dash · RMB shield · Space ultima · 1/2/3 markers · Tab stats</div>
      </div>
    </div>
    <div class="svModalHost" hidden></div>
  `
  stageEl.append(root)
  document.body.classList.add('survivalActive')

  const canvas=root.querySelector('.svCanvas')
  const topNav=root.querySelector('.svTopNav')
  const screenEl=root.querySelector('.svScreen')
  const hudEl=root.querySelector('.svHud')
  const modalHost=root.querySelector('.svModalHost')
  const el=name=>root.querySelector('[data-sv="'+name+'"]')

  function showBanner(msg){
    bannerTimer=3.4
    const node=el('banner')
    if(node){
      node.textContent=msg
      node.hidden=false
    }
  }

  function persistRunCoins(summary){
    const earned=Math.max(0,Math.floor(summary?.runCoins||0))
    if(earned>0)save=addSurvivalCoins(earned)
    save=recordRunStats({time:summary?.time||0,kills:summary?.kills||0,level:summary?.level||1})
    return save
  }

  function ensureEngine(){
    if(engine)return engine
    engine=createSurvivalEngine({
      canvas,
      onEvent:showBanner,
      onModal(payload){
        activeModal=payload
        renderModal()
      },
      onGameOver(summary){
        const updated=persistRunCoins(summary)
        activeModal={
          modalType:'gameover',
          title:summary.bossDefeated?'Glorious Victory!':'Fallen in the Graveyard',
          summary,
          bankCoins:updated.coins
        }
        renderModal()
      }
    })
    return engine
  }

  function renderHeroSelect(){
    const cards=HEROES.map(h=>{
      const active=h.unlocked&&h.id===selectedHeroId
      const statsPreview=h.baseStats?`
        <div class="svMiniStats">
          <span>HP <b>${h.baseStats.maxHp}</b></span>
          <span>Speed <b>${h.baseStats.moveSpeed.toFixed(1)}</b></span>
          <span>Attack <b>${Math.round(h.baseStats.attackSpeed*100)}%</b></span>
          <span>Luck <b>${Math.round(h.baseStats.luck*100)}%</b></span>
          <span>Dash <b>${'●'.repeat(h.baseStats.dashCharges)}</b></span>
        </div>`:''
      const tags=h.tags?`<div class="svTagRow">${h.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''
      const cta=h.unlocked?'<span class="svCardCta">Click to Select →</span>':''
      return `
        <article class="svCard ${active?'isSelected':''} ${h.unlocked?'':'isLocked'}" data-sv-hero="${esc(h.id)}">
          <div class="svCardMedia">
            <img src="${esc(h.portrait)}" alt="${esc(h.name)}">
            ${h.unlocked?'<span class="svBadge">Unlocked</span>':'<span class="svBadge isSoon">Coming Soon</span>'}
          </div>
          <div class="svCardBody">
            <h3>${esc(h.name)}</h3>
            <small>${esc(h.title)} · ${esc(h.weaponName)}</small>
            <p>${esc(h.summary)}</p>
            ${tags}
            ${statsPreview}
            ${cta}
          </div>
        </article>`
    }).join('')

    screenEl.innerHTML=`
      <div class="svPanel">
        <div class="svHeader">
          <span class="svKicker">Step 1 / 3 · Eteru Survival</span>
          <h1>Select Character</h1>
          <p>Click a character tile to enter the Survival Menu. Knight starts with auto-Slash and basic Dash only (no starting shield).</p>
        </div>
        <div class="svHeroGrid">${cards}</div>
        <div class="svActions">
          <button type="button" class="svBtn svBtnGhost" data-sv-act="backStudio">← Back to Studio</button>
        </div>
      </div>`
  }

  function renderMenu(){
    save=loadSurvivalSave()
    const hero=getHero(selectedHeroId)
    screenEl.innerHTML=`
      <div class="svPanel svMenuPanel">
        <div class="svMenuTop">
          <div class="svHeroChip">
            <img src="${esc(hero.portrait)}" alt="${esc(hero.name)}">
            <div>
              <small>Selected Character</small>
              <strong>${esc(hero.name)} · ${esc(hero.weaponName)}</strong>
            </div>
            <button type="button" class="svChipBtn" data-sv-act="goHeroSelect">Change</button>
          </div>
          <div class="svWallet">
            <span>🪙</span>
            <div>
              <small>Persistent Coins</small>
              <strong data-sv="walletCoins">${save.coins} ${save.coins===1?'coin':'coins'}</strong>
            </div>
          </div>
        </div>

        <div class="svHeader">
          <span class="svKicker">Step 2 / 3 · Survival Menu</span>
          <h1>Eteru Survival</h1>
          <p>Every run drops 2 pickup categories: <b>persistent coins</b> (kept in this wallet) and <b>current-run drops</b> (XP gems, healing flasks, magnets, Ultima Seal).</p>
        </div>

        <div class="svMenuGrid">
          <button type="button" class="svMenuCard isActive" data-sv-act="openStages">
            <img src="./assets/stills/survival/stage-graveyard.png" alt="Graveyard">
            <div class="svMenuCardBody">
              <span class="svBadge">Available Stage</span>
              <h2>Stage · Graveyard</h2>
              <p>Enter the Dusk Soul Meadow. Wave 1 opens with the weakest enemies (Mist Bat and Ash Zombie).</p>
              <span class="svMenuCta">Select Stage →</span>
            </div>
          </button>
          <div class="svMenuCard isLockedCard">
            <div class="svLockGlyph">⚒</div>
            <div class="svMenuCardBody">
              <span class="svBadge isSoon">Coming Soon</span>
              <h3>Upgrade Forge</h3>
              <p>Permanent stat upgrades unlocked with earned coins.</p>
            </div>
          </div>
          <div class="svMenuCard isLockedCard">
            <div class="svLockGlyph">📖</div>
            <div class="svMenuCardBody">
              <span class="svBadge isSoon">Coming Soon</span>
              <h3>Bestiary</h3>
              <p>Catalog of enemies, elites, bosses and weapons.</p>
            </div>
          </div>
        </div>

        <div class="svBestRow">
          <span>Best Time: <b>${fmtTime(save.bestTime)}</b></span>
          <span>Best Kills: <b>${save.bestKills}</b></span>
          <span>Highest Level: <b>LV ${save.bestLevel}</b></span>
          <span>Runs Played: <b>${save.runsPlayed}</b></span>
        </div>
      </div>`
  }

  function renderStageSelect(){
    const cards=STAGES.map(s=>{
      const active=s.unlocked&&s.id===selectedStageId
      const cta=s.unlocked?'<span class="svCardCta">Click to Play →</span>':''
      return `
        <article class="svStageCard ${active?'isSelected':''} ${s.unlocked?'':'isLocked'}" data-sv-stage="${esc(s.id)}">
          <div class="svStageMedia">
            <img src="${esc(s.image)}" alt="${esc(s.name)}">
            ${s.unlocked?'<span class="svBadge">Stage 1</span>':'<span class="svBadge isSoon">Coming Soon</span>'}
          </div>
          <div class="svCardBody">
            <h3>${esc(s.name)}</h3>
            <small>${esc(s.subtitle)}</small>
            <p>${esc(s.summary)}</p>
            ${s.unlocked?`
              <div class="svTagRow">
                <span>Wave 1: ${esc(s.wave1Preview.join(' · '))}</span>
                <span>Boss: ${esc(s.bossName)}</span>
              </div>
              <div class="svChestLegend">
                <span>🛡 ${esc(CHEST_TYPES.barrier.name)}</span>
                <span>🪙 ${esc(CHEST_TYPES.gold.name)}</span>
                <span>👑 ${esc(CHEST_TYPES.elite.name)}</span>
              </div>`:''}
            ${cta}
          </div>
        </article>`
    }).join('')

    screenEl.innerHTML=`
      <div class="svPanel">
        <div class="svHeader">
          <span class="svKicker">Step 3 / 3 · Stage Select</span>
          <h1>Select Stage</h1>
          <p>Click <b>Graveyard</b> to jump straight into the clean Combat Studio grid &amp; reactive fluid mist arena.</p>
        </div>
        <div class="svStageGrid">${cards}</div>
        <div class="svActions">
          <button type="button" class="svBtn svBtnGhost" data-sv-act="backMenu">← Back to Menu</button>
        </div>
      </div>`
  }

  function showScreen(next){
    screen=next
    activeModal=null
    statsOpen=false
    renderModal()
    const inGame=next==='playing'
    topNav.hidden=inGame
    screenEl.hidden=inGame
    hudEl.hidden=!inGame
    if(next==='heroSelect'){clearOverlayPools();renderHeroSelect()}
    else if(next==='menu'){clearOverlayPools();renderMenu()}
    else if(next==='stageSelect'){clearOverlayPools();renderStageSelect()}
    else if(inGame){
      clearOverlayPools()
      const eng=ensureEngine()
      eng.resize()
      eng.startRun(selectedHeroId)
      const st=getStage(selectedStageId)
      el('stageName').textContent=st.name
      updateHud(eng.getHudState())
      updateWorldOverlays(eng.getOverlayState())
    }
  }

  function renderModal(){
    if(!activeModal){
      modalHost.hidden=true
      modalHost.innerHTML=''
      return
    }
    modalHost.hidden=false
    if(activeModal.modalType==='levelup'||activeModal.modalType==='gold_chest'){
      const cards=activeModal.choices.map((c,i)=>`
        <button type="button" class="svChoice rarity-${esc(c.rarity||'common')}" data-sv-choice="${i}" style="--choice-accent:${esc(c.accent||'#ffd86b')}">
          <span class="svChoiceBadge">${esc(c.badge||c.rarity||'')}</span>
          <div class="svChoiceIcon">${renderIcon(c.upgradeId||c.id||c.optionType,'svSvgCard')}</div>
          <h3>${esc(c.title)}</h3>
          <p>${esc(c.subtitle)}</p>
        </button>`).join('')
      modalHost.innerHTML=`
        <div class="svModal">
          <h2>${esc(activeModal.title)}</h2>
          <p class="svModalSub">${esc(activeModal.subtitle||'')}</p>
          <div class="svChoiceGrid">${cards}</div>
        </div>`
    }else if(activeModal.modalType==='elite_chest'){
      const rows=(activeModal.rewards||[]).map(r=>`
        <div class="svRewardRow">
          <span>${renderIcon(r.upgradeId||r.id||r.optionType,'svSvgSlot')}</span>
          <div><b>${esc(r.title)}</b><small>${esc(r.subtitle)}</small></div>
        </div>`).join('')
      modalHost.innerHTML=`
        <div class="svModal svModalTreasure">
          <h2>${esc(activeModal.title)}</h2>
          <p class="svModalSub">${esc(activeModal.subtitle)}</p>
          <div class="svRewardList">${rows}</div>
          <button type="button" class="svBtn svBtnPrimary" data-sv-act="closeModal">Claim & Continue</button>
        </div>`
    }else if(activeModal.modalType==='pause'){
      modalHost.innerHTML=`
        <div class="svModal svModalCompact">
          <h2>Paused</h2>
          <p class="svModalSub">Coins earned in this run are saved when returning to Menu.</p>
          <div class="svModalBtns">
            <button type="button" class="svBtn svBtnPrimary" data-sv-act="resume">Resume</button>
            <button type="button" class="svBtn svBtnGhost" data-sv-act="restartRun">New Run</button>
            <button type="button" class="svBtn svBtnGhost" data-sv-act="exitMenu">Return to Menu</button>
          </div>
        </div>`
    }else if(activeModal.modalType==='gameover'){
      const s=activeModal.summary
      modalHost.innerHTML=`
        <div class="svModal svModalCompact">
          <h2>${esc(activeModal.title)}</h2>
          <div class="svSummaryGrid">
            <div><small>Time</small><b>${fmtTime(s.time)}</b></div>
            <div><small>Kills</small><b>${s.kills}</b></div>
            <div><small>Level</small><b>LV ${s.level}</b></div>
            <div><small>Coins Earned</small><b>+${s.runCoins} 🪙</b></div>
          </div>
          <p class="svModalSub">Menu Wallet: <b>${activeModal.bankCoins} ${activeModal.bankCoins===1?'coin':'coins'}</b></p>
          <div class="svModalBtns">
            <button type="button" class="svBtn svBtnPrimary" data-sv-act="restartRun">Play Again</button>
            <button type="button" class="svBtn svBtnGhost" data-sv-act="backToMenuFromEnd">Return to Menu</button>
          </div>
        </div>`
    }
  }

  function renderStatsDrawer(stats,slashProfile,shieldProfile,garlicProfile,magicArrowCount){
    const body=el('statsBody')
    if(!body)return
    let slashHtml=''
    if(slashProfile){
      const traitBadges=Object.entries(slashProfile.traits||{}).map(([id,val])=>{
        const def=SLASH_UPGRADES[id]
        return `<span class="svTraitBadge">${renderIcon(id,'svSvgMini')} ${esc(def?.name?.replace('Property · ','')||id)} R${val.rank}</span>`
      }).join('')
      slashHtml=`<section>
        <h4>${esc(slashProfile.name)}</h4>
        <div class="svStatRow"><span>Arc Angle</span><b>${Math.round(slashProfile.angleDeg)}°</b></div>
        <div class="svStatRow"><span>Reach</span><b>${slashProfile.range.toFixed(1)} m</b></div>
        <div class="svStatRow"><span>Blade Size</span><b>${Math.round(slashProfile.sizeMult*100)}%</b></div>
        <div class="svStatRow"><span>Slash Speed</span><b>${Math.round(slashProfile.speedMult*100)}%</b></div>
        <div class="svStatRow"><span>Cooldown</span><b>${slashProfile.cooldown.toFixed(2)} s</b></div>
        <div class="svStatRow"><span>Strikes</span><b>×${slashProfile.strikes}</b></div>
        <div class="svTraitList">${traitBadges||'<small class="svNoTraits">No properties infused yet</small>'}</div>
      </section>`
    }
    const maHtml=`<section>
      <h4>Magic Arrow [Auto-Aim]</h4>
      <div class="svStatRow"><span>Arrows / Volley</span><b>${magicArrowCount>0?magicArrowCount:'Locked'}</b></div>
      <div class="svStatRow"><span>Trajectory</span><b>${magicArrowCount>1?'Multi-Cone Parabolic':magicArrowCount===1?'Parabolic Arc':'—'}</b></div>
    </section>`
    const gaHtml=garlicProfile?`<section>
      <h4>Garlic Pulse [Wave]</h4>
      <div class="svStatRow"><span>Radius</span><b>${garlicProfile.unlocked?garlicProfile.range.toFixed(1)+' m':'Locked'}</b></div>
      <div class="svStatRow"><span>Cooldown</span><b>${garlicProfile.unlocked?garlicProfile.cooldown.toFixed(2)+' s':'—'}</b></div>
    </section>`:''
    const shHtml=shieldProfile?`<section>
      <h4>Aegis Shield [RMB]</h4>
      <div class="svStatRow"><span>Protection Arc</span><b>${shieldProfile.unlocked?shieldProfile.angleDeg+'°':'Locked'}</b></div>
      <div class="svStatRow"><span>Hit Capacity</span><b>${shieldProfile.unlocked?shieldProfile.maxHits+' hits':'—'}</b></div>
      <div class="svStatRow"><span>Pushback</span><b>${shieldProfile.unlocked?shieldProfile.pushback.toFixed(1)+' m':'—'}</b></div>
      <div class="svStatRow"><span>Cooldown</span><b>${shieldProfile.unlocked?shieldProfile.cooldown.toFixed(1)+' s':'—'}</b></div>
    </section>`:''
    const groups=[['offense','Offense'],['defense','Defense & Mobility'],['utility','Utility & Fortune']]
    body.innerHTML=slashHtml+maHtml+gaHtml+shHtml+groups.map(([key,title])=>{
      const items=STAT_META.filter(m=>m.group===key).map(m=>
        `<div class="svStatRow"><span>${esc(m.label)}</span><b>${esc(m.fmt(stats[m.key]))}</b></div>`
      ).join('')
      return `<section><h4>${esc(title)}</h4>${items}</section>`
    }).join('')
  }

  // Persistent DOM pools updated every rendered frame so labels glide smoothly with zero jumping.
  const labelNodes=new Map()
  const floaterNodes=new Map()
  const indNodes=new Map()

  function syncOverlayPool(container,pool,items,createFn,updateFn){
    if(!container)return
    const alive=new Set()
    for(const item of items){
      alive.add(item.id)
      let node=pool.get(item.id)
      if(!node){
        node=createFn(item)
        container.append(node)
        pool.set(item.id,node)
      }
      updateFn(node,item)
    }
    for(const [id,node] of pool){
      if(!alive.has(id)){
        node.remove()
        pool.delete(id)
      }
    }
  }

  function clearOverlayPools(){
    for(const pool of [labelNodes,floaterNodes,indNodes]){
      for(const node of pool.values())node.remove()
      pool.clear()
    }
  }

  function updateWorldOverlays(ov){
    if(!ov)return
    syncOverlayPool(el('indicators'),indNodes,ov.indicators,
      item=>{
        const d=document.createElement('div')
        d.className='svEdgeInd'
        d.style.setProperty('--ind-col',item.color)
        d.innerHTML=`<span>➤</span><small>${esc(item.label)}</small>`
        return d
      },
      (node,item)=>{
        node.style.transform=`translate3d(${item.x.toFixed(1)}px,${item.y.toFixed(1)}px,0) translate(-50%,-50%)`
        node.firstElementChild.style.transform=`rotate(${item.angle.toFixed(3)}rad)`
        if(node.dataset.lbl!==item.label){
          node.dataset.lbl=item.label
          node.lastElementChild.textContent=item.label
        }
      }
    )
    syncOverlayPool(el('worldLabels'),labelNodes,ov.worldLabels,
      ()=>{
        const d=document.createElement('div')
        d.className='svWorldLabel'
        d.innerHTML='<span></span><div class="svLblBar" hidden><i></i></div>'
        return d
      },
      (node,item)=>{
        node.style.transform=`translate3d(${item.sx.toFixed(1)}px,${item.sy.toFixed(1)}px,0) translate(-50%,-100%)`
        const cls='svWorldLabel '+(item.labelType==='barrier'?'isBarrier':item.labelType==='ready'?'isReady':`isGold ${item.affordable?'canBuy':'noMoney'}`)
        if(node.className!==cls)node.className=cls
        if(node.dataset.txt!==item.text){
          node.dataset.txt=item.text
          node.firstElementChild.textContent=item.text
        }
        const bar=node.lastElementChild
        const showBar=item.labelType==='barrier'||(item.labelType==='gold'&&item.pct>0)
        if(bar.hidden===showBar)bar.hidden=!showBar
        if(showBar)bar.firstElementChild.style.width=Math.round(Math.max(0,Math.min(1,item.pct))*100)+'%'
      }
    )
    syncOverlayPool(el('floaters'),floaterNodes,ov.floaters,
      item=>{
        const d=document.createElement('div')
        d.className='svFloater'+(item.big?' isBig':'')
        d.style.color=item.color
        d.textContent=item.text
        return d
      },
      (node,item)=>{
        node.style.transform=`translate3d(${item.sx.toFixed(1)}px,${item.sy.toFixed(1)}px,0) translate(-50%,-50%)`
        node.style.opacity=item.alpha.toFixed(2)
      }
    )
  }

  function updateHud(hud){
    el('wave').textContent=`Wave ${hud.waveIndex}`
    el('timer').textContent=fmtTime(hud.elapsed)
    el('kills').textContent=String(hud.kills)
    el('coins').textContent=String(hud.runCoins)
    el('perf').textContent=`${hud.fps} FPS · ${hud.drawCalls} DC · ${hud.zoom}m`

    el('hpFill').style.width=Math.max(0,Math.min(100,hud.hp/hud.maxHp*100))+'%'
    el('hpText').textContent=`${Math.ceil(hud.hp)} / ${Math.round(hud.maxHp)}`
    el('level').textContent=`LV ${hud.level}`
    el('xpFill').style.width=Math.max(0,Math.min(100,hud.xp/hud.xpNext*100))+'%'

    // Weapon & passive slots (6 + 6)
    const wEntries=Object.entries(hud.weapons).filter(([,lv])=>lv>0)
    el('weapons').innerHTML=Array.from({length:MAX_WEAPON_SLOTS},(_,i)=>{
      const entry=wEntries[i]
      if(!entry)return '<div class="svItemSlot isEmpty"></div>'
      const [id,lv]=entry,def=WEAPONS[id]
      const evo=hud.evolved?.[id]
      return `<div class="svItemSlot ${evo?'isEvo':''}" style="color:${esc(def?.accent||'#ffd86b')}" title="${esc(def?.name||id)}">${renderIcon(id,'svSvgSlot')}<small>${evo?'★':lv}</small></div>`
    }).join('')

    const pEntries=Object.entries(hud.passives).filter(([,lv])=>lv>0)
    el('passives').innerHTML=Array.from({length:MAX_PASSIVE_SLOTS},(_,i)=>{
      const entry=pEntries[i]
      if(!entry)return '<div class="svItemSlot isEmpty"></div>'
      const [id,lv]=entry,def=PASSIVES[id]
      return `<div class="svItemSlot" style="color:${esc(def?.accent||'#d8e4ff')}" title="${esc(def?.name||id)}">${renderIcon(id,'svSvgSlot')}<small>${lv}</small></div>`
    }).join('')

    // Sync [1] Danger / [2] Heal / [3] Player marker toggle pills
    if(hud.groundMarkers){
      for(const btn of root.querySelectorAll('[data-sv-marker]')){
        const key=btn.dataset.svMarker
        const on=!!hud.groundMarkers[key]
        btn.classList.toggle('isOn',on)
        btn.setAttribute('aria-pressed',String(on))
      }
    }

    // Bottom-center ability slots
    const sp=hud.slashProfile
    el('slashLv').textContent=sp?`${Math.round(sp.angleDeg)}° · ${sp.range.toFixed(1)}m · ×${sp.strikes}`:`Lv. ${hud.weapons.slash||1}`
    const chargingGlyph=hud.dashCharges<hud.dashMax&&hud.dashPct>0.02?'◔':'○'
    const emptyTail=Math.max(0,hud.dashMax-hud.dashCharges-(hud.dashCharges<hud.dashMax?1:0))
    el('dashDots').textContent='●'.repeat(hud.dashCharges)+(hud.dashCharges<hud.dashMax?chargingGlyph:'')+'○'.repeat(emptyTail)

    const sh=hud.shieldProfile
    const parrySlot=el('parrySlot')
    parrySlot.classList.toggle('isLocked',!hud.shieldUnlocked)
    parrySlot.classList.toggle('isReady',hud.shieldUnlocked&&hud.shieldCd<=0)
    el('parryState').textContent=!hud.shieldUnlocked?'Locked'
      :hud.shieldActive?`ACTIVE · ${hud.shieldHits}/${hud.shieldHitsMax}`
      :hud.shieldCd>0?`CD ${hud.shieldCd.toFixed(1)}s`
      :`${sh?.angleDeg||30}° · ${sh?.maxHits||2} hits`

    const ultSlot=el('ultimaSlot')
    ultSlot.classList.toggle('isLocked',!hud.ultimaUnlocked)
    ultSlot.classList.toggle('isReady',hud.ultimaUnlocked&&hud.ultimaCharge>=100&&hud.ultimaCd<=0)
    el('ultimaState').textContent=!hud.ultimaUnlocked?'Find Seal':hud.ultimaCd>0?hud.ultimaCd.toFixed(0)+'s':`${Math.floor(hud.ultimaCharge)}%`

    // Boss bar
    const bossWrap=el('bossWrap')
    if(hud.boss){
      bossWrap.hidden=false
      el('bossName').textContent=hud.boss.name
      el('bossHpText').textContent=`${Math.ceil(hud.boss.hp)} / ${hud.boss.maxHp}`
      el('bossFill').style.width=Math.max(0,Math.min(100,hud.boss.hp/hud.boss.maxHp*100))+'%'
    }else bossWrap.hidden=true

    if(statsOpen)renderStatsDrawer(hud.stats,hud.slashProfile,hud.shieldProfile,hud.garlicProfile,hud.magicArrowCount)
  }

  function exitRunToMenu(){
    if(engine&&engine.isRunning()){
      const st=engine.debug.state()
      persistRunCoins({time:engine.getHudState().elapsed,kills:st.kills,level:st.level,runCoins:st.runCoins})
      engine.setPaused(true)
    }
    showScreen('menu')
  }

  function handleClick(e){
    const heroCard=e.target.closest('[data-sv-hero]')
    if(heroCard){
      const id=heroCard.dataset.svHero
      const hero=getHero(id)
      if(hero.unlocked){
        selectedHeroId=id
        save=saveSurvivalSave({...save,selectedHero:id})
        showScreen('menu')
      }else toast?.(`${hero.name} — coming soon!`)
      return
    }
    const stageCard=e.target.closest('[data-sv-stage]')
    if(stageCard){
      const id=stageCard.dataset.svStage
      const st=getStage(id)
      if(st.unlocked){
        selectedStageId=id
        save=saveSurvivalSave({...save,selectedStage:id})
        showScreen('playing')
      }else toast?.(`${st.name} — coming soon!`)
      return
    }
    const choiceBtn=e.target.closest('[data-sv-choice]')
    if(choiceBtn&&activeModal?.choices){
      const idx=Number(choiceBtn.dataset.svChoice)
      const choice=activeModal.choices[idx]
      activeModal=null
      renderModal()
      engine?.applyChoice(choice)
      return
    }
    const markerBtn=e.target.closest('[data-sv-marker]')
    if(markerBtn){
      engine?.toggleGroundMarker(markerBtn.dataset.svMarker)
      if(engine)updateHud(engine.getHudState())
      return
    }
    const actBtn=e.target.closest('[data-sv-act]')
    if(!actBtn)return
    const act=actBtn.dataset.svAct
    if(act==='backStudio')close(null)
    else if(act==='goHeroSelect')showScreen('heroSelect')
    else if(act==='openStages')showScreen('stageSelect')
    else if(act==='backMenu')showScreen('menu')
    else if(act==='startRun'||act==='restartRun')showScreen('playing')
    else if(act==='closeModal'){activeModal=null;renderModal();engine?.setPaused(false)}
    else if(act==='resume'){activeModal=null;renderModal();engine?.setPaused(false)}
    else if(act==='pause'&&engine){
      if(activeModal?.modalType==='pause'){activeModal=null;renderModal();engine.setPaused(false)}
      else if(!activeModal){engine.setPaused(true);activeModal={modalType:'pause'};renderModal()}
    }else if(act==='exitMenu'||act==='backToMenuFromEnd'){
      if(act==='backToMenuFromEnd')showScreen('menu')
      else exitRunToMenu()
    }else if(act==='toggleStats'){
      statsOpen=!statsOpen
      el('statsDrawer').hidden=!statsOpen
      actBtn.setAttribute('aria-pressed',String(statsOpen))
      if(statsOpen&&engine){
        const h=engine.getHudState()
        renderStatsDrawer(h.stats,h.slashProfile,h.shieldProfile,h.garlicProfile,h.magicArrowCount)
      }
    }
  }

  events.on(root,'click',handleClick)
  events.on(window,'resize',()=>engine?.resize())
  events.on(window,'keyup',e=>{if(screen==='playing')engine?.onKey(e)})
  events.on(window,'blur',()=>{
    if(screen==='playing'&&engine&&!activeModal){
      engine.setPaused(true)
      activeModal={modalType:'pause'}
      renderModal()
    }
  })

  function frame(ms,blocked=false){
    if(disposed||blocked||screen!=='playing'||!engine)return
    const dt=lastNow?Math.min(0.05,(ms-lastNow)/1000):0
    lastNow=ms
    if(bannerTimer>0){
      bannerTimer-=dt
      if(bannerTimer<=0){
        const node=el('banner')
        if(node)node.hidden=true
      }
    }
    if(!activeModal)engine.step(dt)
    engine.renderFrame(dt)
    updateWorldOverlays(engine.getOverlayState())
    hudTick+=dt
    if(hudTick>=0.08){
      hudTick=0
      updateHud(engine.getHudState())
    }
  }

  function key(e){
    if(disposed)return
    if(screen!=='playing'){
      if(e.key==='Escape')close(null)
      return
    }
    if(e.code==='Tab'){
      e.preventDefault()
      statsOpen=!statsOpen
      el('statsDrawer').hidden=!statsOpen
      root.querySelector('[data-sv-act="toggleStats"]')?.setAttribute('aria-pressed',String(statsOpen))
      if(statsOpen&&engine){
        const h=engine.getHudState()
        renderStatsDrawer(h.stats,h.slashProfile,h.shieldProfile,h.garlicProfile,h.magicArrowCount)
      }
      return
    }
    if(e.code==='Escape'&&engine){
      e.preventDefault()
      if(statsOpen){statsOpen=false;el('statsDrawer').hidden=true;return}
      if(activeModal?.modalType==='pause'){activeModal=null;renderModal();engine.setPaused(false)}
      else if(!activeModal){engine.setPaused(true);activeModal={modalType:'pause'};renderModal()}
      return
    }
    if(!activeModal)engine?.onKey(e)
  }

  function dispose(){
    if(disposed)return
    disposed=true
    clearOverlayPools()
    events.dispose()
    engine?.dispose()
    engine=null
    root.remove()
    document.body.classList.remove('survivalActive')
    if(globalThis.__eteruSurvival===debugApi)delete globalThis.__eteruSurvival
  }

  function close(destination){
    if(disposed)return
    if(screen==='playing'&&engine&&engine.isRunning()){
      const st=engine.debug.state()
      persistRunCoins({time:engine.getHudState().elapsed,kills:st.kills,level:st.level,runCoins:st.runCoins})
    }
    dispose()
    onClose?.(destination)
  }

  const debugApi={
    getScreen:()=>screen,
    showScreen,
    getSave:()=>loadSurvivalSave(),
    getHud:()=>engine?.getHudState()||null,
    getEngine:()=>engine,
    openStats(){
      statsOpen=true
      el('statsDrawer').hidden=false
      if(engine){
        const h=engine.getHudState()
        renderStatsDrawer(h.stats,h.slashProfile,h.shieldProfile)
      }
    },
    closeStats(){statsOpen=false;el('statsDrawer').hidden=true}
  }
  globalThis.__eteruSurvival=debugApi

  showScreen('heroSelect')

  return {frame,key,close,dispose}
}
