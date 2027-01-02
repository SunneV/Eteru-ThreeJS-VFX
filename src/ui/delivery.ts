import {listeners} from '../engine/listeners.js'
import {timecode} from '../i18n/lang.js'
import {formatNumber,onLanguageChange,t} from '../i18n/runtime.js'
import {deliveryForm,frameCount} from './deliveryForm.js'
import {setExportTitle} from './exportMenu.js'
import {layout,gifSpec,atlasEncoder} from '../export/atlasRuntime.js'
import {geometrySpec} from '../export/ports/roblox/geometry/spec.js'
import {defaultGrid,grids,sheetsFor,tileFor} from '../export/ports/roblox/rules.js'
import {download,filePrefix} from '../export/mediaFiles.js'

// The menu and dimensions are synchronous. Only opening a GIF or engine
// form starts loading the encoders. A cancelled import can serve a later bake.
const loadTools=()=>import('../export/atlasTools.js').then(atlasEncoder)

async function waitForEncoder(pending,signal){
  if(signal.aborted)return null
  let cancel
  const aborted=new Promise(resolve=>{
    cancel=()=>resolve(null)
    signal.addEventListener('abort',cancel,{once:true})
  })
  try{return await Promise.race([pending,aborted])}
  finally{signal.removeEventListener('abort',cancel)}
}

