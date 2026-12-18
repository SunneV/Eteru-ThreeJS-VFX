import {SCENES} from '../catalog/scenes.js'
import {sceneLibrary,findSceneEffects} from '../catalog/sceneEffects.js'
import {icon} from './icons.js'

export async function readScene(scene){
  const res=await fetch('./'+scene.file,{cache:'no-store'})
  if(!res.ok)throw Error('HTTP '+res.status)
  return res.json()
}

export function createSceneEffects({dialog,showModal,esc}){
  let list=[],scope='',query='',request=0
  function render(){
    const body=dialog.querySelector('.sceneFxResults')
    if(!body)return
    const rows=findSceneEffects(list,query,{scene:scope||null})
    dialog.querySelector('.sceneFxCount').textContent=rows.length+' / '+list.length
    const controls=dialog.querySelectorAll('[data-fx-scene]')
    for(const button of controls)button.setAttribute('aria-pressed',String(button.dataset.fxScene===scope))
    body.innerHTML=rows.map(e=>{
      const swatch=e.palette.filter(c=>/^#[0-9a-f]{6}$/i.test(c)).map(c=>'<i style="background:'+c+'"></i>').join('')
      const source=e.source.split('.')[0].replaceAll('_',' ')
      return '<article><div class="sceneFxTone">'+swatch+'</div><div class="sceneFxLabel"><strong>'+esc(e.name)+'</strong>'+
        '<small>'+esc(e.family)+(source?' · '+esc(source):'')+'</small></div>'+
        '<button class="action" data-act="sceneSolo:'+esc(e.scene)+':'+esc(e.actor)+'" title="Loop only this effect">'+icon('play')+'Solo</button>'+
        '<button class="action" data-act="playScene:'+esc(e.scene)+':'+e.start+'" title="Play '+esc(e.sceneName)+' from here">'+
        esc(e.sceneName.split(' ')[0])+' · '+e.start.toFixed(2)+'s</button></article>'
    }).join('')||'<p class="small">No matching scene effects.</p>'
    body.scrollTop=0
  }
  async function open(id,search){
    if(id!==undefined){scope=id;query=search||''}
    const ticket=++request
    const tabs=[{id:'',name:'All scenes'},...SCENES].map(s=>'<button class="seg" data-fx-scene="'+esc(s.id)+'">'+esc(s.name)+'</button>').join('')
    showModal('sceneFx','Scene effects','layers','<div class="sceneFxBar"><button class="seg" data-act="'+(scope?'scenes':'catalog')+'">'+icon('left')+' Library</button>'+
      '<input class="inp" type="search" aria-label="Search scene effects" placeholder="Find an effect, caster or target" value="'+esc(query)+'">'+
      '<span class="sceneFxCount" role="status"></span></div><div class="sceneFxTabs">'+tabs+'</div><div class="sceneFxResults">Loading…</div>')
    const input=dialog.querySelector('.sceneFxBar input')
    input.addEventListener('input',()=>{query=input.value;render()})
    input.focus()
    dialog.querySelector('.sceneFxTabs').addEventListener('click',e=>{
      const tab=e.target.closest('[data-fx-scene]')
      if(tab){scope=tab.dataset.fxScene;render()}
    })
    try{
      const data=await sceneLibrary(readScene)
      if(ticket!==request||!dialog.contains(input))return
      list=data
      render()
    }catch(error){
      if(dialog.contains(input))dialog.querySelector('.sceneFxResults').textContent='Loading failed. '+error.message
    }
  }
  return {open}
}
