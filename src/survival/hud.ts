import {languageSlot} from '../ui/languageMenu.js'
import {formatNumber,t} from '../i18n/runtime.js'
import {escapeHtml as esc} from '../ui/dom.js'
import {createOverlayLabels,dashHint} from './hudLabels.js'
import {level as shortLevel,metres,metricName,needCoins,seconds,skillText,timeLeft,waveTitle,worldName} from './words.js'
import {canFindUltimate,ultimateHint} from './spellbook.js'
import {activeShades} from './volleys/shades.js'
import {icon as toolIcon} from '../ui/icons.js'
import {missingCoins,nearbyGold} from './arena.js'
import {moves,phases} from './patterns.js'
import {insideZone} from './countZones.js'
import {SHRINE_SECONDS} from './shrine.js'
import {createMap} from './minimap.js'
import {renderIcon as icon} from './icons.js'
import {clock,number,percent,skillInfo} from './info.js'

function slot(run,id){
  const info=skillInfo(run,id)
  const title=info.name+' · '+shortLevel(info.level)+'\n'+info.description+'\n'+
    Object.entries(info.metrics).map(([k,v])=>metricName(k,id)+' '+v).join(' · ')
  const counter=run.profiles[id].traps?'<em class="svShades"></em>':''
  return `<button data-skill="${id}" data-do="skill/${id}" style="--ink:${info.accent}" title="${esc(title)}" aria-label="${esc(info.name)}">
    ${icon(info.icon)}<i></i>${counter}<span>${info.level}</span><b></b></button>`
}
function shieldDots(run){
  let html=''
  const p=run.profiles.shield_parry
  if(!p)return html
  for(let i=0;i<p.layers;i++){
    html+='<span>'
    for(let j=0;j<p.integrity;j++)html+='<i></i>'
    html+='</span>'
  }
  return html
}

// Every write to a custom property restyles all elements below it, also with
// the same value. Remember what is there and write only real changes.
const written=new WeakMap()
function style(el,name,value){
  let known=written.get(el)
  if(!known)written.set(el,known={})
  if(known[name]===value)return
  known[name]=value
  el.style.setProperty(name,value)
}
const hide=(el,hidden)=>{if(el.hidden!==hidden)el.hidden=hidden}
function write(el,text){
  const node=el.firstChild
  if(!node||node.nextSibling)el.textContent=text
  else if(node.data!==text)node.data=text
}
// Fingers cover a small screen. Show them fewer ordinary numbers at once.
const TOUCH_NUMBERS=9
// Whole steps are finer than the bars they fill.
const part=value=>Math.min(1,Math.max(0,value)).toFixed(2)
const share=value=>Math.round(Number(part(value))*100)+'%'

