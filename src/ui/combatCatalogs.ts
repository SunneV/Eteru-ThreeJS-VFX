import {t} from '../i18n/runtime.js'
import {term,attackText} from './combatText.js'
import {bindPalette} from './paletteEditor.js'
import {barrierLibrary} from './barrierLibrary.js'
import {attackLibrary} from './attackLibrary.js'
import {weaponName} from './combatSpace.js'
import {shuffleFleet} from '../combat/space/plan.js'
import {shells} from '../combat/plan.js'
import {mistSettings} from '../combat/mistSettings.js'

export const rollSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]>>>1

// The catalogs and palette share the same history and current configuration.
export function bindCombatCatalogs(session,{view,stage,generate,show,syncURL,toast,timeline}){
  const {root,fields,$}=view
  const barriers=barrierLibrary(root,(entry,scope)=>{
    session.shuffle=false
    const next={...session.config,shell:entry.profile,barrierId:entry.id}
    if(scope==='dome')next.protector=session.config.protector||1
    else{
      next.protector=0;next.behavior='scripted'
      next.defenses=session.config.defenses.slice()
      next.defenses[session.config.aim==='focus'?session.config.focus:0]='ward'
    }
    session.undo.push(session.config);session.redo.length=0
    session.page=scope==='dome'?6:1
    generate(next)
    toast(entry.name+' · '+(scope==='ward'&&entry.native?t('combat.original'):t('combat.adapted',{material:term(shells[entry.profile])})))
  })
  const library=attackLibrary(root,(entry,keep,power)=>{
    session.shuffle=false
    const selected=entry.config
    const next=keep?{...session.config,type:entry.type,variant:entry.variant,wave:selected.wave}:{...selected}
    if(power!=='preset')next.power=power
    openAttack(next,entry.title)
  },enable=>{session.shuffle=enable;rollAttack()})
  function openAttack(next,name,automatic=false){
    if(!automatic){
      if(session.undo.length>=50)session.undo.shift()
      session.undo.push(session.config);session.redo.length=0
    }
    if(session.take)timeline.clear()
    const scroll=automatic?fields.scrollTop:0
    if(!automatic)session.page=0
    generate(next.type==='space'?next:{...next,distance:session.config.distance,...mistSettings(session.config)});fields.scrollTop=scroll
    if(!automatic)toast(attackText(name))
  }
  function rollAttack(automatic=false){
    if(session.config.type==='space'){
      const fleet=shuffleFleet(session.config)
      if(session.shuffle)session.repeat=true
      openAttack(fleet,weaponName(fleet.weaponId),automatic)
      return
    }
    const entry=library.draw(session.take?session.config:null)
    if(!entry){session.shuffle=false;show();syncURL();toast(t('combat.noResults'));return}
    const next={...entry.config}
    if(library.power!=='preset')next.power=library.power
    if(session.config.behavior!=='scripted'){
      next.behavior=session.config.behavior
      next.brainSeed=rollSeed()
    }
    if(session.shuffle)session.repeat=true
    openAttack(next,entry.title,automatic)
  }
  const palette=bindPalette(fields,{
    read:()=>session.config.colors,
    preview(colors){
      session.config={...session.config,colors}
      session.take.recolor(colors)
      stage.invalidate()
    },
    commit(colors){
      session.shuffle=false
      view.syncShuffle(session.shuffle,library)
      if(session.undo.length>=50)session.undo.shift()
      session.undo.push({...session.config,colors});session.redo.length=0
      $('[data-battle=undo]').disabled=false
      $('[data-battle=redo]').disabled=true
      syncURL()
    }
  })
  return {library,palette,barriers,rollAttack}
}