export function delivery(config){
  const {esc,showModal,dialog,loadEncoder=loadTools}=config
  const form=deliveryForm(config)
  const events=listeners()
  let active,control,cancelButton,localizeProgress,disposed=false,encoder,pending
  function detachCancel(){
    if(cancelButton)cancelButton.onclick=null
    cancelButton=localizeProgress=null
  }
  function warm(){
    if(!pending){
      pending=loadEncoder()
      pending.then(tools=>{if(!disposed)encoder=tools},()=>{pending=null})
    }
    return pending
  }
  const get=key=>dialog.querySelector('[data-output="'+key+'"]')
  const unsubscribe=onLanguageChange(()=>{
    if(localizeProgress)localizeProgress()
    else if(active&&get('loop')){
      form.localize(active)
      update()
    }
  })
  function setup(format,s,selection,flat,capture=null,doc=null){
    if(disposed)return
    const range=selection&&selection[1]-selection[0]>.0001?selection:null
    active={format,range,s,capture,doc,flat}
    form.show(active)
    update()
    if(!encoder)warm()
  }
  // Roblox 2D owns its sheet choice. Restore the other engines' settings
  // on exit, even if the user goes through the 3D option first.
  function rules(){
    const target=get('target').value,flip=target==='roblox',spatial=target==='roblox3d',native=target==='phoenix'
    const columns=get('columns'),size=get('size'),s=active.s
    const range=get('part')?.value==='ab'?active.range:null
    if(flip&&!active.sheet)active.sheet=[columns.value,size.value,get('blend')?.checked]
    if(!flip&&active.sheet){
      ;[columns.value,size.value]=active.sheet
      if(get('blend'))get('blend').checked=active.sheet[2]
      active.lastGrid=null
      active.sheet=null
      active.gridRange=undefined
    }
    for(const option of columns.querySelectorAll('option')){
      option.disabled=flip?!grids.includes(Number(option.value)):option.value==='2'
    }
    if(flip){
      if(active.gridRange!==range){
        columns.value=String(defaultGrid(s.duration/(s.energy*s.rate)*(range?range[1]-range[0]:1)))
        active.gridRange=range
      }
      if(get('blend')&&active.lastGrid!==columns.value){
        get('blend').checked=columns.value!=='2'&&active.sheet[2]
        active.lastGrid=columns.value
      }
      size.value=String(tileFor(Number(columns.value)))
    }
    for(const input of dialog.querySelectorAll('[data-output]')){
      const key=input.dataset.output
      const unused=native?key!=='target':spatial&&['columns','size','view','blend'].includes(key)
      input.disabled=unused||flip&&key==='size'
      const label=input.closest('label')
      if(label)label.hidden=unused
    }
    const hint=native?'robloxNative':spatial?'robloxSpatial':flip?'robloxInfo':active.capture&&!active.doc?'fightInfo':'shaderInfo'
    dialog.querySelector('.hint').textContent=t('delivery.'+hint)
  }
  function options(){
    const val=k=>get(k)?.value||get(k)?.querySelector('option[selected]')?.value
    const range=val('part')==='ab'?active.range:null
    const columns=Number(val('columns')),engine=val('target')
    if(engine==='phoenix')return {native:true,range:null,view:'normal',target:'roblox',robloxMode:'3d',loop:active.s.loop}
    const robloxMode=engine==='roblox3d'?'3d':engine==='roblox'?'2d':undefined
    return {range,target:robloxMode?'roblox':engine,robloxMode,size:Number(val('size')),columns,sheets:val('target')==='roblox'?sheetsFor(columns):1,width:Number(val('width')),
      fps:Number(val('fps')),loop:get('loop').checked,interpolate:get('blend')?.checked,transparent:get('alpha')?.checked,view:robloxMode==='3d'?'normal':val('view')}
  }
  function update(){
    if(!get('loop'))return
    const {format,s}=active
    if(format!=='gif')rules()
    const o=options()
    let label,spec
    if(format==='gif'){
      spec=gifSpec(s,o)
      const fps=t('delivery.fps',{rate:formatNumber(spec.frames/spec.duration,1,1)})
      label=spec.width+' × '+spec.height+' px · '+frameCount(spec.frames)+' · '+fps+' · '+timecode(spec.duration)
    }else if(o.native){
      spec={frames:1}
      label='3D · Luau · '+timecode(s.duration/(s.energy*s.rate))
    }else if(o.robloxMode==='3d'){
      spec=geometrySpec(s,o)
      label='3D · '+(frameCount(spec.frames)+' · '+t('delivery.fps',{rate:formatNumber(spec.frames/spec.duration,1,1)}))+' · '+timecode(spec.duration)
    }else{
      const max=Math.floor(4096/o.columns)
      for(const opt of get('size').querySelectorAll('option'))opt.disabled=Number(opt.value)>max
      if(o.size>max){
        o.size=[512,384,320,256,192,128].find(n=>n<=max)
        get('size').value=String(o.size)
      }
      spec=layout(s,o)
      label=(spec.sheets>1?spec.sheets+' × ':'')+(o.size*o.columns)+'² px · '+frameCount(spec.frames)+' · '+timecode(spec.duration)+' · RGBA'
    }
    active.frames=spec.frames
    dialog.querySelector('#outBudget').textContent=label
  }
  events.on(dialog,'change',e=>{if(e.target.dataset.output)update()})
  async function bake(s,stage){
    if(disposed||control)return false
    const opts=options(),isGif=active.format==='gif'
    const config={...s,...(opts.view==='normal'?{viewMode:'normal',shot:'fixed'}:{}),repeat:opts.loop}
    if(isGif&&!opts.transparent&&s.mood==='none')config.mood='slate'
    showModal('progressOut',t('delivery.render'),'film','<progress max="1" value="0"></progress><p id="outStep"></p>'+
      '<button class="action" data-abort="true">'+esc(t('common.cancel'))+'</button>')
    const button=dialog.querySelector('[data-abort]')
    const bar=dialog.querySelector('progress'),step=dialog.querySelector('#outStep')
    const request=new AbortController()
    const {signal}=request
    control=request
    cancelButton=button
    if(button)button.onclick=()=>request.abort()
    let stepKey,stepArgs
    function status(key,args?){
      stepKey=key
      stepArgs=args
      if(step)step.textContent=t(key,args)
    }
    localizeProgress=()=>{
      setExportTitle(dialog,t('delivery.render'))
      if(button)button.textContent=t('common.cancel')
      if(stepKey)status(stepKey,stepArgs)
    }
    const progress=(i,n)=>{
      if(disposed||signal.aborted)return
      if(bar)bar.value=i/n
      if(i===n)status('delivery.package')
      else status('delivery.frame',{index:i+1,total:n})
    }
    const {capture,doc,frames}=active
    let restore,started=false
    try{
      let tools=encoder
      if(!tools){
        // Keep the usual first-frame label for a fast request. A stalled
        // download must be distinguishable from a stalled renderer.
        progress(0,frames)
        const waiting=setTimeout(()=>{
          if(disposed||signal.aborted)return
          bar?.removeAttribute?.('value')
          status('delivery.loading')
        },300)
        try{tools=await waitForEncoder(warm(),signal)}
        finally{clearTimeout(waiting)}
      }
      if(disposed||signal.aborted)return false
      started=true
      if(doc?.resolved)stage.configureDoc(doc.resolved,config)
      else if(capture)restore=capture.prepare?.()
      else stage.configure(config)
      const blob=isGif
        ?await tools.makeGif(config,stage,opts,progress,signal)
        :await tools.makePort(config,stage,opts,progress,signal,doc?.raw??null)
      if(signal.aborted)return false
      download(blob,filePrefix+(capture?.slug??s.id)+(isGif?'.gif':'-'+opts.target+(opts.target==='roblox'?'-'+opts.robloxMode+'.zip':'-shaders.zip')))
      return true
    }catch(error){
      if(signal.aborted||error?.name==='AbortError')return false
      throw error
    }finally{
      detachCancel()
      control=null
      if(started&&!disposed){
        if(doc?.resolved)stage.configureDoc(doc.resolved,s)
        else if(capture)restore?.()
        else stage.configure(s)
        stage.invalidate()
      }
    }
  }
  function dispose(){
    disposed=true
    unsubscribe()
    events.dispose()
    detachCancel()
    control?.abort()
    pending=encoder=active=null
  }
  return {setup,bake,dispose,get format(){return active?.format},cancel:()=>control?.abort()}
}
