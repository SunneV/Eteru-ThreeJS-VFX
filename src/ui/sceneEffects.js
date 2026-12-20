import {SCENES} from '../catalog/scenes.js'
import {sceneLibrary,findSceneEffects} from '../catalog/sceneEffects.js'
import {icon} from './icons.js'
import {listeners} from '../engine/listeners.js'

export async function readScene(scene,signal){
  const res=await fetch('./'+scene.file,{cache:'no-store',signal})
  if(!res.ok)throw Error('HTTP '+res.status)
  return res.json()
}

export function createSceneEffects({dialog,showModal,esc}){
  let list=[],scope='',query='',request
  const pageSize=60
  let page=0
  const events=listeners()
  function close(){
    events.dispose()
    clearRequest()
  }
  function clearRequest(){
    request?.abort()
    request=null
    list=[]
  }
  function render(){
    const body=dialog.querySelector('.sceneFxResults')
    if(!body)return
    const rows=findSceneEffects(list,query,{scene:scope||null})
    dialog.querySelector('.sceneFxCount').textContent=rows.length+' / '+list.length
    const pages=dialog.querySelector('.sceneFxPages')
    pages.hidden=rows.length<=pageSize
    pages.querySelector('span').textContent=(page+1)+' / '+Math.ceil(rows.length/pageSize)
    pages.firstElementChild.disabled=page===0
    pages.lastElementChild.disabled=(page+1)*pageSize>=rows.length
    body.innerHTML=rows.slice(page*pageSize,(page+1)*pageSize).map(e=>{
      const swatch=e.palette.filter(c=>/^#[0-9a-f]{6}$/i.test(c)).map(c=>'<i style="background:'+c+'"></i>').join('')
      const source=e.source.split('.')[0].replaceAll('_',' ')
      return '<article><div class="sceneFxTone">'+swatch+'</div><div class="sceneFxLabel"><strong>'+esc(e.name)+'</strong>'+
        '<small>'+esc(e.family)+(source?' · '+esc(source):'')+'</small></div>'+
        '<button class="action" data-act="sceneSolo:'+esc(e.scene)+':'+esc(e.actor)+'" title="Loop only this effect">'+icon('play')+'Solo</button>'+
        '<button class="action" data-act="sceneCreative:'+esc(e.scene)+':'+esc(e.actor)+'" title="Open this scene effect in Creative Studio">'+icon('wand')+'Creative</button>'+
        '<button class="action" data-act="playScene:'+esc(e.scene)+':'+e.start+'" title="Play '+esc(e.sceneName)+' from here">'+
        esc(e.sceneName.split(' ')[0])+' · '+e.start.toFixed(2)+'s</button></article>'
    }).join('')||'<p class="small">No matching scene effects.</p>'
    body.scrollTop=0
  }
  async function load(){
    clearRequest()
    page=0
    const input=dialog.querySelector('.sceneFxBar input')
    const body=dialog.querySelector('.sceneFxResults')
    const controller=request=new AbortController()
    const active=()=>request===controller&&dialog.contains(input)
    for(const tab of dialog.querySelectorAll('[data-fx-scene]'))tab.setAttribute('aria-pressed',String(tab.dataset.fxScene===scope))
    dialog.querySelector('.sceneFxCount').textContent=''
    dialog.querySelector('.sceneFxPages').hidden=true
    body.textContent='Loading…'
    try{
      const data=await sceneLibrary(readScene,{scope,signal:controller.signal})
      if(!active())return
      list=data
      render()
    }catch(error){
      if(active())body.textContent='Loading failed. '+error.message
    }
  }
  async function open(id,search){
    close()
    if(id!==undefined){scope=id;query=search||''}
    const tabs=[{id:'',name:'All scenes'},...SCENES].map(s=>'<button class="seg" data-fx-scene="'+esc(s.id)+'">'+esc(s.name)+'</button>').join('')
    showModal('sceneFx','Scene effects','layers','<div class="sceneFxBar"><button class="seg" data-act="'+(scope?'scenes':'catalog')+'">'+icon('left')+' Library</button>'+
      '<input class="inp" type="search" aria-label="Search scene effects" placeholder="Find an effect, caster or target" value="'+esc(query)+'">'+
      '<span class="sceneFxCount" role="status"></span>'+
      '<nav class="scPages sceneFxPages" aria-label="Effect pages" hidden><button class="seg" aria-label="Previous page">'+icon('left')+'</button>'+
      '<span role="status"></span><button class="seg" aria-label="Next page">'+icon('left')+'</button></nav></div>'+
      '<div class="sceneFxTabs">'+tabs+'</div><div class="sceneFxResults"></div>')
    const input=dialog.querySelector('.sceneFxBar input')
    events.on(input,'input',()=>{query=input.value;page=0;if(list.length)render()})
    const pages=dialog.querySelector('.sceneFxPages')
    events.on(pages.firstElementChild,'click',()=>{page--;render()})
    events.on(pages.lastElementChild,'click',()=>{page++;render()})
    input.focus()
    events.on(dialog.querySelector('.sceneFxTabs'),'click',e=>{
      const tab=e.target.closest('[data-fx-scene]')
      if(tab){scope=tab.dataset.fxScene;load()}
    })
    await load()
  }
  return {open,close}
}
