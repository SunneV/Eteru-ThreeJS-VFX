import {bindPalette,paletteMarkup} from './paletteEditor.js'
import {reactionChoices,reactionRanges} from '../core/reactionSettings.js'
import {applyLook} from './profiles.js'
import {isFilm} from '../engine/look.js'
import {exampleMarkup,combatExamples} from './combatExamples.js'
import {barrierLibrary} from './barrierLibrary.js'
import {combatMeters} from './combatMeters.js'
import {barrierOf,barrierCatalog} from '../combat/barrierCatalog.js'
import {attackDamage} from '../combat/damage.js'
import {shells} from '../combat/plan.js'
import {workspaceNav,styleLabels,exportButton} from './workspaceNav.js'
import {attackLibrary} from './attackLibrary.js'
import {combatLayout} from './combatLayout.js'
import {manualControlEnabled} from './practice.js'
import {combatPlayer} from '../combat/player.js'
import {loopedPosition} from './timeline.js'
import {attacks,combatConfig,defaultSkin,elements,variants,powers,behaviors,movements,patterns,impacts,reactions,waves,maxShots,maxFurrows,maxOpponents,arenaRange,colorNames} from '../combat/plan.js'
import {combatLink} from '../combat/links.js'
import {mistControls,mistSettings} from '../combat/mistSettings.js'
import {combatSettings,createCombat} from '../combat/runtime.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'
import {wingMotions} from '../combat/plan.js'

