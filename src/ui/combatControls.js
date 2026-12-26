import {t} from '../i18n/runtime.js'
import {deployments} from '../combat/space/plan.js'
import {attackText,rangeValue} from './combatText.js'
import {listeners} from '../engine/listeners.js'
import {applyLook} from './profiles.js'
import {combatExamples} from './combatExamples.js'
import {rollSeed} from './combatCatalogs.js'
import {manualControlEnabled} from './practice.js'
import {combatPlayer} from '../combat/player.js'
import {defaultSkin} from '../combat/plan.js'
import {mistSettings} from '../combat/mistSettings.js'

export function bindCombatControls(session,{view,stage,viewport,toast,fullscreen,timeline,
  library,barriers,rollAttack,generate,show,syncURL,close,action,changeMist,toggleSound}){
  const events=listeners()
  const {root,fields,$}=view
  let scrollFrame
  function manual(enabled){
    if(!manualControlEnabled||session.config.type==='space')return
    session.player?.cancel()
    session.player=enabled?combatPlayer(session.take.plan):null
    generate(session.config)
  }
  function edit(key,value){
    const next={...session.config}
    if(key!=='behavior'&&key!=='brainSeed')session.shuffle=false
    if(key==='weaponId'&&Number(value)!==session.config.weaponId)delete next.colors
    if(key==='shell'){next.barrierId=0;next.protector=session.config.protector||1}
    if(['durability','wardHp','fortitude','fractureMs'].includes(key))next.protector=session.config.protector||1
    const keep=['skin','resetColors','compact','wetPath','shore','soil','guardSurface','transferSpeed'].includes(key)
    if(key==='behavior'&&value!=='scripted')next.brainSeed=rollSeed()
    if(key==='seed'&&session.config.behavior!=='scripted')next.brainSeed=Number(value)
    if(next.type==='space'&&/^(left|right)(Wing|Arms)-[0-4]$/.test(key)){
      const [list,index]=key.split('-')
      next[list]=next[list].slice()
      next[list][+index]=value
    }else if(key==='type'){
      if(session.config.type===value){show();syncURL();return}
      next.type=value;delete next.variant
      if(value==='special')Object.assign(next,{variant:'angelic',count:1,power:'ultimate',camera:'cinema',impact:'launch',force:154,skin:'light',colors:undefined})
      else if(value==='meteor')Object.assign(next,{count:1,enemies:Math.max(session.config.enemies,4),power:'heavy',camera:'cinema'})
      else if(session.config.type==='meteor')next.camera='side'
      if(session.config.skin===defaultSkin(session.config.type)){next.skin=defaultSkin(value);delete next.colors}
    }else if(key.startsWith('npc')){
      next.defenses=session.config.defenses.slice()
      next.defenses[+key.slice(3)]=value
    }else if(key==='resetColors'||key==='skin'){
      next.skin=value||session.config.skin
      delete next.colors
    }else next[key]=value
    const scroll=fields.scrollTop
    if(session.undo.length>=50)session.undo.shift()
    session.undo.push(session.config);session.redo.length=0
    generate(next,keep)
    fields.scrollTop=scroll
  }
  events.on(root,'click',e=>{
    const action=e.target.closest('[data-battle]')?.dataset.battle
    if(!action)return
    const [key,value]=action.split(':')
    const space=session.config.type==='space'
    if(key==='sfx'){if(space)toggleSound();return}
    if(key==='arena'){
      if(space===(value==='space'))return
      if(session.undo.length>=50)session.undo.shift()
      session.undo.push(session.config);session.redo.length=0
      generate(session.arenas[value]??{type:value==='space'?'space':'wave',seed:session.config.seed})
      $('[data-battle="'+action+'"]')?.focus({preventScroll:true})
      return
    }
    if(space&&key==='catalog'){
      session.page=0;$('aside').hidden=false;show();fields.scrollTop=0;viewport.layout()
      return
    }
    if(space&&['openCreative','manual','mist'].includes(key))return
    if(space&&key==='deployment'&&Object.hasOwn(deployments,value)){
      if(session.undo.length>=50)session.undo.shift()
      session.undo.push(session.config);session.redo.length=0
      session.shuffle=false
      const {seed,compact,camera}=session.config
      session.page=0;fields.scrollTop=0
      generate({...deployments[value],seed,compact,camera})
      return
    }
    if(key==='catalog'||key==='variants'){library.show(session.config,key==='variants'?session.config.type:'all');return}
    if(key==='barrierLibrary'){barriers.show(session.config);return}
    if(key==='roll'){rollAttack();return}
    if(key==='shuffle'){
      if(session.shuffle){session.shuffle=false;show();syncURL()}
      else if(!space&&library.size<2)toast(t('combat.selectTwo'))
      else{session.shuffle=true;rollAttack()}
      return
    }
    if(key==='randomNPC'){edit('brainSeed',rollSeed());return}
    if(key==='exit'){close();return}
    if(key==='openCreative'){close('creative-combat');return}
    if(key==='page'){session.page=+value;show();fields.scrollTop=0;return}
    if(key==='examples'){session.page=session.page===5?0:5;$('aside').hidden=false;show();fields.scrollTop=0;return}
    if(key==='example'){
      session.shuffle=false
      const preset=combatExamples.find(f=>f.id===value)
      if(!preset)return
      if(session.undo.length>=50)session.undo.shift()
      session.undo.push(session.config);session.redo.length=0
      session.page=0;generate({...preset.config,distance:session.config.distance,...mistSettings(session.config)});fields.scrollTop=0
      toast(attackText(preset.name)+' · '+attackText(preset.description))
      return
    }
    if(key==='mistPanel'){
      session.mistOpen=!session.mistOpen
      view.syncMist(session.config,session.take,session.mistOpen)
      if(scrollFrame!=null)cancelAnimationFrame(scrollFrame)
      if(session.mistOpen)scrollFrame=requestAnimationFrame(()=>$('.cbMist')?.scrollIntoView({block:'nearest'}))
      return
    }
    if(key==='mist'){changeMist({mist:!session.config.mist});return}
    if(key==='mistReset'){changeMist(mistSettings({mist:session.config.mist}));return}
    if(key==='manual'){manual(!session.player);return}
    if(key==='inspector'){
      $('aside').hidden=!$('aside').hidden
      show();viewport.layout();return
    }
    if(key==='undo'||key==='redo'){
      const source=key==='undo'?session.undo:session.redo
      if(source.length){
        session.shuffle=false
        const next=source.pop()
        const target=source===session.undo?session.redo:session.undo
        target.push(session.config)
        generate(space||next.type==='space'?next:{...next,...mistSettings(session.config)})
      }
      return
    }
    if(key==='style'&&!value){session.page=session.page===4?0:4;$('aside').hidden=false;show();return}
    if(key==='style'||key==='quality'){
      session.look={...session.look,...(key==='style'?applyLook(session.look,value):{quality:value})}
      generate(session.config,true);return
    }
    if(key==='view'){
      session.config={...session.config,camera:session.config.camera==='cinema'?'side':'cinema'}
      session.take.framing.mode=session.config.camera
      timeline.setCombat(session.take.plan,session.config)
      stage.reset();stage.invalidate();show()
      syncURL()
      return
    }
    if(key==='camera'){stage.reset();return}
    if(key==='in'||key==='out'){stage.magnify(key==='in'?.84:1/.84);return}
    if(key==='full'){fullscreen();return}
    const selector='[data-battle="'+action+'"]'
    if(key==='random')edit('seed',rollSeed())
    else edit(key,value)
    $(selector)?.focus({preventScroll:true})
  })
  events.on(root,'input',e=>{
    const el=e.target,key=el.dataset.battleField
    const option=el.dataset.mist
    if(option){
      el.nextElementSibling.textContent=el.value+'%'
      el.setAttribute('aria-valuetext',el.value+'%')
      // Replay only when a physical control is released. Optical controls
      // can change on each pixel of a drag without replaying the take.
      if(option==='mistDensity'||option==='mistGlow')changeMist({[option]:Number(el.value)})
      return
    }
    if(key&&el.type==='range'){
      const value=rangeValue(key,el.value)
      el.nextElementSibling.textContent=value
      el.setAttribute('aria-valuetext',value)
    }
  })
  events.on(root,'change',e=>{
    const option=e.target.dataset.mist
    if(option==='mistGust'||option==='mistHeight'){changeMist({[option]:Number(e.target.value)});return}
    const key=e.target.dataset.battleField
    if(key)edit(key,e.target.value)
  })
  function key(e){
    if(library.open||barriers.open)return
    if(e.key==='Escape'){if(session.player)manual(false);else close();return}
    if(e.target?.matches('input:not(#scrub),select'))return
    if(session.player?.key(e.code,true)){e.preventDefault();return}
    if(e.code==='Space'&&e.target?.matches('button')&&e.target.matches(':focus-visible'))return
    if(e.key==='?'){e.preventDefault();$('.guideLaunch')?.click();return}
    const cmd={Space:'toggle',KeyR:'restart',Comma:'frameBack',Period:'frameNext',KeyT:'foldTime',KeyI:'markIn',KeyO:'markOut',KeyP:'rangeLoop'}[e.code]
    if(cmd){e.preventDefault();action(cmd);return}
    const key=(e.ctrlKey||e.metaKey)?({KeyZ:e.shiftKey?'redo':'undo',KeyY:'redo'})[e.code]:
      ({KeyL:'roll',KeyM:session.config.type==='space'?'sfx':null,KeyK:'catalog',KeyC:'view',KeyG:manualControlEnabled?'manual':null,KeyF:'full',Digit0:'camera',Minus:'out',Equal:'in'})[e.code]
    if(key&&!e.repeat){e.preventDefault();$('[data-battle='+key+']')?.click()}
  }
  return {
    key,
    dispose(){
      if(scrollFrame!=null)cancelAnimationFrame(scrollFrame)
      events.dispose()
    }
  }
}
