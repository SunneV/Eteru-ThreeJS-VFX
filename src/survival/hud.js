import {canFindUltimate,ultimateHint} from './spellbook.js'
import {activeShades} from './volleys/shades.js'
import {icon as toolIcon} from '../ui/icons.js'
import {missingCoins,nearbyGold} from './arena.js'
import {moves,phases} from './patterns.js'
import {SHRINE_SECONDS} from './shrine.js'
import {createMap} from './minimap.js'
import {renderIcon as icon} from './icons.js'
import {clock,number,percent,skillInfo} from './info.js'

function slot(run,id){
  const info=skillInfo(run,id)
  const title=info.name+' · Lv '+info.level+'\n'+info.description+'\n'+
    Object.entries(info.metrics).map(([k,v])=>k+' '+v).join(' · ')
  const counter=run.profiles[id].traps?'<em class="svShades"></em>':''
  return `<button data-skill="${id}" data-do="skill/${id}" style="--ink:${info.accent}" title="${title}" aria-label="${info.name}">
    ${icon(info.icon)}${counter}<span>${info.level}</span><b></b></button>`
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

export function createHud(root,project,markers){
  root.innerHTML=`
    <div class="svXp" role="progressbar" aria-label="Experience"><i></i><b></b><small></small></div>
    <div class="svTime"><b></b><small></small><div><i></i><em></em></div><strong></strong><output></output></div>
    <div class="svTools">
      <span>${icon('kills')}<b></b></span><span class="svMoney">${icon('coins')}<b></b></span>
      <button data-do="stats" title="Build · Tab">Build</button>
      <button data-do="fullscreen" class="svFullscreen" aria-label="Full screen"></button>
      <button data-do="pause" aria-label="Pause" title="Pause · Esc">${icon('pause')}</button>
    </div>
    <div class="svMap" hidden><canvas aria-label="Map"></canvas><span></span></div>
    <div class="svLabels"></div>
    <div class="svBlessing" hidden><span></span><output></output><i></i></div>
    <div class="svFoot" hidden>
      <div class="svHealth" role="meter" aria-label="Health"><i></i><b></b>
        <span class="svSanctuary" hidden title="Sanctuary · Protected hits">${icon('shield_parry')}<output></output></span>
      </div>
      <div class="svResources">
        <div class="svStride">${icon('dash')}<div class="svDashes"></div><b></b></div>
        <div class="svWards" aria-label="Guard charges"></div>
      </div>
    </div>
    <div class="svCast"><small></small><h2></h2></div>
    <div class="svBelt"><div class="svWeapons"></div>
      <button class="svUlt" data-do="ultimate"><i></i><span></span><b></b><kbd>Space</kbd></button>
    </div>
    <button class="svPrompt" data-do="chest" hidden></button>
    <div class="svStick" hidden><i></i></div>
    <svg class="svCursor" viewBox="-25 -25 50 50" aria-hidden="true" hidden>
      <path class="svOutline" d="M0 -20V-9M20 0H9M0 20V9M-20 0H-9"/>
      <circle r="13" class="svOutline"/>
      <circle r="13" stroke="currentColor" stroke-width="2.5"/>
      <path d="M0 -20V-9M20 0H9M0 20V9M-20 0H-9" stroke="#fff" stroke-width="2.8"/>
      <circle r="3.1" fill="#fff" stroke="#111723" stroke-width="2"/>
    </svg>
    <div class="svTouchHint">Drag left to move · Hold right to evade</div>
    <div class="svHelp"><kbd>WASD</kbd> Move <kbd>Mouse</kbd> Aim <kbd>Left click</kbd> or <kbd>Shift</kbd> Hold to aim dash</div>`
  const get=selector=>root.querySelector('.sv'+selector)
  const level=get('Xp b'),experience=get('Xp small'),hp=get('Health i'),text=get('Health b'),xp=get('Xp i')
  const radar=get('Map'),map=createMap(radar),blessing=get('Blessing'),countdown=blessing.querySelector('output')
  const shrineText=blessing.querySelector('span'),favor=get('Sanctuary'),protectedHits=favor.querySelector('output')
  const guards=get('Wards'),resources=get('Resources'),foot=get('Foot'),dash=get('Dashes'),until=get('Stride b')
  const time=get('Time b'),wave=get('Time small'),progress=get('Time i')
  const band=get('Time'),ward=get('Time em'),threat=get('Time output')
  const warning=get('Time strong'),kills=get('Tools b'),coins=get('Money b'),skills=get('Weapons')
  const ultimate=get('Ult'),fill=get('Ult i'),charge=get('Ult b'),glyph=get('Ult span')
  const cast=get('Cast'),name=get('Cast h2'),school=get('Cast small'),labels=get('Labels')
  const prompt=get('Prompt'),help=get('Help'),cursor=get('Cursor'),stick=get('Stick'),hint=get('TouchHint')
  let revision,hero,items=[],charges=[],evades=[],prior
  const pool=[]
  let sealReady=false,count=0,w=0,h,mapLeft,mapTop,mapBottom,mapHidden
  function mount(run){
    hero=run.hero
    revision=run.revision
    root.style.setProperty('--hero',hero.accent)
    const p=run.profiles.ultimate
    sealReady=canFindUltimate(run)
    ultimate.disabled=!p
    ultimate.style.setProperty('--ink',p?.accent||'#80bbef')
    glyph.innerHTML=icon(p?.id||'ultima')
    ultimate.title=p?p.name+' · '+number(p.radius)+' m · Space':ultimateHint(run)
    ultimate.querySelector('kbd').hidden=!p
    skills.innerHTML=[...Object.keys(run.weapons),'dash'].map(id=>slot(run,id)).join('')
    items=[...skills.children].map(el=>({el,id:el.dataset.skill,b:el.querySelector('b'),counter:el.querySelector('.svShades')}))
    for(let i=run.history.length-1;i>=0;i--){
      const award=run.history[i]
      if(run.elapsed-award.time>3.5)break
      if(!award.fresh)continue
      const slot=items.find(item=>item.id===award.target)
      if(!slot)continue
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
    blessing.hidden=run.shrineAt==null
    if(!blessing.hidden){
      const spent=run.spentShrines.has(run.shrineAt)
      blessing.classList.toggle('depleted',spent)
      const reward=run.hp>=run.maxHp?'Block one hit':'Heal 25% HP'
      const name=spent?run.blessing?.id===run.shrineAt?'Blessing received':'Shrine spent':
        reward+(run.profiles.ultimate&&run.ultimaCharge<100?' + charge':'')
      const seconds=spent?'':' · '+(Math.ceil((1-run.shrineTime)*SHRINE_SECONDS*10)*.1).toFixed(1)+' s'
      blessing.style.setProperty('--blessed',percent(spent?1:run.shrineTime))
      if(shrineText.textContent!==name)shrineText.textContent=name
      if(countdown.textContent!==seconds)countdown.textContent=seconds
    }
    favor.hidden=!run.sanctuary
    if(!favor.hidden&&protectedHits.value!==String(run.sanctuary))protectedHits.value=run.sanctuary
    const health=Math.ceil(run.hp*10)/10+' / '+run.maxHp
    if(health!==text.textContent){
      hp.style.width=percent(run.hp/run.maxHp)
      text.textContent=health
      hp.parentElement.setAttribute('aria-valuenow',number(run.hp))
      hp.parentElement.setAttribute('aria-valuemax',run.maxHp)
      hp.parentElement.classList.toggle('critical',run.hp<=run.maxHp*.25)
    }
    const progressText=number(run.xp)+' / '+run.xpNext+' XP'
    if(experience.textContent!==progressText||level.textContent!=='Lv '+run.level){
      const bar=xp.parentElement
      const next='Lv '+run.level
      // A new level starts a fresh bar, never a long backwards animation.
      if(level.textContent!==next){
        xp.getAnimations().forEach(animation=>animation.cancel())
        xp.style.transition='none'
        level.textContent=next
      }else xp.style.transition=''
      xp.style.transform='scaleX('+Math.min(1,run.xp/run.xpNext)+')'
      experience.textContent=progressText
      bar.setAttribute('aria-valuenow',number(run.xp))
      bar.setAttribute('aria-valuemax',run.xpNext)
      bar.setAttribute('aria-valuetext',next+' · '+progressText)
    }
    const stamp=clock(run.elapsed)
    if(time.textContent!==stamp)time.textContent=stamp
    const boss=run.boss
    wave.textContent=boss?boss.name+'  ·  '+phases[boss.stage].name:'Wave '+run.waveIndex+' · '+run.wave.label
    band.classList.toggle('duel',!!boss)
    progress.style.width=percent(boss?boss.hp/boss.maxHp:(run.elapsed-run.wave.start)/(run.wave.end-run.wave.start))
    progress.classList.toggle('boss',!!boss)
    ward.style.width=boss?.ward?percent(boss.ward/boss.wardMax):'0%'
    warning.textContent=run.warning?run.warning+' incoming':boss?Math.ceil(boss.hp)+' / '+boss.maxHp+
      (boss.ward>0?'  ·  Guard '+Math.ceil(boss.ward):''):''
    const tell=boss?.windup>0?boss.action:''
    threat.classList.toggle('gap',tell==='tide'||!!run.tides.length)
    threat.textContent=tell?moves[tell]+' · '+(Math.ceil(boss.windup*10)*.1).toFixed(1)+' s':
      run.tides.length?'Crimson tide':''
    if(threat.textContent&&threat.classList.contains('gap'))threat.textContent+=' · Enter the gap'
    const money=run.practice?'Practice · '+clock(Math.max(0,60-run.elapsed)):String(run.runCoins)
    if(kills.textContent!==String(run.kills))kills.textContent=run.kills
    if(coins.textContent!==money)coins.textContent=money
    charges.forEach((dot,i)=>{
      dot.classList.toggle('lit',i<run.shieldHits)
      dot.classList.toggle('regen',i===run.shieldHits)
    })
    guards.style.setProperty('--regen',percent(run.shieldPct))
    const cooldown=run.profiles.dash.cooldown
    evades.forEach((lane,i)=>{
      lane.classList.toggle('ready',i<run.dashCharges)
      lane.style.setProperty('--dash',percent(i===run.dashCharges?run.dashTimer/cooldown:0))
    })
    until.textContent=run.dashCharges?'':(Math.ceil(Math.max(.01,cooldown-run.dashTimer)*10)/10).toFixed(1)
    foot.classList.toggle('empty',!run.dashCharges)
    foot.classList.toggle('primed',!!run.dashPreview)
    for(const {el,id,b,counter} of items){
      const p=run.profiles[id]
      const remaining=id==='dash'?(run.dashCharges?0:p.cooldown-run.dashTimer)
        :id==='shield_parry'&&!p.cycle?run.shieldCd:run.cooldowns[id]
      el.style.setProperty('--rest',percent(remaining/(p.cycle||p.cooldown)))
      if(counter)counter.textContent=activeShades(run)+'/'+p.traps
      const label=remaining>0?remaining.toFixed(1):''
      if(b.textContent!==label)b.textContent=label
    }
    const ready=!!run.ultimateId&&run.ultimaCharge>=100
    ultimate.classList.toggle('ready',ready)
    fill.style.width=percent(run.ultimaCharge/100)
    charge.textContent=!run.ultimateId?sealReady?'Rare drop':'Forge':ready?'Ready':Math.floor(run.ultimaCharge)+'%'
    cast.hidden=!run.cast&&!run.arrival
    root.classList.toggle('filming',!!(run.cast||run.arrival))
    root.classList.toggle('countEntry',!!run.arrival)
    cast.style.opacity=run.arrival?String(run.arrival.blend):''
    if(run.arrival){
      name.textContent=run.boss.name
      school.textContent='Graveyard · Final wave'
      cast.style.setProperty('--ink','#ff965c')
    }else if(run.cast){
      name.textContent=run.cast.name
      school.textContent='Ultimate · Lv '+run.cast.level
      cast.style.setProperty('--ink',run.cast.accent)
    }
    help.hidden=run.elapsed>14
    const gold=run.arrival||run.cast?null:nearbyGold(run)
    const gap=gold?missingCoins(run,gold):0
    const d=run.dashPreview
    prompt.hidden=!gold&&!d
    prompt.disabled=!!d||!gold||gap>0
    prompt.classList.toggle('short',!d&&gap>0)
    if(d){
      const name=run.profiles.dash.name
      prompt.textContent=d.blocked?name+' · '+d.blocked+(d.valid?' limits range':' blocks path'):d.crossing?'Rift Gate · Through wall':name+' · Release to evade'
    }else if(gap)prompt.textContent='Need '+gap+' more '+(gap===1?'coin':'coins')
    else if(gold)prompt.textContent=(run.input.touch?'':'F  ·  ')+'Open for '+gold.cost+' coins'
    hint.hidden=run.elapsed>12||!prompt.hidden
  }
  function label(x,y,text,color,cls,opacity=1){
    const node=pool[count]??=labels.appendChild(document.createElement('span'))
    count++
    if(node.className!==cls)node.className=cls
    if(node.textContent!==text)node.textContent=text
    if(node.hidden)node.hidden=false
    node.style.color=color
    node.style.opacity=opacity
    node.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)'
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
    const previous=count
    count=0
    const {input}=run
    foot.hidden=!!(run.cast||run.arrival)
    resources.hidden=!markers.foot
    if(!foot.hidden){
      const pos=project(run.x,0,run.z)
      foot.style.transform='translate3d('+Math.round(pos.x)+'px,'+Math.round(pos.y+17)+'px,0) translateX(-50%)'
    }
    const handle=input.stick
    const showCursor=input.hasPointer&&!input.touch&&!run.cast&&!run.arrival&&input.px!=null
    if(showCursor){
      cursor.style.transform='translate3d('+input.px+'px,'+input.py+'px,0) translate(-50%,-50%)'
      cursor.classList.toggle('aimDash',!!run.dashPreview)
    }
    cursor.toggleAttribute('hidden',!showCursor)
    stick.hidden=!handle
    if(handle){
      const size=Math.max(1,Math.hypot(handle.dx,handle.dy)/38)
      stick.style.transform='translate3d('+handle.x+'px,'+handle.y+'px,0) translate(-50%,-50%)'
      stick.firstElementChild.style.transform='translate('+handle.dx/size+'px,'+handle.dy/size+'px)'
    }
    for(const c of run.chests){
      if(c.opened)continue
      const p=project(c.x,1.87,c.z)
      const dx=p.x-w*.5,dy=p.y-h*.5
      const t=Math.max(1,Math.abs(dx)/(w*.5-68),Math.abs(dy)/(h*.5-93))
      const title=c.chestType==='gold'?c.cost+' gold':c.chestType==='elite'?'Trophy':c.barrierBroken?'Collect':'Barrier '+Math.ceil(c.barrierHp)
      const short=c.chestType==='gold'&&missingCoins(run,c)>0
      const color=short?'#ff8086':c.chestType==='gold'?'#ffda88':c.chestType==='elite'?'#ffa298':'#8de4ff'
      let x=w*.5+dx/t
      const y=h*.5+dy/t
      if(x>mapLeft&&y>mapTop&&y<mapBottom)x=mapLeft
      label(x,y,title,color,(t>1?'edge':'chest')+(short?' short':''),t>1?.88:1)
    }
    for(const item of run.pickups){
      if(!item.ultima||item.magnetized)continue
      const p=project(item.x,2.88,item.z)
      if(Math.abs(p.z)>1)continue
      label(p.x,p.y,run.ultimateId?'Recharge':sealReady?'Rare ultimate':'+25 gold',sealReady?'#87d9ff':'#ffda88','chest',1)
    }
    for(const f of run.floaters){
      const u=f.t/f.dur
      const p=project(f.x,f.y+u*1.13,f.z)
      if(Math.abs(p.z)>1)continue
      label(p.x+((f.id%5)-2)*8,p.y,f.text,f.color,f.big?'big':'hit',Math.min(1,(1-u)*2.5))
    }
    for(let i=count;i<previous;i++)pool[i].hidden=true
    root.style.setProperty('--pain',run.hurtFlash*.52)
  }
  function fullscreen(enabled){
    const button=get('Fullscreen')
    button.title=enabled?'Exit full screen':'Full screen'
    button.setAttribute('aria-label',button.title)
    button.innerHTML=toolIcon(enabled?'exit':'full')
  }
  return {update,overlay,fullscreen,resize}
}