const pages=['Attack','Targets','Impact','VFX']
const attackIcons={slash:'sword',wave:'katana',beam:'wand',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow',lightning:'lightning',meteor:'meteor',special:'angelic'}
const hints={lightning:'Channel an arc, chain between opponents or strike from above.',
  special:'Angelic Strike · Wings open at the shoulder blades. Climb, fold into a dive and drive the blade into the target. Power changes the ascent, wingspan and impact.',
  meteor:'Summon a meteor 54 m above the formation. Switch between Cinema and Side to inspect the fall.',
  slash:'Close in and follow the edge of the sword.',wave:'A crescent leaves the blade at the peak of each swing.',
  bow:'Draw the string and release a fletched arrow.',crossbow:'Fire a bolt from the stock or a burst of three bolts.',
  beam:'Channel a sustained ray from the crystal.',orb:'Charge the sphere, then release it from the staff.',volley:'Conjure shots overhead and release them in sequence.'}
const variantHints={
  wave:{furrows:'Each wave cuts its own path. Choose Rotate in Targets to hit a different opponent with each wave.'},
  beam:{pillar:'Open a gate over the target and call down a pillar of light.',sweep:'Sweep the beam across the formation in one continuous pass.'},
  lightning:{cloud:'Gather a storm cloud above the target and release a forked bolt.',chain:'Strike the first target and jump between opponents.',thunder:'Call simultaneous bolts down on the formation.'},
  orb:{detonate:'Detonate the fireball on contact. Its shockwave can hit nearby opponents.',supernova:'Release an expanding blast. Targets near the center take more damage.'}
}
const reactionIcons={hit:icon('pulse'),guard:equipmentIcon('shield'),ward:icon('layers'),evade:icon('wind'),fracture:icon('pulse')+icon('layers'),shatter:icon('star')}
const reactionHints={fracture:'Cracks with every hit. Breaks on the final attack.',shatter:'Breaks after two normal hits or one heavy hit. Later attacks get through.',hit:'React to the selected impact.',guard:'Brace a physical shield against the strike.',ward:'Intercept the attack with a magic field.',evade:'Slow incoming attacks and dodge without taking a hit.'}
function button(key,label,active,title='',cls=''){
  return '<button type="button" class="'+cls+'" data-battle="'+key+'"'+(active==null?'':' aria-pressed="'+active+'"')+
    (title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+label+'</button>'
}
const field=(label,content)=>'<section><h3>'+label+'</h3>'+content+'</section>'
const row=(content,n)=>'<div class="cbChoices" style="--n:'+n+'">'+content+'</div>'
const range=(key,value,min,max,unit='',step=1)=>'<label class="cbRange"><input type="range" aria-label="'+key+'" data-battle-field="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+value+unit+'</output></label>'
function responseRange(key,value,label,unit=''){
  const [,min,max,step]=reactionRanges[key]
  return field(label,range(key,value,min,max,unit,step))
}
const rollSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]>>>1
const titleOf=c=>(c.power==='normal'?'':powers[c.power]+' ')+attacks[c.type]+(c.count>1?' ×'+c.count:'')
function mistPanel(c){
  const controls=Object.entries(mistControls).map(([key,{label,min,max}])=>
    '<label><span>'+label+'</span><input type="range" min="'+min+'" max="'+max+'" value="'+c[key]+
    '" data-mist="'+key+'" aria-label="'+label+'"><output>'+c[key]+'%</output></label>').join('')
  return '<section class="cbMist">'+
    '<button type="button" class="cbMistHead" data-battle="mistPanel" aria-expanded="false" aria-controls="mistFields">'+
    icon('mist')+'Mist settings<small></small>'+icon('chevron')+'</button>'+
    '<div id="mistFields" hidden>'+controls+'<div class="cbMistFoot">'+
    button('mist',icon('mist')+'<span>Mist</span>',c.mist)+
    button('mistReset',icon('undo')+'Reset',null,'Restore default mist settings')+'</div></div></section>'
}

export function combatPage(c,page,mode){
  const options=(key,values,columns=Object.keys(values).length)=>row(Object.entries(values).map(([v,label])=>
    button(key+':'+v,label,String(c[key])===v)).join(''),columns)
  const furrows=c.variant==='furrows'
  const numbers=(key,max)=>options(key,Object.fromEntries(Array.from({length:max},(_,i)=>[i+1,i+1])),max>6?5:max)
  const choices=(label,keys)=>field(label,row(keys.map(k=>button('type:'+k,equipmentIcon(attackIcons[k]),c.type===k,attacks[k]+' · '+hints[k],'cbAttack')).join(''),keys.length))
  if(page===0)return choices('Attack · '+attacks[c.type],['slash','wave','beam','orb','volley','bow','crossbow','lightning','meteor','special'])+
    button('variants',icon('layers')+'<b>'+variants[c.type][c.variant]+'</b><span>Browse variants</span>'+icon('right'),null,'Choose a variant and power','cbVariant')+
    (furrows?field('Waves per swing',range('shots',c.shots,1,maxFurrows)):c.type==='wave'?field('Wave shape',options('wave',waves)):'')+
    field('Power · '+attackDamage(c)+' damage per hit',options('power',powers))+
    (c.type==='special'?field('Wing motion',options('wingMotion',wingMotions))+
      field('Forward tilt °',range('wingPitch',c.wingPitch,0,60)):'')+
    field(c.count===1?'Single attack':'Combo · '+c.count+' attacks',numbers('count',6))+
    (c.type==='volley'?field('Projectiles per cast',range('shots',c.shots,1,maxShots)):'')+
    field('Approach',options('motion',movements))+
    '<p class="cbHint">'+(variantHints[c.type]?.[c.variant]??hints[c.type])+'</p>'+mistPanel(c)
  if(page===1){
    const protection='<div class="cbShieldChoices">'+button('page:6',equipmentIcon('shield')+(c.protector?'NPC '+c.protector+' dome':'Dome'),!!c.protector,'Group barrier and durability')+
      button('barrierLibrary',icon('layers')+'Barriers · '+barrierCatalog.length,null,'Choose a barrier from the library')+'</div>'
    const focus=c.aim==='focus'?field('Aim at',row(c.defenses.map((_,i)=>button('focus:'+i,'NPC '+(i+1),c.focus===i)).join(''),Math.min(c.enemies,5))):''
    const behavior=field('NPC behavior',options('behavior',behaviors))
    return field('Opponent count',numbers('enemies',maxOpponents))+
      field('Starting distance',range('distance',c.distance,arenaRange.min,arenaRange.max,' m'))+behavior+
      (c.enemies>1?field('Target selection',options('aim',patterns))+focus:'')+
      protection+(c.behavior!=='scripted'?
        field('NPC seed · '+c.brainSeed,button('randomNPC',icon('dice')+' Reroll opponents',null,'Keep attack variation','cbSummary'))+
        '<p class="cbHint">'+(c.behavior==='wild'?'New movement and defenses on each loop.':'Movement, feints and defenses follow the NPC seed.')+'</p>':
        '<div class="cbReactions"><div></div>'+['Hit','Block','Ward','Dodge','Crack','Break'].map(label=>'<small>'+label+'</small>').join('')+
      c.defenses.map((d,i)=>'<b>NPC '+(i+1)+'</b>'+Object.entries(reactions).map(([v,name])=>
        button('npc'+i+':'+v,reactionIcons[v],v===d,'NPC '+(i+1)+' · '+name+' · '+reactionHints[v])).join('')).join('')+'</div>'+
      '<p class="cbHint">Crack breaks on the final hit. Break holds for two hits or one heavy hit. Dodge slows the attack.</p>')
  }
  if(page===6){
    const material=barrierOf(c.barrierId)
    return button('page:1',icon('left')+' Targets',null,'Back to targets','cbSummary')+
      field('Group barrier · caster',row([button('protector:0','Off',!c.protector),
        ...c.defenses.map((_,i)=>button('protector:'+(i+1),'NPC '+(i+1),c.protector===i+1))].join(''),Math.min(c.enemies+1,4)))+
      field('Dome material',options('shell',shells))+
      button('barrierLibrary',icon('layers')+(material?.name??'Browse all barriers'),null,'Barrier library','cbSummary')+
      field('Durability',options('durability',{hits:'Hit count',hp:'Damage · HP'}))+
      (c.durability==='hp'?field('Barrier health',range('wardHp',c.wardHp,50,1500,' HP')):field('Hits to break the dome',range('fortitude',c.fortitude,1,40)))+
      field('Fracture duration',range('fractureMs',c.fractureMs,350,3000,' ms'))+
      '<p class="cbHint">The caster shields all opponents. A broken dome lets the next attack through.</p>'
  }
  if(page===2)return field('On a direct hit',options('impact',impacts))+
    field('Force',range('force',c.force,30,180,'%'))+
    '<p class="cbHint">'+(c.defenses.includes('hit')||c.defenses.includes('shatter')?'A blocked strike stops at the shield. A missed attack continues past its target.':'All opponents defend or dodge. Choose Take hit on a target to see the full force.')+'</p>'+
    field('On contact',c.defenses.map((v,i)=>button('page:1','NPC '+(i+1)+' · '+(v==='hit'?impacts[c.impact]:reactions[v]),null,'Edit NPC '+(i+1),'cbSummary')).join(''))
  const detail=field('Effect detail',options('compact',{false:'Full',true:'Compact'}))
  const response=c.type==='meteor'&&c.variant==='comet'?responseRange('shore',c.shore,'Waterline · dry to wet'):
    c.type==='lightning'&&c.variant==='chain'?field('Wet path',options('wetPath',reactionChoices.wetPath,2)):
    c.type==='slash'?field('Cut response',options('guardSurface',reactionChoices.guardSurface)):
    c.type==='volley'&&c.variant==='rain'?field('Ground',options('soil',reactionChoices.soil)):
    c.type==='beam'&&c.variant==='channel'?responseRange('transferSpeed',c.transferSpeed,'Return speed',' m/s'):''
  return detail+response+field('Element'+button('resetColors',icon('undo')+' Reset',null,'Restore this element’s palette','cbReset'),row(Object.entries(elements).map(([k,e])=>button('skin:'+k,
    '<i style="background:linear-gradient(112deg,'+e.colors.slice(0,4).join(',')+')"></i>'+e.name,c.skin===k,'','cbSwatch')).join(''),3))+
    paletteMarkup(c.colors,colorNames,mode)
}

const tabs=['sword','focus','pulse','layers']
export function startCombat({stage,base,initial,onClose,toast,timeline,fullscreen,linkedTheme}){
  const fresh=!initial?.type
  let c=combatConfig(fresh?{behavior:'random'}:initial),page=0,playing=true,speed=1,time=0,now=0,take,settings,player=null
  let look=base,repeat=true,shuffle=initial?.shuffle??fresh
  const attackURL=()=>location.pathname+combatLink(c)+'&style='+look.style
  const syncURL=()=>history.replaceState(null,'',attackURL()+(shuffle?'&shuffle=1':''))
  const undo=[],redo=[]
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
  const baseURL=new URL(location.href).searchParams.has('combat')?location.pathname:location.href
  const viewport=combatLayout(root,stage,()=>take)
  const meters=combatMeters(root)
  const barriers=barrierLibrary(root,(entry,scope)=>{
    shuffle=false
    const next={...c,shell:entry.profile,barrierId:entry.id}
    if(scope==='dome')next.protector=c.protector||1
    else{
      next.protector=0;next.behavior='scripted'
      next.defenses=c.defenses.slice()
      next.defenses[c.aim==='focus'?c.focus:0]='ward'
    }
    undo.push(c);redo.length=0
    page=scope==='dome'?6:1
    generate(next)
    toast(entry.name+' · '+(scope==='ward'&&entry.native?'Original surface':'Adapted '+shells[entry.profile]))
  })
  const library=attackLibrary(root,(entry,keep,power)=>{
    shuffle=false
    const selected=entry.config
    const next=keep?{...c,type:entry.type,variant:entry.variant,wave:selected.wave}:{...selected}
    if(power!=='preset')next.power=power
    openAttack(next,entry.title)
  },enable=>{shuffle=enable;rollAttack()})
  function openAttack(next,name,automatic=false){
    if(!automatic){
      if(undo.length>=50)undo.shift()
      undo.push(c);redo.length=0
    }
    if(take)timeline.clear()
    const scroll=automatic?fields.scrollTop:0
    if(!automatic)page=0
    generate({...next,distance:c.distance,...mistSettings(c)});fields.scrollTop=scroll
    if(!automatic)toast(name)
  }
  function rollAttack(automatic=false){
    const entry=library.draw(take?c:null)
    if(!entry){shuffle=false;show();syncURL();toast('Choose a catalog group with results.');return}
    const next={...entry.config}
    if(library.power!=='preset')next.power=library.power
    if(c.behavior!=='scripted'){
      next.behavior=c.behavior
      next.brainSeed=rollSeed()
    }
    if(shuffle)repeat=true
    openAttack(next,entry.title,automatic)
  }
  const palette=bindPalette(fields,{
    read:()=>c.colors,
    preview(colors){
      c={...c,colors}
      take.recolor(colors)
      stage.invalidate()
    },
    commit(colors){
      shuffle=false
      syncShuffle()
      if(undo.length>=50)undo.shift()
      undo.push({...c,colors});redo.length=0
      $('[data-battle=undo]').disabled=false
      $('[data-battle=redo]').disabled=true
      syncURL()
    }
  })
  function syncShuffle(){
    const random=$('[data-battle=shuffle]')
    random.setAttribute('aria-pressed',String(shuffle))
    random.title=shuffle?'Stop shuffle · '+library.size+' variants':'Shuffle · '+library.size+' variants'
    random.setAttribute('aria-label',random.title)
  }
  let mistOpen=false
  function syncMist(){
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
  function changeMist(values){
    c={...c,...values}
    take.setMist(c.mist,c)
    syncMist();syncURL();stage.invalidate();now=0
  }
  function show(){
    const labels=[titleOf(c),c.enemies+' NPC'+(c.enemies>1?'s':''),impacts[c.impact],elements[c.skin].name]
    $('header b').textContent=labels[0]+' · '+labels[3]
    $('nav').innerHTML=pages.map((name,i)=>button('page:'+i,(i?icon(tabs[i]):equipmentIcon('sword'))+name,i===page,name+' · '+labels[i])).join('')
    const choices=(key,values)=>row(Object.entries(values).map(([v,name])=>button(key+':'+v,name,look[key]===v)).join(''),3)
    fields.innerHTML=page===5?exampleMarkup(c):page===4?field('Style',choices('style',styleLabels))+
      field('Quality',choices('quality',{eco:'Eco',auto:'Auto',ultra:'Ultra'})):combatPage(c,page,palette.mode)
    syncMist()
    $('[data-battle-field=seed]').value=c.seed
    for(const [key,val] of Object.entries({manual:!!player,examples:page===5&&!$('aside').hidden,style:page===4&&!$('aside').hidden,inspector:!$('aside').hidden})){
      $('[data-battle='+key+']')?.setAttribute('aria-pressed',String(val))
    }
    if(manualControlEnabled)$('[data-battle=manual] span').textContent=player?'Exit play':'Play · WASD'
    if(manualControlEnabled)$('.cbHelp').hidden=!player
    syncShuffle()
    const view=$('[data-battle=view]')
    view.setAttribute('aria-pressed',String(c.camera==='cinema'))
    view.querySelector('span').textContent=c.camera==='cinema'?'Cinema':'Side'
    $('[data-battle=undo]').disabled=!undo.length
    $('[data-battle=redo]').disabled=!redo.length
    document.body.classList.toggle('cinematic',!linkedTheme||isFilm(look.style))
    document.body.dataset.look=linkedTheme?look.style:'cinematic'
    score.querySelector('#speed').innerHTML=speed+'×'+icon('chevron')
  }
  function rebuild(config=c){
    take=(!player&&stage.takeCombat?.(JSON.stringify(config)))||createCombat(config,player)
    settings={...combatSettings(config,look),duration:take.duration,repeat}
    stage.configureCombat(take,settings,!!player)
    timeline.setCombat(take.plan,config)
    viewport.layout()
    stage.resize()
    now=0
  }
  function generate(next,keep=false){
    c=combatConfig(next)
    if(player){player.active=false;player.cancel()}
    rebuild()
    if(!keep||player){time=0;playing=true}
    time=Math.min(time,take.duration)
    show()
    stage.draw(time,0,true)
    syncURL()
  }
  function seek(at,play=false){
    if(player){
      // Review the actual launch point, upgraded power and contact times.
      player.cancel();player.active=player.review=true;player.sustain=0
      player=null
      c={...c,power:take.plan.config.power}
      syncURL()
      show();stage.reset()
    }
    time=Math.min(take.duration,Math.max(0,at))
    playing=play;now=0;stage.invalidate()
  }
  function manual(enabled){
    if(!manualControlEnabled)return
    player?.cancel()
    player=enabled?combatPlayer(take.plan):null
    generate(c)
  }
  function action(cmd,k,v){
    if(cmd==='speed')return
    if(cmd==='pick'&&k==='speed'){
      speed=Number(v)
      score.querySelector('#speed').innerHTML=speed+'×'+icon('chevron')
    }else if(cmd==='toggle'){
      if(player){seek(time,!player.active);return}
      timeline.follow()
      seek(time>=take.duration?0:time,!playing)
    }else if(cmd==='restart'){timeline.follow();seek((timeline.range?.[0]??0)*take.duration,true)}
    else if(cmd==='repeat'){timeline.clear();repeat=!repeat;settings.repeat=repeat;if(!repeat){shuffle=false;show();syncURL()}}
    else if(cmd==='frameNext'||cmd==='frameBack')seek(time+(cmd==='frameNext'?1:-1)/60)
    else if(cmd==='phases'){if(timeline.compact)timeline.action('foldTime')}
    else timeline.action(cmd)
    stage.invalidate()
  }
  function edit(key,value){
    const next={...c}
    if(key!=='behavior'&&key!=='brainSeed')shuffle=false
    if(key==='shell'){next.barrierId=0;next.protector=c.protector||1}
    if(['durability','wardHp','fortitude','fractureMs'].includes(key))next.protector=c.protector||1
    const keep=['skin','resetColors','compact','wetPath','shore','soil','guardSurface','transferSpeed'].includes(key)
    if(key==='behavior'&&value!=='scripted')next.brainSeed=rollSeed()
    if(key==='seed'&&c.behavior!=='scripted')next.brainSeed=Number(value)
    if(key==='type'){
      if(c.type===value){show();syncURL();return}
      next.type=value;delete next.variant
      if(value==='special')Object.assign(next,{variant:'angelic',count:1,power:'ultimate',camera:'cinema',impact:'launch',force:154,skin:'light',colors:undefined})
      else if(value==='meteor')Object.assign(next,{count:1,enemies:Math.max(c.enemies,4),power:'heavy',camera:'cinema'})
      else if(c.type==='meteor')next.camera='side'
      if(c.skin===defaultSkin(c.type)){next.skin=defaultSkin(value);delete next.colors}
    }else if(key.startsWith('npc')){
      next.defenses=c.defenses.slice()
      next.defenses[+key.slice(3)]=value
    }else if(key==='resetColors'||key==='skin'){
      next.skin=value||c.skin
      delete next.colors
    }else next[key]=value
    const scroll=fields.scrollTop
    if(undo.length>=50)undo.shift()
    undo.push(c);redo.length=0
    generate(next,keep)
    fields.scrollTop=scroll
  }
  root.addEventListener('click',async e=>{
    const action=e.target.closest('[data-battle]')?.dataset.battle
    if(!action)return
    const [key,value]=action.split(':')
    if(key==='catalog'||key==='variants'){library.show(c,key==='variants'?c.type:'all');return}
    if(key==='barrierLibrary'){barriers.show(c);return}
    if(key==='roll'){rollAttack();return}
    if(key==='shuffle'){
      if(shuffle){shuffle=false;show();syncURL()}
      else if(library.size<2)toast('Select two or more variants in Catalog.')
      else{shuffle=true;rollAttack()}
      return
    }
    if(key==='randomNPC'){edit('brainSeed',rollSeed());return}
    if(key==='exit'){close();return}
    if(key==='openCreative'){close('creative-combat');return}
    if(key==='page'){page=+value;show();fields.scrollTop=0;return}
    if(key==='examples'){page=page===5?0:5;$('aside').hidden=false;show();fields.scrollTop=0;return}
    if(key==='example'){
      shuffle=false
      const preset=combatExamples.find(f=>f.id===value)
      if(!preset)return
      if(undo.length>=50)undo.shift()
      undo.push(c);redo.length=0
      page=0;generate({...preset.config,distance:c.distance,...mistSettings(c)});fields.scrollTop=0
      toast(preset.name+' · '+preset.description)
      return
    }
    if(key==='mistPanel'){
      mistOpen=!mistOpen
      syncMist()
      if(mistOpen)requestAnimationFrame(()=>$('.cbMist')?.scrollIntoView({block:'nearest'}))
      return
    }
    if(key==='mist'){changeMist({mist:!c.mist});return}
    if(key==='mistReset'){changeMist(mistSettings({mist:c.mist}));return}
    if(key==='manual'){manual(!player);return}
    if(key==='inspector'){
      $('aside').hidden=!$('aside').hidden
      show();viewport.layout();return
    }
    if(key==='undo'||key==='redo'){
      const source=key==='undo'?undo:redo
      if(source.length){shuffle=false;(source===undo?redo:undo).push(c);generate({...source.pop(),...mistSettings(c)})}
      return
    }
    if(key==='style'&&!value){page=page===4?0:4;$('aside').hidden=false;show();return}
    if(key==='style'||key==='quality'){
      look={...look,...(key==='style'?applyLook(look,value):{quality:value})}
      generate(c,true);return
    }
    if(key==='view'){
      c={...c,camera:c.camera==='cinema'?'side':'cinema'}
      take.framing.mode=c.camera
      timeline.setCombat(take.plan,c)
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
  root.addEventListener('input',e=>{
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
    if(key&&el.type==='range')el.nextElementSibling.textContent=el.value+({force:'%',wardHp:' HP',fractureMs:' ms',transferSpeed:' m/s'}[key]??'')
  })
  root.addEventListener('change',e=>{
    const option=e.target.dataset.mist
    if(option==='mistGust'||option==='mistHeight'){changeMist({[option]:Number(e.target.value)});return}
    const key=e.target.dataset.battleField
    if(key)edit(key,e.target.value)
  })
  function close(destination){
    player?.cancel()
    viewport.dispose()
    root.remove()
    document.body.classList.remove('combatActive')
    timeline.setCombat(null)
    history.replaceState(null,'',baseURL)
    stage.resize()
    onClose({...c,shuffle},destination,look)
  }
  function control(dt){
    const p=player
    p.advance(dt,take,time)
    if(p.request){
      p.request=false;p.active=true;p.sustain=0
      rebuild();time=0
    }
    const label=$('.cbHelp b')
    if(!p.active){label.textContent='Ready';return}
    const first=take.plan.beats[0]
    if(p.held&&!p.queued&&p.heldFor>.36&&take.plan.config.power!=='heavy'&&time<first.release){
      const frac=Math.max(0,(time-first.ready)/(first.release-first.ready))
      rebuild({...c,power:'heavy'})
      const b=take.plan.beats[0]
      if(time>first.ready)time=b.ready+frac*(b.release-b.ready)
    }
    const b=take.plan.beats[0]
    const wait=p.held&&!p.queued
    if(wait&&time>=b.release-.026)p.sustain+=dt
    time=Math.min(wait?b.release-.026:take.duration,time+dt*speed)
    label.textContent=wait?'Charge '+Math.min(100,Math.round(p.heldFor*130))+'%':p.queued?'Queued':take.plan.config.power==='heavy'?'Heavy':'Attack'
    if(time>=take.duration||(p.queued&&time>=take.plan.beats.at(-1).end)){
      p.finish(take);time=0
    }
  }
  function prepareCapture(){
    const previous={...take.framing}
    stage.camera.clearViewOffset()
    Object.assign(take.framing,{width:1,height:1,tracks:false})
    return ()=>{Object.assign(take.framing,previous);viewport.layout();now=0}
  }
  function frame(ms,blocked=false){
    if(blocked||library.open||barriers.open){now=0;return}
    const dt=now?Math.min(.12,(ms-now)/1000):0
    now=ms
    if(player)control(dt)
    else if(playing){
      time+=dt*speed
      if(timeline.range)time=loopedPosition(time/take.duration,timeline.range)*take.duration
      else if(time>=take.duration){
        if(shuffle&&repeat){rollAttack(true);return}
        if(repeat&&c.behavior==='wild'){
          c={...c,brainSeed:rollSeed()}
          time=0;rebuild()
          syncURL()
          if(page===1&&!fields.contains(document.activeElement))show()
        }else if(repeat)time%=take.duration
        else{time=take.duration;playing=false;stage.invalidate()}
      }
    }
    const running=player?player.active:playing
    stage.draw(time,dt,!!player||playing)
    meters(take.plan,time)
    timeline.sync(settings,time,take.duration,running)
  }
  function key(e){
    if(library.open||barriers.open)return
    if(e.key==='Escape'){if(player)manual(false);else close();return}
    if(e.target?.matches('input:not(#scrub)'))return
    if(player?.key(e.code,true)){e.preventDefault();return}
    if(e.code==='Space'&&e.target?.matches('button')&&e.target.matches(':focus-visible'))return
    const cmd={Space:'toggle',KeyR:'restart',Comma:'frameBack',Period:'frameNext',KeyT:'foldTime',KeyI:'markIn',KeyO:'markOut',KeyP:'rangeLoop'}[e.code]
    if(cmd){e.preventDefault();action(cmd);return}
    const key=(e.ctrlKey||e.metaKey)?({KeyZ:e.shiftKey?'redo':'undo',KeyY:'redo'})[e.code]:
      ({KeyL:'roll',KeyK:'catalog',KeyC:'view',KeyG:manualControlEnabled?'manual':null,KeyF:'full',Digit0:'camera',Minus:'out',Equal:'in'})[e.code]
    if(key&&!e.repeat){e.preventDefault();$('[data-battle='+key+']').click()}
  }
  if(fresh)rollAttack(true)
  else generate(c)
  return {frame,key,close,action,seek,browse:()=>library.show(c),get speed(){return speed},get state(){return settings},get player(){return player},
    get capture(){return {name:'Combat · '+c.type+' · Seed '+c.seed,slug:'combat-'+c.type+'-'+c.seed,time,width:1920,height:1080,prepare:prepareCapture}},
    async copyLink(){
      try{await navigator.clipboard.writeText(new URL(attackURL(),location.href).href);toast('Attack link copied')}
      catch{toast('The address bar contains this attack link')}
    }}
}
