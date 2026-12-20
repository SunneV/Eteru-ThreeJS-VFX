import {escapeHtml as esc,updateMarkup} from './dom.js'
import {isFilm} from '../engine/look.js'
import {exampleMarkup} from './combatExamples.js'
import {workspaceNav,styleLabels,exportButton} from './workspaceNav.js'
import {manualControlEnabled} from './practice.js'
import {elements,impacts} from '../combat/plan.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'
import {pages,tabs,button,field,row,titleOf,combatPage} from './combatPanel.js'

export function mountCombatView(){
  const root=document.createElement('section')
  root.id='combatStudio'
  root.setAttribute('aria-label','Attack builder')
  const tool=(cmd,glyph,tip,word='')=>button(cmd,icon(glyph)+(word?'<span>'+word+'</span>':''),null,tip)
  root.innerHTML='<div class="cbTop">'+workspaceNav('context')+
    '<div class="paper cbBar cbTools">'+tool('undo','undo','Undo (Ctrl+Z)')+tool('redo','redo','Redo (Ctrl+Y)')+
    tool('examples','film','Choose a fight plan','Fight plans')+(manualControlEnabled?tool('manual','play','Control the attacker (G)','Play · WASD'):'')+
    tool('view','eye','Toggle cinematic or side camera (C)','Side')+tool('out','minus','Zoom out')+tool('camera','focus','Reset camera (0)')+tool('in','plus','Zoom in (+)')+
    tool('mist','mist','Toggle reactive ground mist','Mist')+
    tool('style','image','Style and quality','Style')+tool('openCreative','wand','Open attack VFX in Creative Studio','Creative')+tool('full','full','Fullscreen (F)')+
    exportButton('fight')+
    tool('inspector','rail','Show or hide attack settings')+'</div></div>'+
    (manualControlEnabled?'<div class="paper cbHelp" hidden>WASD · Move &nbsp; / &nbsp; Click · Attack &nbsp; / &nbsp; Hold · Charge <b></b></div>':'')+
    '<aside class="paper"><header><b></b>'+
    tool('inspector','close','Hide settings')+'</header>'+
    '<nav aria-label="Build an attack"></nav><div class="cbFields"></div>'+
    '<footer><label>Seed <input type="number" aria-label="Seed" min="0" max="2147483647" data-battle-field="seed"></label>'+
    tool('random','dice','New variation and opponent positions','Reroll')+'</footer></aside>'
  document.getElementById('stage').append(root)
  document.body.classList.add('combatActive')
  const $=q=>root.querySelector(q),fields=$('.cbFields')
  const score=document.getElementById('score')
  const hud=document.getElementById('hud'),hudWasHidden=hud.hidden
  hud.hidden=false

  function setSpeed(speed){
    updateMarkup(score.querySelector('#speed'),speed+'×'+icon('chevron'))
  }
  function syncShuffle(shuffle,library){
    const random=$('[data-battle=shuffle]')
    random.setAttribute('aria-pressed',String(shuffle))
    random.title=shuffle?'Stop shuffle · '+library.size+' variants':'Shuffle · '+library.size+' variants'
    random.setAttribute('aria-label',random.title)
  }
  function syncMist(c,take,mistOpen){
    const on=take.mistSupported&&c.mist
    for(const button of root.querySelectorAll('[data-battle=mist]')){
      button.disabled=!take.mistSupported
      button.setAttribute('aria-pressed',String(on))
      button.title=button.disabled?'Mist requires floating-point WebGL targets':on?'Turn ground mist off':'Turn ground mist on'
      button.setAttribute('aria-label','Reactive ground mist')
      button.querySelector('span').textContent=on?'Mist ON':'Mist OFF'
    }
    const head=$('.cbMistHead')
    if(!head)return
    head.setAttribute('aria-expanded',String(mistOpen))
    head.querySelector('small').textContent=on?c.mistDensity+'%':'Off'
    $('#mistFields').hidden=!mistOpen
    for(const slider of fields.querySelectorAll('[data-mist]')){
      slider.disabled=!on
      slider.value=c[slider.dataset.mist]
      slider.nextElementSibling.textContent=slider.value+'%'
      slider.setAttribute('aria-valuetext',slider.value+'%')
    }
  }
  function show({c,page,player,palette,look,speed,linkedTheme,undo,redo,take,mistOpen,shuffle,library}){
    const labels=[titleOf(c),c.enemies+' NPC'+(c.enemies>1?'s':''),impacts[c.impact],elements[c.skin].name]
    $('header b').textContent=labels[0]+' · '+labels[3]
    updateMarkup($('nav'),pages.map((name,i)=>button('page:'+i,(i?icon(tabs[i]):equipmentIcon('sword'))+esc(name),i===page,name+' · '+labels[i])).join(''))
    const choices=(key,values)=>row(Object.entries(values).map(([v,name])=>button(key+':'+v,esc(name),look[key]===v)).join(''),3)
    const markup=page===5?exampleMarkup(c):page===4?field('Style',choices('style',styleLabels))+
      field('Quality',choices('quality',{eco:'Eco',auto:'Auto',ultra:'Ultra'})):combatPage(c,page,palette.mode)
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
    if(manualControlEnabled)$('[data-battle=manual] span').textContent=player?'Exit play':'Play · WASD'
    if(manualControlEnabled)$('.cbHelp').hidden=!player
    syncShuffle(shuffle,library)
    const view=$('[data-battle=view]')
    view.setAttribute('aria-pressed',String(c.camera==='cinema'))
    view.querySelector('span').textContent=c.camera==='cinema'?'Cinema':'Side'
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
  return {root,fields,$,syncMist,syncShuffle,show,setSpeed,dispose}
}
