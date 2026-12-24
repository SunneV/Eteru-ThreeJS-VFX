// Aliases share a handler. Detect collisions once at startup and keep
// user-supplied action names outside the object prototype chain.
export function actionMap(...groups){
  const commands=new Map()
  for(const group of groups){
    for(const [aliases,handler] of Object.entries(group)){
      for(const name of aliases.split(' ')){
        if(commands.has(name))throw Error('Duplicate editor action '+name)
        commands.set(name,handler)
      }
    }
  }
  return commands
}

// Graph and layer names can contain colons. Keep the unparsed suffix
// available to commands that address those items.
export function parseAction(action){
  const first=action.indexOf(':')
  if(first<0)return {action,name:action,key:undefined,value:'',tail:''}
  const name=action.slice(0,first),tail=action.slice(first+1)
  const second=tail.indexOf(':')
  const key=second<0?tail:tail.slice(0,second)
  const value=second<0?'':tail.slice(second+1)
  return {action,name,key,value,tail}
}

const shortcuts={'i':'markIn','o':'markOut','p':'rangeLoop','t':'foldTime','j':'jsIndex','n':'drawer:nodes','d':'drawer:debug',' ':'toggle','r':'restart','l':'random','k':'catalog','g':'stills','c':'view','m':'sound','?':'guide','0':'resetView','+':'in','=':'in','-':'out','f':'full','h':'hide'}
export function editorShortcut(key){
  return Object.hasOwn(shortcuts,key)?shortcuts[key]:null
}

export function bindEditorPointerActions(events,{curtain,menu,closeModal,closePop,handle}){
  const document=curtain.ownerDocument
  events.on(document,'click',e=>{
    if(e.target===curtain){closeModal();return}
    const openCr=e.target.closest?.('[data-open-creative]')
    if(openCr){e.preventDefault();e.stopPropagation();handle('openCreative:'+openCr.dataset.openCreative);return}
    const expandGraph=e.target.closest?.('[data-expand-graph]')
    if(expandGraph){handle('openGraph:'+expandGraph.dataset.expandGraph);return}
    const action=e.target.closest('[data-act]')?.dataset.act
    if(action)handle(action)
    else if(!menu.contains(e.target))closePop()
  })
  events.on(document,'pointerdown',e=>{
    if(!menu.contains(e.target)&&!e.target.closest('#quality,#speed,#phaseName,#btnDemos'))closePop()
  })
}
