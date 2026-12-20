// Toolbar clicks and keyboard shortcuts share the current inspector selection.
export function createCreativeActions({
  selection,isActive,rawDoc,ensureSelection,gizmos,documents,camera,shelf,openProject,
  onSelectLayer,edit,imageInput,find,render,renderInspector,renderToolbelt
}){
  const {selectedTracks}=selection
  const {projectAction,unpackLayer,nameProject}=documents
  const {renderShelf,focusLibrary}=shelf
  const {cameraAction}=camera

  async function handleClick(e) {
    const btn = e.target.closest('[data-cr]')
    if (!btn) return
    const rawAct = btn.dataset.cr
    const [act, key, arg2] = rawAct.split(':')
    const arg=act==='selectLayer'?rawAct.slice('selectLayer:'.length):key
    const doc = rawDoc()
    if(act==='pathAction'){gizmos?.pathAction(arg,arg2);render();return}
    if(act==='shelfMode')return shelf.changeMode(arg)
    if(act==='partsOf')return shelf.changeMode('parts',arg)
    if(act==='addPart')return shelf.insertPart(arg)
    if(act==='addPreset')return shelf.addPresetLayerById(+arg)
    if(documents.handles(act))return projectAction(act,arg)
    if (act === 'xray') {
      gizmos?.setXray(!gizmos.xray)
      renderToolbelt()
      return
    }
    if (act === 'tool') {
      gizmos?.setTool(arg)
      if(arg!=='select'&&!gizmos?.xray)gizmos?.setXray(true)
      if(arg==='path'){selection.activeTab='motion';selection.inspectorCollapsed=false;renderInspector()}
      renderToolbelt()
      return
    }
    if (act === 'snap') {
      gizmos?.setGridSnap(!gizmos.gridSnap)
      renderToolbelt()
      return
    }
    if (act === 'dummy') {
      gizmos?.setShowDummy(!gizmos.showDummy)
      renderToolbelt()
      return
    }
    if (act === 'shelf') {
      shelf.toggle()
      renderToolbelt()
      renderShelf()
      return
    }
    if (act === 'dropAt') {
      shelf.setDropTarget(arg)
      renderShelf()
      return
    }
    if (act === 'addBlock') {
      await shelf.addBlockToComposition(arg)
      return
    }
    if (act === 'newBlank') {
      selection.selectedLayer=null;selection.activeTab='layer';shelf.reset()
      await openProject()
      return
    }
    if(act==='unpackLayer')return unpackLayer(doc)
    if (act === 'collapse') {
      selection.inspectorCollapsed = !selection.inspectorCollapsed
      renderInspector()
      return
    }
    if (act === 'tab') {
      selection.activeTab = arg
      if(arg==='motion'){gizmos?.setTool('path');gizmos?.setXray(true);renderToolbelt()}
      renderInspector()
      return
    }
    if (act === 'selectLayer') {
      if(e.ctrlKey||e.metaKey||e.shiftKey){
        if(selection.selectedLayer)selectedTracks.add(selection.selectedLayer)
        if(selectedTracks.has(arg))selectedTracks.delete(arg)
        else selectedTracks.add(arg)
        renderInspector()
        return
      }
      selectedTracks.clear()
      onSelectLayer(arg)
      renderInspector()
      return
    }
    if (!doc || doc.level !== 'composition') return

    const layer=ensureSelection(doc)
    if(act==='camera')return cameraAction(doc,arg)
    if(act==='extractImg'){imageInput?.click();return}
    return edit(doc,layer,act,arg,arg2)
  }

  function handleKey(e) {
    if (!isActive()) return false
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
      e.preventDefault();nameProject(null,false);return true
    }
    if (e.target.matches?.('input,select,textarea')) return false
    if(camera.cameraMode&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      const action=e.shiftKey&&e.key.toLowerCase()==='k'?'key':{1:'orbit',2:'pan',3:'zoom',4:'grid',Delete:'delete'}[e.key]
      if(action){e.preventDefault();find('[data-cr="camera:'+action+'"]')?.click();return true}
    }
    if(gizmos?.handleKey?.(e)){render();return true}
    const k = e.key.toLowerCase()
    if (k === 'x'&&!e.ctrlKey&&!e.metaKey&&!e.altKey) {
      gizmos?.setXray(!gizmos.xray)
      renderToolbelt()
      return true
    }
    if ((e.ctrlKey || e.metaKey) && k === 'd') {
      e.preventDefault()
      find('[data-cr="dupLayer"]')?.click()
      return true
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const tool={1:'select',2:'move',3:'rotate',4:'scale',q:'select',e:'rotate',p:'path'}[k]
      if (tool&&!e.shiftKey||e.shiftKey&&(k==='p'||k==='r')) {
        e.preventDefault()
        find('[data-cr="tool:'+(tool||'scale')+'"]')?.click()
        return true
      }
      if (k === 'b'||k==='k') { e.preventDefault();focusLibrary();return true }
      if (e.key === 'Delete') { find('[data-cr="delLayer"]')?.click(); return true }
    }
    return false
  }

  return {handleClick,handleKey}
}
