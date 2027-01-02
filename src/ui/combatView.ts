import {languageSlot} from './languageMenu.js'
import {formatNumber,label,t} from '../i18n/runtime.js'
import {npcCount,term} from './combatText.js'
import {escapeHtml as esc,translatedHtml as th,updateMarkup} from './dom.js'
import {isFilm} from '../engine/look.js'
import {exampleMarkup} from './combatExamples.js'
import {workspaceNav,styleLabels,exportButton,guideButton} from './workspaceNav.js'
import {manualControlEnabled} from './practice.js'
import {elements,impacts} from '../combat/plan.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'
import {fleetPlans,fleetSize,spaceLabels,spacePages} from './combatSpace.js'
import {pages,tabs,button,field,row,titleOf,combatPage} from './combatPanel.js'

export function mountCombatView(){
  const root=document.createElement('section')
  root.id='combatStudio'
  root.innerHTML='<div class="cbTop">'+workspaceNav('context')+
    '<div class="paper cbBar cbTools"><div class="cbActions"></div>'+languageSlot+'</div></div>'+
    (manualControlEnabled?'<div class="paper cbHelp" hidden><span></span> <b></b></div>':'')+
    '<aside class="paper"><header><b></b></header>'+
    '<div class="cbArena"></div><nav></nav><div class="cbFields"></div>'+
    '<footer><label><span></span> <input type="number" min="0" max="2147483647" data-battle-field="seed"></label></footer></aside>'
  document.getElementById('stage').append(root)
  document.body.classList.add('combatActive')
  const $=q=>root.querySelector(q),fields=$('.cbFields')
  const score=document.getElementById('score')
  const hud=document.getElementById('hud'),hudWasHidden=hud.hidden
  hud.hidden=false

  function translate(){
    const tool=(cmd,glyph,tip,word?)=>button(cmd,icon(glyph)+(word?'<span>'+th(word)+'</span>':''),null,t(tip))
    root.setAttribute('aria-label',t('combat.builder'))
    const rule='<span class="line"></span>'
    updateMarkup($('.cbActions'),tool('undo','undo','combat.undo')+tool('redo','redo','combat.redo')+rule+
      tool('examples','plan','combat.choosePlan','combat.plans')+(manualControlEnabled?tool('manual','play','combat.manualControl','combat.manual'):'')+
      tool('mist','mist','combat.toggleMist','combat.mist')+tool('style','image','combat.styleQuality','common.style')+rule+
      tool('view','eye','combat.toggleCamera','combat.side')+tool('out','minus','combat.zoomOut')+tool('camera','focus','combat.resetCamera')+tool('in','plus','combat.zoomIn')+rule+
      tool('openCreative','pencil','combat.openCreative','common.edit')+tool('inspector','rail','combat.toggleSettings')+rule+
      tool('sfx','sound','controls.previewSoundM')+guideButton()+tool('full','full','combat.fullscreen')+exportButton('fight'))
    if(manualControlEnabled)$('.cbHelp span').textContent=[t('combat.move'),t('combat.click'),t('combat.hold')].join('  /  ')
    $('nav').setAttribute('aria-label',t('combat.build'))
    $('footer label span').textContent=t('combat.seed')
    $('[data-battle-field=seed]').setAttribute('aria-label',t('combat.seed'))
    $('header button')?.remove()
    $('header').insertAdjacentHTML('beforeend',tool('inspector','close','combat.hideSettings'))
    $('footer button')?.remove()
    $('footer').insertAdjacentHTML('beforeend',tool('random','dice','combat.newVariation','combat.reroll'))
  }
  translate()

  function retranslate(show){
    const seed=$('[data-battle-field=seed]'),value=seed.value
    const scroll=fields.scrollTop,tools=$('.cbActions').scrollLeft
    const focus=document.activeElement,within=root.contains(focus)&&!focus.closest('[data-language-slot]')
    const index=within?[...root.querySelectorAll('button,input,select')].indexOf(focus):-1
    $('.wsDock').outerHTML=workspaceNav('context')
    translate()
    show()
    seed.value=value
    fields.scrollTop=scroll
    $('.cbActions').scrollLeft=tools
    if(index>=0&&!focus.isConnected)(root.querySelectorAll('button,input,select')[index] as HTMLElement)?.focus({preventScroll:true})
  }

  function setSpeed(speed){
    updateMarkup(score.querySelector('#speed'),formatNumber(speed)+'×'+icon('chevron'))
  }
  function syncShuffle(shuffle,library){
    const random=$('[data-battle=shuffle]')
    random.setAttribute('aria-pressed',String(shuffle))
    random.title=t(shuffle?'combat.stopShuffle':'combat.shuffle',{count:root.classList.contains('spaceCombat')?fleetSize:library.size})
    random.setAttribute('aria-label',random.title)
  }
  function syncMist(c,take,mistOpen){
    const on=take.mistSupported&&c.mist
    for(const button of root.querySelectorAll<HTMLButtonElement>('[data-battle=mist]')){
      button.disabled=!take.mistSupported
      button.setAttribute('aria-pressed',String(on))
      button.title=t(button.disabled?'combat.mistSupport':on?'combat.mistOffTip':'combat.mistOnTip')
      button.setAttribute('aria-label',t('combat.groundMist'))
      button.querySelector('span').textContent=t(on?'combat.mistOn':'combat.mistOff')
    }
    const head=$('.cbMistHead')
    if(!head)return
    head.setAttribute('aria-expanded',String(mistOpen))
    head.querySelector('small').textContent=on?c.mistDensity+'%':t('common.off')
    $('#mistFields').hidden=!mistOpen
    for(const slider of fields.querySelectorAll('[data-mist]')){
      slider.disabled=!on
      slider.value=c[slider.dataset.mist]
      slider.nextElementSibling.textContent=slider.value+'%'
      slider.setAttribute('aria-valuetext',slider.value+'%')
    }
  }
  function show({c,page,player=undefined,palette,look,speed,linkedTheme=undefined,undo,redo,take,mistOpen=undefined,shuffle=undefined,library,audio=undefined}){
    const space=c.type==='space'
    root.classList.toggle('spaceCombat',space)
    const labels=space?spaceLabels(c):[titleOf(c),npcCount(c.enemies),term(impacts[c.impact]),term(elements[c.skin].name)]
    $('header b').title=$('header b').textContent=space?labels[2]:labels[0]+' · '+labels[3]
    updateMarkup($('.cbArena'),button('arena:fantasy',equipmentIcon('sword')+th('combat.fantasy'),!space)+
      button('arena:space',icon('star')+th('combat.space'),space))
    const marks=space?[icon('focus'),equipmentIcon('shield'),icon('wind'),icon('layers')]:tabs.map((key,i)=>i?icon(key):equipmentIcon('sword'))
    updateMarkup($('nav'),(space?spacePages():pages()).map((name,i)=>button('page:'+i,marks[i]+esc(name),i===page,name+' · '+labels[i])).join(''))
    for(const action of ['manual','mist','openCreative']){
      const tool=$('.cbActions [data-battle='+action+']')
      if(tool)tool.hidden=space
    }
    const speaker=$('[data-battle=sfx]')
    speaker.setAttribute('aria-pressed',String(!!audio))
    speaker.title=t(audio?'controls.mutePreview':'controls.enableImpactSounds')+' (M)'
    speaker.setAttribute('aria-label',speaker.title)
    const catalog=$('[data-battle=catalog]')
    catalog.title=space?t('combat.weapon')+' · '+t('combat.shield'):t('workspace.openAttackLibrary')
    catalog.setAttribute('aria-label',catalog.title)
    const choices=(key,values)=>row(Object.entries(values).map(([v,name])=>button(key+':'+v,esc(label('common',name)),look[key]===v)).join(''),3)
    const markup=page===5?(space?fleetPlans(c):exampleMarkup(c)):page===4?field(th('common.style'),choices('style',styleLabels))+
      field(th('common.quality'),choices('quality',{eco:'Eco',auto:'Auto',ultra:'Ultra'})):combatPage(c,page,palette.mode)
    // Form values are mutable DOM state. User input invalidates the last
    // template even when undo restores the exact original markup.
    if(markup!==previous){
      fields.innerHTML=markup
      previous=markup
    }
    syncMist(c,take,mistOpen)
    $('[data-battle-field=seed]').value=c.seed
    for(const [key,val] of Object.entries({manual:!!player,examples:page===5&&!$('aside').hidden,style:page===4&&!$('aside').hidden,inspector:!$('aside').hidden})){
      $('[data-battle='+key+']')?.setAttribute('aria-pressed',String(val))
    }
    if(manualControlEnabled)$('[data-battle=manual] span').textContent=t(player?'combat.leavePlay':'combat.manual')
    if(manualControlEnabled)$('.cbHelp').hidden=!player
    syncShuffle(shuffle,library)
    const view=$('[data-battle=view]')
    view.setAttribute('aria-pressed',String(c.camera==='cinema'))
    view.querySelector('span').textContent=t(c.camera==='cinema'?'common.cinema':'combat.side')
    $('[data-battle=undo]').disabled=!undo.length
    $('[data-battle=redo]').disabled=!redo.length
    document.body.classList.toggle('cinematic',!linkedTheme||isFilm(look.style))
    document.body.dataset.look=linkedTheme?look.style:'cinematic'
    setSpeed(speed)
  }
  let previous=null
  fields.oninput=()=>{previous=null}
  function dispose(){
    fields.oninput=null
    root.remove()
    hud.hidden=hudWasHidden
    document.body.classList.remove('combatActive')
  }
  return {root,fields,$,retranslate,syncMist,syncShuffle,show,setSpeed,dispose}
}
