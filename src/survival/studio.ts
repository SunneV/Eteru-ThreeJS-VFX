import {onLanguageChange,t} from '../i18n/runtime.js'
import {screenState} from './screenState.js'
import {forgeName,heroText,skillText,worldName} from './words.js'
import {listeners} from '../engine/listeners.js'
import {workspaceNav} from '../ui/workspaceNav.js'
import {createSurvivalAudio} from './audio.js'
import {createSurvivalEngine} from './engine.js'
import {createBook} from './book.js'
import {createFpsCounter} from './fpsCounter.js'
import {createCadence} from './framePacing.js'
import {createHud} from './hud.js'
import {buyChest,reroll} from './progression.js'
import {loadSurvivalSave,purchase,resetSurvivalSave,saveSurvivalSave,settleRun,toggleRelic} from './storage.js'
import {SPELLS} from './spellbook.js'
import {createTouch} from './touch.js'
import {fit} from './fit.js'
import * as screens from './screens.js'

const quality=['auto','high','medium','low'],fpsModes=['off','on','advanced']
// A finger that was still fighting must not answer the next screen.
const SETTLE=350
let greeted=false
const after=(list,value)=>list[(list.indexOf(value)+1)%list.length]

export function startSurvival({stageEl,onClose,fullscreen}){
  const events=listeners(),audio=createSurvivalAudio()
  const root=document.createElement('section')
  root.id='survivalStudio'
  root.innerHTML=`
    <canvas class="svStill" hidden aria-hidden="true"></canvas>
    <canvas class="svCanvas"></canvas>
    <div class="svTopNav"></div>
    <div class="svHud" hidden></div>
    <div class="svScreen"></div>
    <div class="svJourney" hidden>
      <span class="svThreshold"><small></small><strong></strong></span>
      <button data-do="skip"></button>
    </div>
    <div class="svFps" aria-hidden="true"></div>
    <div class="svNotice" role="status" hidden></div>`
  stageEl.append(root)
  document.body.classList.add('survivalActive')
  const get=cls=>root.querySelector('.sv'+cls)
  const screen=get('Screen') as HTMLElement,nav=get('TopNav') as HTMLElement,bar=get('Hud') as HTMLElement,notice=get('Notice') as HTMLElement
  const canvas=get('Canvas') as HTMLCanvasElement,still=get('Still') as HTMLCanvasElement,counter=createFpsCounter(get('Fps'))
  const journey=get('Journey') as HTMLElement,threshold=get('Threshold') as HTMLElement
  const engine=createSurvivalEngine({canvas,audio,notify})
  let hud=createHud(bar,engine.project,engine.markers)
  const refreshFullscreen=()=>hud.fullscreen(!!document.fullscreenElement)
  events.on(document,'fullscreenchange',refreshFullscreen)
  refreshFullscreen()
  const touch=createTouch(root,press),cadence=createCadence()
  const tall=globalThis.matchMedia?.('(orientation:portrait)')
  function turned(){
    hud.turned(touch.upright)
    if(page==='settings')settings()
  }
  if(tall)events.on(tall,'change',turned)
  hud.turned(touch.upright)
  let languageOpen=false,view,shown=0,picked=-1
  let section='heroes',demoItem=null
  let save=loadSurvivalSave(),selected=save.selectedHero
  let run,model,page='home',last,timeout,index=0,budget=0,banked=true,disposed=false

  function labels(){
    root.setAttribute('aria-label','Eteru '+t('survival.title'))
    canvas.setAttribute('aria-label',t('survival.arena'))
    nav.innerHTML=workspaceNav('survival')
    const skip=journey.querySelector('button')
    skip.setAttribute('aria-label',t('survival.skipEntrance'))
    skip.innerHTML=t('survival.skip')+' <kbd>Esc</kbd>'
    counter.show(save.fps)
  }
  function chapter(stage){
    threshold.firstElementChild.textContent=t('survival.chapter',{number:stage.chapter})
    threshold.lastElementChild.textContent=worldName(stage.name)
  }
  function notify(message){
    clearTimeout(timeout)
    notice.hidden=false
    notice.textContent=message
    timeout=setTimeout(()=>{notice.hidden=true},1900)
  }
  // Freeze the arena behind the dialog and move our single WebGL canvas
  // into its preview window. No extra WebGL context or hidden simulation.
  function freeze(){
    still.width=canvas.width
    still.height=canvas.height
    still.getContext('2d',{alpha:false}).drawImage(canvas,0,0)
    still.hidden=false
    hud.update(run)
    hud.overlay(run)
  }
  function thaw(){
    root.insertBefore(canvas,nav)
    engine.resize()
    still.hidden=true
    still.width=still.height=1
  }
  function renderScreen(){
    const inset=page==='draft'||page==='bestiary'
    if(inset&&canvas.parentElement!==root)root.insertBefore(canvas,nav)
    screen.innerHTML=view?.()||''
    if(inset){
      get('Window').append(canvas)
      engine.resize()
    }
    fit(screen)
  }
  function show(next,render?){
    bar.classList.toggle('svArrivalHud',page==='passage'&&next==='playing')
    if(page==='passage'){
      journey.hidden=true
      screen.inert=nav.inert=false
      screen.style.opacity=nav.style.opacity=''
      root.classList.remove('departing')
    }
    if((page==='draft'||page==='bestiary')&&page!==next)thaw()
    if(page==='playing'&&next!=='playing'){
      notice.hidden=true
      // Counted from the first frame that shows the screen, late or not.
      shown=Infinity
      requestAnimationFrame(now=>{shown=now})
    }
    const scroll=page===next?screen.scrollTop:0
    page=next
    audio.setScene?.(({home:'portrait',shop:'portrait',playing:'play',watch:'preview',results:'results'})[next]||'paused')
    root.dataset.screen=next
    screen.hidden=next==='playing'
    bar.hidden=next!=='playing'&&next!=='draft'
    bar.inert=next!=='playing'
    nav.hidden=next!=='home'
    view=render
    renderScreen()
    screen.scrollTop=scroll
    last=0
    if(next==='playing'){
      engine.setPaused(false)
      hud.update(run)
    }
  }
  function write(values){
    save=saveSurvivalSave({...save,...values})
    return save
  }
  function bank(){
    if(!run||banked||run.entry)return
    banked=true
    save=settleRun(run)
  }
  function home(){
    bank()
    run=null
    model=engine.showPortrait(selected,save)
    show('home',()=>screens.lobby(save,model))
  }
  function welcome(){
    greeted=true
    model=engine.showPortrait(selected,save)
    show('welcome',()=>screens.welcome(touch,save.upright))
  }
  function start(practice=false,seed?,entry=['welcome','home','shop'].includes(page)){
    notice.hidden=true
    if(!practice&&!save.owned.includes(selected))return
    bank()
    if(entry&&model?.hero.id!==selected)model=engine.showPortrait(selected,save)
    run=engine.startRun(selected,save,seed,entry)
    run.practice=practice
    banked=practice
    if(!run.entry){show('playing');return}
    const {stage}=run.entry
    page='passage'
    screen.inert=nav.inert=true
    root.classList.add('departing')
    journey.hidden=false
    chapter(stage)
    threshold.style.opacity='0'
    last=0
  }
  function passageFrame(){
    const c=run.entry
    if(!c){show('playing');return}
    if(c.age<.41){
      nav.style.opacity=screen.style.opacity=String(1-c.age/.41)
    }else if(!screen.hidden){
      // Retire the hall once it has faded. Prepare the equipment belt
      // before controls resume, while the actual HUD is still hidden.
      nav.hidden=screen.hidden=true
      screen.replaceChildren()
      hud.update(run)
    }
    threshold.style.opacity=String(c.veil)
    if(c.travel>.5&&!c.music){
      c.music=true
      audio.setScene('play')
    }
  }
  function openShop(next='heroes',id?){
    if(page!=='shop'){
      bank()
      run=null
      model=engine.showPortrait(selected,save)
    }
    const stock=get('Stock')
    const scroll=stock?.scrollTop||0
    demoItem=null
    const prior=section
    section=next
    const item=id||(next==='heroes'?selected:next==='relics'?save.relic:null)
    show('shop',()=>screens.shop(save,section,item))
    const panel=get('Stock')
    if(stock&&prior===section)panel.scrollTop=scroll
    else{
      const active=panel.querySelector<HTMLElement>('[aria-pressed=true]')
      if(active){
        const center=active.getBoundingClientRect().top-panel.getBoundingClientRect().top+active.offsetHeight*.5
        panel.scrollTop=Math.max(0,center-panel.clientHeight*.5)
      }
    }
  }
  function pause(){
    if(!run||run.ended||run.modal)return
    engine.setPaused(true)
    show('pause',()=>screens.pause(run,save,touch))
  }
  let inspected
  function stats(next='skills',id?){
    if(!run||run.ended||run.modal)return
    if(page!=='stats'){
      engine.setPaused(true)
      inspected=id
    }else if(id)inspected=id
    const scroll=get('SkillRanks')?.scrollLeft||0
    show('stats',()=>screens.buildScreen(run,next,inspected))
    const ranks=get('SkillRanks')
    if(!ranks)return
    ranks.scrollLeft=scroll
    const active=ranks.querySelector<HTMLElement>('[aria-pressed=true]')
    inspected=active.dataset.do.split('/')[1]
    if(ranks.scrollWidth>ranks.clientWidth)active.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function settings(){
    show('settings',()=>screens.settings(save,!!run,engine.markers,touch))
  }
  function preview(i){
    const c=run?.modal?.choices?.[i]
    if(!c||index===i)return
    engine.showPreview(run,c)
    describe(i)
  }
  function describe(i,comparison=0){
    const c=run.modal.choices[i]
    index=i
    for(const n of screen.querySelectorAll<HTMLElement>('[data-preview]')){
      n.setAttribute('aria-pressed',String(Number(n.dataset.preview)===i))
    }
    screen.querySelector<HTMLButtonElement>('[data-do="banish"]').disabled=!run.banishes||!c.key||c.scope==='global'
    get('GiftSymbol').innerHTML=screens.giftSymbol(c)
    get('Preview').innerHTML=screens.previewDescription(run,c,comparison)
    fit(get('PreviewPane'))
  }
  function draft(){
    if(run.modal.modalType==='elite_chest'){show('trophy',()=>screens.trophy(run));return}
    if(page!=='draft')freeze()
    show('draft',()=>screens.draft(run))
    index=-1
    preview(0)
  }
  function choose(i){
    if(page==='draft'&&engine.applyChoice(i))show('playing')
  }
  function buy(id){
    const receipt=purchase(id)
    save=receipt.save
    if(!receipt.ok){notify(t('survivalMenu.noCoins'));return}
    audio.cue('reward')
    selected=save.selectedHero
    const {hero,relic,upgrade,spell}=receipt.item
    if(hero)home()
    else openShop(section,id)
    const message=hero?'survivalMenu.recruited':relic?'survivalMenu.relicEquipped':
      spell?'survivalMenu.added':'survivalMenu.upgraded'
    const name=hero?heroText(hero.name):spell?skillText(spell.name):forgeName((relic||upgrade).name)
    notify(t(message,{name}))
  }
  const book=createBook({engine,events,canvas,show,write,back(to){
    if(to==='pause')pause()
    else if(to==='home')home()
    else show('playing')
  }})
  function leave(){
    if(page==='playing')pause()
    else if(page==='stats'||page==='pause')show('playing')
    else if(page==='bestiary')book.close()
    else if(page==='settings'&&run)pause()
    else if(page==='new')settings()
    else if(page==='watch'&&demoItem)openShop('spells',demoItem)
    else if(page==='home')close(null)
    else if(page!=='draft'&&page!=='trophy')home()
  }
  const actions={
    skip(){
      if(page!=='passage')return
      engine.skipEntry()
      show('playing')
    },
    home,heroes(){touch.enter(save.upright);home()},fullscreen,start(){touch.enter(save.upright);start()},trial(){touch.enter(save.upright);start(true)},shop:openShop,pause,stats,settings,buy,hero(id){
      selected=id
      if(save.owned.includes(id))write({selectedHero:id})
      home()
    },
    // The fight waits while the phone turns over in the hands.
    turn(){
      const first=page==='welcome',upright=!(first?save.upright:touch.upright)
      if(page==='playing')pause()
      write({upright})
      touch.turn(upright)
      if(first)start()
    },
    new(){
      if(run||page!=='settings')return
      show('new',()=>screens.newGame(loadSurvivalSave()))
      screen.querySelector<HTMLElement>('[data-do="settings"]').focus()
    },
    reset(){
      if(run||page!=='new')return
      const fresh=resetSurvivalSave()
      if(!fresh){notify(t('survivalMenu.resetError'));return}
      save=fresh
      selected=save.selectedHero
      engine.configure(save)
      engine.resetControls()
      home()
      notify(t('survivalMenu.resetDone'))
    },
    bestiary(){book.open(page,save,run,model)},
    closeBook:book.close,species:book.select,demonstrate:book.demonstrate,
    report(id){if(page==='results'){screens.selectReport(screen,id);fit(screen)}},
    metric(id){if(page==='results'){screens.selectMetric(screen,run,id);fit(screen)}},
    journal:stats,
    skill(id){stats('skills',id)},
    section(id){openShop(id)},
    inspect(id){openShop(section,id)},
    equip(id){save=toggleRelic(id);audio.cue('reward');openShop('relics',id)},
    practice(id){selected=id;start(true)},
    castDemo(id){
      const spell=SPELLS[id]
      if(!spell||page!=='shop')return
      demoItem=id
      const {skill,ultimate}=spell
      engine.showPreview(model,{id:skill,optionType:ultimate?'ultimate':'weapon',target:ultimate?'ultimate':skill,nextLevel:1})
      show('watch',()=>'<button class="svBack" data-do="backToSpell">'+t('survival.toSpells')+'</button>')
    },
    backToSpell:leave,
    watch(){
      demoItem=null
      engine.showPreview(model,{target:model.hero.startWeapon})
      show('watch',()=>'<button class="svBack" data-do="home">'+t('survival.toHeroes')+'</button>')
    },
    sound(){write({sound:!save.sound});audio.setEnabled(save.sound);audio.unlock();settings()},
    shake(){write({shake:!save.shake});engine.configure(save);settings()},
    quality(){write({quality:after(quality,save.quality)});engine.configure(save);settings()},
    fps(){write({fps:after(fpsModes,save.fps)});counter.show(save.fps);engine.configure(save);settings()},
    marker(id){engine.toggleGroundMarker(id);settings()},
    resume(){show('playing')},
    retire:home,ultimate:engine.triggerUltima,
    chest(){if(page==='playing')buyChest(run)},
    choose(i){
      // Fingers cannot hover. The first tap shows a gift, the next takes it.
      if(touch.on&&picked!==Number(i))preview(Number(i))
      else choose(Number(i))
    },
    details(next){
      const gift=run?.modal?.choices?.[index]
      if(page==='draft'&&gift){
        get('Preview').innerHTML=screens.previewDescription(run,gift,Number(next))
        fit(get('PreviewPane'))
      }
    },
    collect(){run.modal=null;run.invuln=Math.max(run.invuln,.45);show('playing')},
    reroll(){if(reroll(run))draft()},
    banish(){if(reroll(run,index))draft()}
  }
  function press(button){
    if(!button||button.disabled||touch.on&&page!=='playing'&&!(performance.now()-shown>=SETTLE))return
    const [action,value]=button.dataset.do.split('/')
    audio.cue('click')
    actions[action]?.(value)
  }
  events.on(root,'click',e=>press(e.target.closest('button[data-do]')))
  events.on(root,'input',e=>{
    if(!e.target.matches('[data-volume],[data-music]'))return
    const value=Number(e.target.value)/100
    if(e.target.matches('[data-music]')){
      write({music:value})
      audio.setMusic(value)
    }else{
      write({volume:value})
      audio.setVolume(value)
    }
    e.target.style.setProperty('--pct',e.target.value+'%')
    e.target.closest('label').querySelector('output').value=e.target.value+'%'
  })
  events.on(root,'change',e=>{
    if(e.target.matches('[data-volume]'))audio.cue('click')
  })
  function over(e){
    if(e.pointerType==='touch')return
    if(page==='draft'){
      const c=e.target.closest('[data-preview]')
      if(c)preview(Number(c.dataset.preview))
    }else if(page==='playing')engine.setFocus(e.target.closest('[data-skill]')?.dataset.skill)
  }
  events.on(root,'pointerover',over)
  events.on(root,'focusin',over)
  events.on(root,'pointerdown',()=>{picked=index;audio.unlock()},true)
  // Touch screens grant sound when the finger lifts.
  events.on(root,'touchend',audio.unlock,true)
  events.on(window,'pagehide',e=>{if(!e.persisted)bank()})
  events.on(window,'blur',()=>{if(page==='playing')pause()})
  events.on(document,'visibilitychange',()=>{
    audio.background(document.hidden)
    if(document.hidden&&page==='playing')pause()
  })
  const refit=()=>{if(!screen.hidden)fit(screen)}
  // Letters of another alphabet arrive after the text that needs them.
  events.on(document.fonts,'loadingdone',refit)
  const resize=new ResizeObserver(()=>{engine.resize();hud.resize();refit()})
  resize.observe(root)
  resize.observe(canvas)
  resize.observe(get('Map'))

  events.on(document,'eteru:language-menu',e=>{
    languageOpen=!!e.detail
    if(page==='playing')engine.setPaused(languageOpen)
    last=0
  })
  const stopLanguage=onLanguageChange(()=>{
    if(disposed)return
    notice.hidden=true
    labels()
    resize.unobserve(get('Map'))
    hud=createHud(bar,engine.project,engine.markers)
    resize.observe(get('Map'))
    refreshFullscreen()
    hud.turned(touch.upright)
    if(page==='passage')chapter(run.entry.stage)
    if(run&&(!bar.hidden||page==='passage'))hud.update(run)
    if(!bar.hidden)hud.overlay(run)
    if(!screen.hidden){
      const state=screenState(screen,run)
      renderScreen()
      if(page==='draft')describe(index,state.comparison)
      state.restore()
    }
    last=0
  })

  function frame(ms,blocked=false){
    if(disposed||blocked||languageOpen||document.hidden){last=0;counter.rest();return}
    // High is the choice for whoever wants every frame of the display.
    if(touch.on&&!cadence.due(ms)&&save.quality!=='high')return
    counter.frame(ms,engine.cost)
    const dt=last?Math.max(0,(ms-last)/1000):1/60
    last=ms
    engine.frame(dt,page==='playing')
    if(page==='passage'){passageFrame();return}
    if(page!=='playing')return
    if(run.practice&&run.elapsed>=60)run.ended=true
    if(run.ended){
      bank()
      audio.cue(run.bossDefeated?'victory':'defeat')
      show('results',()=>screens.results(run,save))
    }else if(run.modal)draft()
    else{
      hud.overlay(run)
      budget+=dt
      // Every update restyles the belt. Phones spend that time on the arena.
      if(budget>=(touch.on?.1:.05)){hud.update(run);budget=0}
    }
  }
  function key(e){
    if(disposed||languageOpen||e.altKey||e.ctrlKey||e.metaKey)return
    audio.unlock()
    if(page==='passage'){
      if(!e.repeat&&['Escape','Enter','Space'].includes(e.code)){
        e.preventDefault()
        actions.skip()
      }
      return
    }
    if(e.key==='?'&&page==='home'){
      e.preventDefault()
      root.querySelector<HTMLElement>('.guideLaunch')?.click()
    }else if(e.code==='Escape'){
      e.preventDefault()
      if(!e.repeat)leave()
    }else if(e.code==='KeyB'){
      if(!e.repeat)page==='bestiary'?book.close():actions.bestiary()
    }else if(page==='bestiary'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault()
      if(!e.repeat)book.step(e.code==='ArrowRight'||e.code==='ArrowDown'?1:-1)
    }else if(e.code==='Tab'&&(page==='playing'||page==='stats')){
      e.preventDefault()
      if(!e.repeat)page==='playing'?stats():show('playing')
    }else if(page==='playing')engine.onKey(e)
    else if(!e.repeat&&page==='draft'){
      if(/^Digit[1-3]$/.test(e.code))choose(Number(e.code.slice(-1))-1)
      if(e.code==='KeyR')actions.reroll()
      if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
        e.preventDefault()
        actions.details(Number((get('Compare') as HTMLElement).dataset.stats)+(e.code==='ArrowLeft'?-1:1))
      }
      if(e.code==='ArrowUp'||e.code==='ArrowDown'){
        const n=run.modal.choices.length
        preview((index+(e.code==='ArrowUp'?-1:1)+n)%n)
        e.preventDefault()
      }
      if(e.code==='Enter'&&!screen.contains(e.target))choose(index)
    }else if(!e.repeat&&e.code==='Enter'&&!root.contains(e.target)){
      if(page==='welcome'||page==='home'||page==='results')start(!save.owned.includes(selected))
      else if(page==='trophy')actions.collect()
    }
  }
  function dispose(){
    if(disposed)return
    bank()
    disposed=true
    clearTimeout(timeout)
    stopLanguage()
    events.dispose()
    touch.dispose()
    resize.disconnect()
    engine.dispose()
    audio.dispose()
    root.remove()
    document.body.classList.remove('survivalActive')
    if(globalThis.__eteruSurvival===debug)delete globalThis.__eteruSurvival
  }
  function close(destination){
    if(disposed)return
    dispose()
    onClose?.(destination)
  }
  const debug={
    getScreen:()=>page,showScreen(id,seed){
      if(id==='playing'||id==='passage')start(false,seed,id==='passage')
      else if(id==='welcome')welcome()
      else home()
    },
    getSave:loadSurvivalSave,getHud:engine.getHudState,getEngine:()=>engine,
    openStats:stats,closeStats(){if(page==='stats')show('playing')}
  }
  globalThis.__eteruSurvival=debug
  labels()
  engine.configure(save)
  touch.on&&!greeted?welcome():home()
  return {frame,key,close,dispose}
}
