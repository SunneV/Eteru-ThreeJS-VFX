import {listeners} from '../engine/listeners.js'
import {timecode,names} from '../i18n/lang.js'
import {layout,gifSpec,atlasEncoder} from '../export/atlasRuntime.js'
import {download} from '../export/mediaFiles.js'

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

export function delivery({btn,icon,esc,showModal,dialog,loadEncoder=loadTools}){
  const events=listeners()
  let active,control,cancelButton,disposed=false,encoder,pending
  function detachCancel(){
    if(cancelButton)cancelButton.onclick=null
    cancelButton=null
  }
  function warm(){
    if(!pending){
      pending=loadEncoder()
      pending.then(tools=>{if(!disposed)encoder=tools},()=>{pending=null})
    }
    return pending
  }
  const get=key=>dialog.querySelector('[data-output="'+key+'"]')
  const field=(key,label,menu,selected)=>'<label>'+label+'<select data-output="'+key+'">'+
    Object.entries(menu).map(([v,name])=>'<option value="'+v+'" '+(String(selected)===v?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'
  const tick=(key,label,on)=>'<label class="outTick"><input type="checkbox" data-output="'+key+'" '+(on?'checked':'')+'>'+label+'</label>'
  const numbered=(list,unit)=>Object.fromEntries(list.map(n=>[n,n+' '+unit]))
  function setup(format,s,selection,flat,capture=null,doc=null){
    if(disposed)return
    const movie=format==='gif'
    const range=selection&&selection[1]-selection[0]>.0001?selection:null
    const length=s.duration/(s.energy*s.rate)
    const isFight=Boolean(capture&&!doc)
    const form=movie?
      field('width','Width',numbered([384,480,640,800,960],'px'),640)+
      field('fps','Frame rate',numbered([12,15,20,24,30],'fps'),20):
      field('target','Engine',{all:'All four engines (+ Atelier Bevy)',bevy:'Bevy 0.20 · WESL (+ Atelier RON/Rust)',bevy018:'Bevy 0.18 · WGSL (legacy)',godot:'Godot 4 · gdshader',unity:'Unity URP · ShaderLab',unreal:'Unreal Engine · HLSL'},'all')+
      field('columns','Grid',Object.fromEntries([4,6,8,12,16].map(n=>[n,n+' × '+n+' · '+n*n+' frames'])),8)+
      field('size','Tile size',numbered([128,192,256,320,384,512],'px'),384)
    const rangeCaption=range?'A–B · '+timecode(length*range[0])+' – '+timecode(length*range[1]):''
    const title=movie?'Animated GIF':'Engine shaders'
    const action='Export'+(movie?' GIF':' ZIP')
    const info=isFight?'Uses the active camera. Set A and B on the timeline to save a shorter clip. Long clips use fewer frames per second.':movie?
      'GIF uses up to 256 colors per frame. Transparent mode reduces soft alpha to on or off.':
      'The shaders play a baked 2D view on a UV mesh. The ZIP includes the RGBA atlas, code, instructions, source document and native Atelier Bevy recipes.'
    showModal('delivery',title,movie?'film':'cube',
      '<div class="outSummary">'+esc(capture?.name??('#'+s.id+' · '+names(s)[0]))+' · '+timecode(length)+'</div><div class="outGrid">'+form+
      (isFight?'':field('view','Camera',{normal:'Fixed viewpoint',current:'Current shot'},movie?'current':'normal'))+
      (range?field('part','Range',{all:'Full cycle',ab:rangeCaption},'ab'):'')+
      '</div><div class="outRow">'+tick('loop','Loop',movie||s.loop||!!range)+
      (isFight?'':movie?tick('alpha','Transparent',s.mood==='none'):tick('blend','Blend frames',s.style!=='toon'))+'</div>'+
      '<div id="outBudget" role="status"></div><p class="hint">'+info+'</p>'+
      (flat?'<p class="hint">Export uses the simplified Canvas preview.</p>':'')+
      '<div class="outFoot">'+btn('export',icon('left')+'Back','Back to export formats','action')+
      btn('bake',icon('download')+action,action,'action green')+'</div>')
    active={format,range,s,capture,doc}
    update()
    if(!encoder)warm()
  }
  function options(){
    const val=k=>get(k)?.value||get(k)?.querySelector('option[selected]')?.value
    const range=val('part')==='ab'?active.range:null
    return {range,target:val('target'),size:Number(val('size')),columns:Number(val('columns')),width:Number(val('width')),
      fps:Number(val('fps')),loop:get('loop').checked,interpolate:get('blend')?.checked,transparent:get('alpha')?.checked,view:val('view')}
  }
  function update(){
    if(!get('loop'))return
    const o=options()
    const {format,s}=active
    let label,spec
    if(format==='gif'){
      spec=gifSpec(s,o)
      label=spec.width+' × '+spec.height+' px · '+spec.frames+' frames · '+(spec.frames/spec.duration).toFixed(1)+' fps · '+timecode(spec.duration)
    }else{
      const max=Math.floor(4096/o.columns)
      for(const opt of get('size').querySelectorAll('option'))opt.disabled=Number(opt.value)>max
      if(o.size>max){
        o.size=[512,384,320,256,192,128].find(n=>n<=max)
        get('size').value=String(o.size)
      }
      spec=layout(s,o)
      label=(o.size*o.columns)+'² px · '+spec.frames+' frames · '+timecode(spec.duration)+' · RGBA'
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
    showModal('progressOut','Rendering','film','<progress max="1" value="0"></progress><p id="outStep"></p>'+
      '<button class="action" data-abort="true">Cancel</button>')
    const button=dialog.querySelector('[data-abort]')
    const bar=dialog.querySelector('progress'),step=dialog.querySelector('#outStep')
    const request=new AbortController()
    const {signal}=request
    control=request
    cancelButton=button
    if(button)button.onclick=()=>request.abort()
    const progress=(i,n)=>{
      if(disposed||signal.aborted)return
      if(bar)bar.value=i/n
      if(step)step.textContent=i===n?'Packaging…':'Frame '+(i+1)+' / '+n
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
          if(step)step.textContent='Loading export tools…'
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
      download(blob,'Eteru-ThreeJS-VFX-'+(capture?.slug??s.id)+(isGif?'.gif':'-'+opts.target+'-shaders.zip'))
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
    events.dispose()
    detachCancel()
    control?.abort()
    pending=encoder=active=null
  }
  return {setup,bake,dispose,get format(){return active?.format},cancel:()=>control?.abort()}
}