export function createHud(root,project,markers){
  root.innerHTML=`
    <div class="svXp" role="progressbar" aria-label="${t('survivalHud.experience')}"><i></i><b></b><small></small></div>
    <div class="svTime"><b></b><small></small><div><i></i><em></em></div><strong></strong><output></output></div>
    <div class="svTools">
      <span>${icon('kills')}<b></b></span><span class="svMoney">${icon('coins')}<b></b></span>
      <button data-do="stats" title="${t('survivalHud.build')} · Tab">${t('survivalHud.build')}</button>
      <button data-do="turn" class="svTurn">${toolIcon('turn')}</button>
      <button data-do="fullscreen" class="svFullscreen" aria-label="${t('survivalHud.fullscreen')}"></button>
      <button data-do="pause" aria-label="${t('survival.pause')}" title="${t('survival.pause')} · Esc">${icon('pause')}</button>
      ${languageSlot}
    </div>
    <div class="svMap" hidden><canvas aria-label="${t('survival.map')}"></canvas><span></span></div>
    <div class="svLabels"></div>
    <div class="svBlessing" hidden><span></span><output></output><i></i></div>
    <div class="svFoot" hidden>
      <span class="svRisk" aria-hidden="true" hidden>
        <svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="11.5" pathLength="100" stroke-dasharray="100"/></svg>!
      </span>
      <div class="svHealth" role="meter" aria-label="${t('survivalStats.health')}"><i></i><b></b>
        <span class="svSanctuary" hidden title="${t('survivalHud.protectedHits')}">${icon('shield_parry')}<output></output></span>
      </div>
      <div class="svResources">
        <div class="svStride">${icon('dash')}<div class="svDashes"></div><b></b></div>
        <div class="svWards" aria-label="${t('survivalHud.guardCharges')}"></div>
      </div>
    </div>
    <div class="svCast"><small></small><h2></h2></div>
    <div class="svBelt"><div class="svWeapons"></div>
      <button class="svUlt" data-do="ultimate"><i></i><span></span><b></b><kbd>${t('survival.space')}</kbd></button>
    </div>
    <button class="svPrompt" data-do="chest" hidden></button>
    <div class="svStick"><i></i></div>
    <div class="svStick svSwipe"><i></i></div>
    <svg class="svCursor" viewBox="-25 -25 50 50" aria-hidden="true" hidden>
      <path class="svOutline" d="M0 -20V-9M20 0H9M0 20V9M-20 0H-9"/>
      <circle r="13" class="svOutline"/>
      <circle r="13" stroke="currentColor" stroke-width="2.5"/>
      <path d="M0 -20V-9M20 0H9M0 20V9M-20 0H-9" stroke="#fff" stroke-width="2.8"/>
      <circle r="3.1" fill="#fff" stroke="#111723" stroke-width="2"/>
    </svg>
    <div class="svTouchHint">${t('survivalHud.touchControls')}</div>
    <div class="svHelp"><kbd>WASD</kbd> ${t('survivalHud.move')} <kbd>${t('survivalHud.mouse')}</kbd> ${t('survivalHud.aim')} <kbd>${t('survivalHud.leftClick')}</kbd> ${t('survivalHud.or')} <kbd>Shift</kbd> ${t('survivalHud.aimDash')}</div>`
  const get=selector=>root.querySelector('.sv'+selector)
  const level=get('Xp b'),experience=get('Xp small'),hp=get('Health i'),text=get('Health b'),xp=get('Xp i')
  const radar=get('Map'),map=createMap(radar),blessing=get('Blessing'),countdown=blessing.querySelector('output')
  const shrineText=blessing.querySelector('span'),favor=get('Sanctuary'),protectedHits=favor.querySelector('output')
  const guards=get('Wards'),resources=get('Resources'),foot=get('Foot'),dash=get('Dashes'),until=get('Stride b')
  const time=get('Time b'),wave=get('Time small'),progress=get('Time i')
  const band=get('Time'),ward=get('Time em'),threat=get('Time output'),risk=get('Risk')
  const riskArc=get('Risk circle')
  const warning=get('Time strong'),kills=get('Tools b'),coins=get('Money b'),skills=get('Weapons')
  const ultimate=get('Ult'),charge=get('Ult b'),glyph=get('Ult span')
  const cast=get('Cast'),name=get('Cast h2'),school=get('Cast small'),labels=get('Labels')
  const prompt=get('Prompt'),help=get('Help'),cursor=get('Cursor'),stick=get('Stick'),swipe=get('Swipe'),hint=get('TouchHint')
  let revision,hero,items=[],charges=[],evades=[],prior
  // A language change creates a fresh HUD. Cache raw values here to keep
  // number formatting and text replacement out of unchanged animation frames.
  const taken=[],last:Record<string,string|number|boolean>={},tags=new Map(),stamps=new WeakMap(),pool=[],overlayLabels=createOverlayLabels()
  let sealReady=false,turn=0,w=0,h,mapLeft,mapTop,mapBottom,mapHidden
  function mount(run){
    hero=run.hero
    revision=run.revision
    root.style.setProperty('--hero',hero.accent)
    const p=run.profiles.ultimate
    sealReady=canFindUltimate(run)
    ultimate.disabled=!p
    ultimate.style.setProperty('--ink',p?.accent||'#80bbef')
    glyph.innerHTML=icon(p?.id||'ultima')
    ultimate.title=p?skillText(p.name)+' · '+metres(number(p.radius))+' · '+t('survival.space'):ultimateHint(run)
    ultimate.querySelector('kbd').hidden=!p
    skills.innerHTML=[...Object.keys(run.weapons),'dash'].map(id=>slot(run,id)).join('')
    items=[...skills.children].map(el=>({el,id:el.dataset.skill,b:el.querySelector('b'),cover:el.querySelector('i'),counter:el.querySelector('.svShades')}))
    for(let i=run.history.length-1;i>=0;i--){
      const award=run.history[i]
      if(run.elapsed-award.time>3.5)break
      if(!award.fresh)continue
      const slot=items.find(item=>item.id===award.target)
      if(!slot)continue
      slot.el.dataset.acquired=t('survival.new')
      slot.el.classList.add('svAcquired')
      slot.el.style.animationDelay=(award.time-run.elapsed)+'s'
    }
    guards.innerHTML=shieldDots(run)
    charges=[...guards.querySelectorAll('i')]
    dash.innerHTML='<i></i>'.repeat(run.stats.dashCharges)
    evades=[...dash.children]
    dash.style.setProperty('--lane',Math.max(14,Math.round(52/Math.pow(evades.length,.72)))+'px')
  }
  function update(run){
    if(revision!==run.revision||hero!==run.hero||run!==prior)mount(run)
    prior=run
    map(run,markers.map)
    hide(blessing,run.shrineAt==null)
    if(!blessing.hidden){
      const spent=run.spentShrines.has(run.shrineAt)
      blessing.classList.toggle('depleted',spent)
      const reward=run.hp>=run.maxHp?t('survivalHud.block'):t('survivalHud.heal')
      const name=spent?run.blessing?.id===run.shrineAt?t('survivalHud.blessed'):t('survivalHud.spent'):
        run.profiles.ultimate&&run.ultimaCharge<100?t('survivalHud.charge',{reward}):reward
      const remaining=spent?'':' · '+seconds(timeLeft((1-run.shrineTime)*SHRINE_SECONDS))
      style(blessing,'--blessed',part(spent?1:run.shrineTime))
      if(shrineText.textContent!==name)shrineText.textContent=name
      if(countdown.textContent!==remaining)countdown.textContent=remaining
    }
    hide(favor,!run.sanctuary)
    if(!favor.hidden&&protectedHits.value!==String(run.sanctuary))protectedHits.value=run.sanctuary
    const health=Math.ceil(run.hp*10)/10
    if(health!==last.health||run.maxHp!==last.maxHp){
      last.health=health
      last.maxHp=run.maxHp
      hp.style.width=percent(run.hp/run.maxHp)
      text.textContent=formatNumber(health)+' / '+formatNumber(run.maxHp)
      hp.parentElement.setAttribute('aria-valuenow',Number(run.hp.toFixed(2)))
      hp.parentElement.setAttribute('aria-valuemax',run.maxHp)
      hp.parentElement.classList.toggle('critical',run.hp<=run.maxHp*.25)
    }
    if(run.xp!==last.xp||run.xpNext!==last.xpNext||run.level!==last.level){
      last.xp=run.xp
      last.xpNext=run.xpNext
      last.level=run.level
      const progressText=t('survivalHud.xp',{value:number(run.xp)+' / '+formatNumber(run.xpNext)})
      const next=shortLevel(run.level)
      const bar=xp.parentElement
      // A new level starts a fresh bar, never a long backwards animation.
      if(level.textContent!==next){
        xp.getAnimations().forEach(animation=>animation.cancel())
        xp.style.transition='none'
        level.textContent=next
      }else xp.style.transition=''
      xp.style.transform='scaleX('+Math.min(1,run.xp/run.xpNext)+')'
      experience.textContent=progressText
      bar.setAttribute('aria-valuenow',Number(run.xp.toFixed(2)))
      bar.setAttribute('aria-valuemax',run.xpNext)
      bar.setAttribute('aria-valuetext',next+' · '+progressText)
    }
    const stamp=clock(run.elapsed)
    if(time.textContent!==stamp)time.textContent=stamp
    const boss=run.boss
    const stage=boss?phases[boss.stage]:run.wave
    if(last.stage!==stage||last.wave!==run.waveIndex){
      last.stage=stage
      last.wave=run.waveIndex
      wave.textContent=run.bossDefeated?t('survivalResults.fallen'):
        boss?worldName(boss.name)+'  ·  '+worldName(stage.name):waveTitle(run.waveIndex)+' · '+worldName(stage.label)
    }
    band.classList.toggle('duel',!!boss)
    const done=run.bossDefeated?1:boss?boss.hp/boss.maxHp:(run.elapsed-run.wave.start)/(run.wave.end-run.wave.start)
    style(progress,'transform','scaleX('+Math.min(1,Math.max(0,done)).toFixed(3)+')')
    progress.classList.toggle('boss',!!boss)
    style(ward,'width',boss?.ward?percent(boss.ward/boss.wardMax):'0%')
    const bossHp=Math.ceil(boss?.hp||0),bossWard=Math.ceil(boss?.ward||0)
    if(last.boss!==boss||last.bossHp!==bossHp||last.bossWard!==bossWard||last.warning!==run.warning){
      last.boss=boss
      last.bossHp=bossHp
      last.bossWard=bossWard
      last.warning=run.warning
      warning.textContent=run.warning?t('survivalHud.incoming',{enemy:worldName(run.warning)}):
        boss?formatNumber(bossHp)+' / '+formatNumber(boss.maxHp)+
          (bossWard?'  ·  '+t('survivalHud.guardLeft',{amount:formatNumber(bossWard)}):''):''
    }
    const tell=boss?.windup>0?boss.action:''
    const exposed=markers.danger&&tell&&boss.zone&&insideZone(boss.zone,run.x,run.z)
    hide(risk,!exposed)
    if(exposed)riskArc.style.strokeDashoffset=String(100*boss.windup/boss.windupMax)
    threat.classList.toggle('gap',tell==='tide'||!!run.tides.length)
    threat.textContent=tell?worldName(moves[tell])+' · '+seconds(timeLeft(boss.windup)):
      run.tides.length?t('survivalWorld.attackTide'):''
    if(threat.textContent&&threat.classList.contains('gap'))threat.textContent+=' · '+t('survivalHud.enterGap')
    if(last.kills!==run.kills){
      last.kills=run.kills
      kills.textContent=formatNumber(run.kills)
    }
    const amount=run.practice?Math.max(0,Math.floor(60-run.elapsed)):run.runCoins
    if(last.practice!==run.practice||last.amount!==amount){
      last.practice=run.practice
      last.amount=amount
      coins.textContent=run.practice?t('survival.practice')+' · '+clock(amount):formatNumber(amount)
    }
    charges.forEach((dot,i)=>{
      dot.classList.toggle('lit',i<run.shieldHits)
      dot.classList.toggle('regen',i===run.shieldHits)
    })
    style(guards,'--regen',part(run.shieldPct))
    const cooldown=run.profiles.dash.cooldown
    evades.forEach((lane,i)=>{
      lane.classList.toggle('ready',i<run.dashCharges)
      style(lane,'--dash',part(i===run.dashCharges?run.dashTimer/cooldown:0))
    })
    const wait=run.dashCharges?'':timeLeft(Math.max(.01,cooldown-run.dashTimer))
    write(until,wait)
    foot.classList.toggle('empty',!run.dashCharges)
    foot.classList.toggle('primed',!!run.dashPreview)
    for(const {el,id,b,cover,counter} of items){
      const p=run.profiles[id]
      const remaining=id==='dash'?(run.dashCharges?0:p.cooldown-run.dashTimer)
        :id==='shield_parry'&&!p.cycle?run.shieldCd:run.cooldowns[id]
      style(cover,'transform','scaleY('+part(remaining/(p.cycle||p.cooldown))+')')
      const shades=counter&&activeShades(run)+'/'+p.traps
      if(counter&&counter.textContent!==shades)counter.textContent=shades
      const label=remaining>0?formatNumber(remaining,1,1):''
      write(b,label)
      if(el.classList.contains('resting')!==!!label)el.classList.toggle('resting',!!label)
    }
    const ready=!!run.ultimateId&&run.ultimaCharge>=100
    ultimate.classList.toggle('ready',ready)
    style(ultimate,'--charge',share(run.ultimaCharge/100))
    const status=!run.ultimateId?sealReady?t('survivalHud.rareDrop'):t('survival.forge'):ready?t('survivalHud.ready'):Math.floor(run.ultimaCharge)+'%'
    write(charge,status)
    hide(cast,!run.cast&&!run.arrival)
    root.classList.toggle('filming',!!(run.cast||run.arrival))
    root.classList.toggle('countEntry',!!run.arrival)
    cast.style.opacity=run.arrival?String(run.arrival.blend):''
    if(run.arrival){
      name.textContent=worldName(run.boss.name)
      school.textContent=t('survivalHud.finalWave')
      cast.style.setProperty('--ink','#ff965c')
    }else if(run.cast){
      name.textContent=skillText(run.cast.name)
      school.textContent=t('survival.ultimate')+' · '+shortLevel(run.cast.level)
      cast.style.setProperty('--ink',run.cast.accent)
    }
    hide(help,run.elapsed>14)
    const gold=run.arrival||run.cast?null:nearbyGold(run)
    const gap=gold?missingCoins(run,gold):0
    const d=run.dashPreview
    hide(prompt,!gold&&!d)
    const locked=!!d||!gold||gap>0
    if(prompt.disabled!==locked)prompt.disabled=locked
    prompt.classList.toggle('short',!d&&gap>0)
    if(d)prompt.textContent=dashHint(run.profiles.dash,d)
    else if(gap)prompt.textContent=needCoins(gap)
    else if(gold)prompt.textContent=(run.input.touch?'':'F  ·  ') +t('survivalHud.openChest',{cost:formatNumber(gold.cost)})
    hide(hint,run.elapsed>12||!prompt.hidden)
  }
  // Every chest and number keeps its own element from the first to the last
  // frame. Only the place changes, never the text of all its neighbours.
  function label(owner,x,y,text,color,cls,opacity=1){
    let node=tags.get(owner)
    if(!node)tags.set(owner,node=pool.pop()??labels.appendChild(document.createElement('span')))
    stamps.set(node,turn)
    if(node.className!==cls)node.className=cls
    write(node,text)
    // Not the hidden attribute: rules with :has() watch that one for the page.
    style(node,'display','block')
    style(node,'color',color)
    style(node,'opacity',String(opacity))
    style(node,'transform','translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)')
  }
  // A thumb pad appears under the finger. At rest the styles place it.
  function thumb(pad,grip){
    if(!grip&&!pad.classList.contains('held'))return
    pad.classList.toggle('held',!!grip)
    const size=grip?Math.max(1,Math.hypot(grip.dx,grip.dy)/38):1
    pad.style.transform=grip?'translate3d('+grip.x+'px,'+grip.y+'px,0) translate(-50%,-50%)':''
    pad.firstElementChild.style.transform=grip?'translate('+grip.dx/size+'px,'+grip.dy/size+'px)':''
  }
  // Geometry reads belong to viewport changes, never the animated label loop.
  function resize(){w=0}
  function overlay(run){
    if(!w||mapHidden!==radar.hidden){
      w=labels.clientWidth
      h=labels.clientHeight
      mapHidden=radar.hidden
      mapLeft=mapHidden?w:radar.offsetLeft-51
      mapTop=radar.offsetTop-15
      mapBottom=mapTop+radar.offsetHeight+31
    }
    turn++
    const {input}=run
    hide(foot,!!(run.cast||run.arrival))
    hide(resources,!markers.foot)
    if(!foot.hidden){
      const pos=project(run.x,0,run.z)
      style(foot,'transform','translate3d('+Math.round(pos.x)+'px,'+Math.round(pos.y+17)+'px,0) translateX(-50%)')
    }
    const showCursor=input.hasPointer&&!input.touch&&!run.cast&&!run.arrival&&input.px!=null
    if(showCursor){
      cursor.style.transform='translate3d('+input.px+'px,'+input.py+'px,0) translate(-50%,-50%)'
      cursor.classList.toggle('aimDash',!!run.dashPreview)
    }
    if(cursor.hasAttribute('hidden')===showCursor){
      cursor.toggleAttribute('hidden',!showCursor)
      root.parentElement?.classList.toggle('svAiming',showCursor)
    }
    thumb(stick,input.stick)
    thumb(swipe,run.dashPreview&&input.swipe)
    taken.length=0
    for(const c of run.chests){
      if(c.opened)continue
      const p=project(c.x,1.87,c.z)
      const dx=p.x-w*.5,dy=p.y-h*.5
      const t=Math.max(1,Math.abs(dx)/(w*.5-68),Math.abs(dy)/(h*.5-93))
      const title=overlayLabels.chest(c)
      const short=c.chestType==='gold'&&missingCoins(run,c)>0
      const color=short?'#ff8086':c.chestType==='gold'?'#ffda88':c.chestType==='elite'?'#ffa298':'#8de4ff'
      let x=w*.5+dx/t
      let y=h*.5+dy/t
      if(x>mapLeft&&y>mapTop&&y<mapBottom)x=mapLeft
      // Chests behind the same edge share one spot. Stack their labels.
      while(taken.some(o=>Math.abs(o.x-x)<110&&Math.abs(o.y-y)<27))y-=27
      taken.push({x,y})
      label(c,x,y,title,color,(t>1?'edge':'chest')+(short?' short':''),t>1?.88:1)
    }
    for(const item of run.pickups){
      if(!item.ultima||item.magnetized)continue
      const p=project(item.x,2.88,item.z)
      if(Math.abs(p.z)>1)continue
      label(item,p.x,p.y,overlayLabels.seal(run.ultimateId,sealReady),sealReady?'#87d9ff':'#ffda88','chest',1)
    }
    for(const f of run.floaters){
      const u=f.t/f.dur
      if(!tags.has(f)&&!f.big&&input.touch&&(u>.2||tags.size>=TOUCH_NUMBERS))continue
      const p=project(f.x,f.y+u*1.13,f.z)
      if(Math.abs(p.z)>1)continue
      label(f,p.x+((f.id%5)-2)*8,p.y+f.row*26,overlayLabels.hit(f),f.color,f.big?'big':'hit',Math.min(1,(1-u)*2.5))
    }
    for(const [owner,node] of tags){
      if(stamps.get(node)===turn)continue
      style(node,'display','none')
      tags.delete(owner)
      pool.push(node)
    }
    style(root,'--pain',(run.hurtFlash*.52).toFixed(2))
  }
  function fullscreen(enabled){
    const button=get('Fullscreen')
    button.title=enabled?t('survivalHud.exitFullscreen'):t('survivalHud.fullscreen')
    button.setAttribute('aria-label',button.title)
    button.innerHTML=toolIcon(enabled?'exit':'full')
  }
  function turned(upright){
    const button=get('Turn')
    button.title=t(upright?'survivalMenu.sideways':'survivalMenu.upright')
    button.setAttribute('aria-label',button.title)
  }
  return {update,overlay,fullscreen,turned,resize}
}
