import {escapeHtml as esc,updateMarkup} from './dom.js'
import {icon} from './icons.js'
import {trackColor} from './trackColor.js'
import {compositionShot} from '../engine/impactMotion.js'
import {slider,inspectorTab} from './creativeInspector.js'
import {bindCreativeLayout,dockTools,resizeTools} from './creativeLayout.js'
import {timingEditor} from './creativeCues.js'
import {cameraTools,framePanel} from './cameraEditor.js'

export function mountCreativeView(stageEl){
  let layout
  const root = typeof document !== 'undefined' ? document.createElement('div') : null
  const imageInput = typeof document !== 'undefined' ? document.createElement('input') : null

  if (root && stageEl) {
    root.id = 'creativeStudioUI'
    root.className = 'crRoot'
    root.hidden = true
    root.innerHTML = `
      <div id="creativeToolbelt" class="paper crToolbelt" role="toolbar" aria-label="Creative 3D Tools"></div>
      <div class="crPaneArea">
        <section id="creativeShelf" class="paper crShelf" aria-label="Effect library"></section>
        <aside id="creativeInspector" class="paper crInspector" aria-label="Creative Layer & Color Inspector"></aside>
      </div>
    `
    stageEl.appendChild(root)

    imageInput.type = 'file'
    imageInput.accept = 'image/*'
    imageInput.hidden = true
    root.appendChild(imageInput)
    layout=bindCreativeLayout(root)
  }
  return {root,imageInput,layout}
}

function cameraPanel(doc,frame){
  const s=compositionShot(doc)
  return `<header class="crHead" title="Drag to dock">${dockTools}<strong>Camera</strong>
    <button data-cr="camera:reset" title="Reset camera settings">${icon('restart')}</button></header>
    <div class="crBody">
      ${framePanel(frame,slider)}
      <div class="crSection"><h4>Contact</h4>
        ${slider('shot:at','Impact time',s.at*doc.duration,.01*doc.duration,.99*doc.duration,.001,'s')}
        ${slider('shot:holdMs','Hit stop',s.holdMs,0,500,1,' ms')}
        <div class="crCameraActions"><button data-cr="camera:set">Use playhead</button>
        <button data-cr="camera:seek">Go to impact</button></div>
      </div>
      <div class="crSection"><h4>Camera motion</h4>
        ${slider('shot:travel','Lens angle',s.travel*100,0,150,1,'%')}
        ${slider('shot:shake','Camera shift',s.shake*100,0,150,1,'%')}
        ${slider('shot:impactBlur','Impact blur',s.impactBlur*100,0,100,1,'%')}
      </div>
    </div>${resizeTools}`
}

export function createCreativeView({find,rawDoc,layout,projects,ensureSelection,gizmos,camera,selection}){
  function renderToolbelt() {
    const {cameraMode,tool,guides}=camera
    const belt = find('#creativeToolbelt')
    if (!belt) return
    const curTool = gizmos?.tool || 'move'
    const isXray = Boolean(gizmos?.xray)
    const isSnap = Boolean(gizmos?.gridSnap)
    const isDummy = Boolean(gizmos?.showDummy)
    const toolBtn = (id, label, key) =>
      `<button type="button" class="crBeltBtn ${curTool === id ? 'active' : ''}" data-cr="tool:${id}" aria-label="${label}" aria-pressed="${curTool === id}" title="${label} (${key})">${icon(id)}<kbd>${key}</kbd></button>`

    const controls = (cameraMode?cameraTools(tool,guides):
      `<button type="button" class="crBeltBtn crXrayBtn ${isXray ? 'active' : ''}" data-cr="xray" aria-label="X-Ray" aria-pressed="${isXray}" title="Toggle 3D X-Ray Layers (X)">${icon(isXray?'eye':'hiddenEye')}<kbd>X</kbd></button>` +
      `<span class="crSep"></span>` +
      `<div class="crToolGroup" role="group" aria-label="3D Gizmo Mode">` +
        toolBtn('select', 'Select', '1') +
        toolBtn('move', 'Move', '2') +
        toolBtn('rotate', 'Angle', '3') +
        toolBtn('scale', 'Scale', '4') +
        toolBtn('path', 'Path', 'P') +
      `</div>` +
      `<span class="crSep"></span>` +
      `<button type="button" class="crBeltBtn ${isSnap ? 'active' : ''}" data-cr="snap" aria-pressed="${isSnap}" title="Snap to 0.25 m and 15° (Shift)" aria-label="Grid snap">${icon('grid')}</button>` +
      `<button type="button" class="crBeltBtn ${isDummy ? 'active' : ''}" data-cr="dummy" aria-pressed="${isDummy}" title="Caster and target dummies" aria-label="Dummies">${icon('mannequin')}</button>` +
      `<span class="crSep"></span>` +
      `<button type="button" class="crBeltBtn" data-cr="unpackLayer" aria-label="Unpack" title="Unpack into editable blocks">${icon('layers')}</button>`) +
      `<button type="button" class="crBeltBtn" data-cr="newBlank" aria-label="New composition" title="New empty project">${icon('file')}<span>New</span></button>` +
      `<button type="button" class="crBeltBtn" data-cr="saveProject" aria-label="Save to My FX" title="Save to My FX (Ctrl+S)">${icon('save')}<span data-save-status>${esc(projects?.status??'Save')}</span></button>`+
      `<button type="button" class="crBeltBtn" data-layout-reset title="Reset panel positions and timeline height" aria-label="Reset workspace layout">${icon('focus')}</button>`
    updateMarkup(belt,controls)
  }

  function renderInspector() {
    const {cameraMode,readFrame,syncCamera}=camera
    const {selectedLayer,selectedTracks,activeTab,inspectorCollapsed}=selection()
    const insp = find('#creativeInspector')
    if (!insp) return
    const key=cameraMode?'camera':selectedLayer+'/'+activeTab
    const scroll=insp.dataset.content===key?find('.crBody')?.scrollTop:0
    insp.dataset.content=key
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') {
      insp.innerHTML = `<header class="crHead"><strong>Creative Studio</strong></header><div class="crBody"><p class="crEmpty">Select any preset or click <b>New</b> to build a multi-layer effect.</p></div>`
      return
    }
    const layer = ensureSelection(doc)
    if(cameraMode){
      insp.classList.remove('collapsed')
      insp.innerHTML=cameraPanel(doc,readFrame())
      syncCamera()
      find('.crBody').scrollTop=scroll||0
      layout?.update()
      return
    }
    if(!layer){
      insp.classList.remove('collapsed')
      insp.innerHTML=`<header class="crHead">${dockTools}<strong>Inspector</strong></header>
        <div class="crBody"><div class="crSection"><label class="crTextRow">Project name<input class="inp" data-cr-field="docName" value="${esc(doc.name)}"></label></div>
          <p class="crEmpty">Drag a preset, block or part onto the grid.</p>${timingEditor(doc,esc,icon)}</div>${resizeTools}`
      layout?.update()
      return
    }
    if (inspectorCollapsed) {
      insp.classList.add('collapsed')
      insp.innerHTML = `<header class="crHead" title="Drag to move">${dockTools}<strong>${esc(layer?.as || 'Inspector')}</strong><button type="button" class="flat" data-cr="collapse" title="Expand inspector">▾</button></header>`
      layout?.update()
      return
    }
    insp.classList.remove('collapsed')

    const layerPills = doc.layers.map((l, idx) => {
      const col = trackColor(idx)
      const isSel = l.as === layer?.as||selectedTracks.has(l.as)
      return `<button type="button" class="crLayerPill ${isSel?'selected':''} ${l.mute?'muted':''}" data-cr="selectLayer:${esc(l.as)}" style="--l-col:${col}" aria-label="${esc(l.as)}" aria-pressed="${isSel}" title="${idx+1} · ${esc(l.as)} · Ctrl-click to select multiple"><i></i></button>`
    }).join('')

    const tabBody=inspectorTab(activeTab,doc,layer,gizmos)

    insp.innerHTML = `
      <header class="crHead" title="Drag header to move · Double-click to reset">
        ${dockTools}<strong>Inspector</strong>
        <span class="crCountBadge">${doc.layers.length} layer${doc.layers.length === 1 ? '' : 's'}</span>
        <button type="button" class="flat" data-cr="collapse" title="Fold inspector">▴</button>
      </header>
      ${layer?.group?`<div class="crGroupHead">${icon('layers')}<b>${esc(layer.group)}</b>
        <button data-cr="groupSolo" title="Solo this effect" aria-label="Solo this effect" aria-pressed="${doc.layers.filter(l=>l.group===layer.group).every(l=>l.solo)}">${icon('solo')}</button>
        <button data-cr="groupMute" title="Toggle entire group" aria-label="Toggle entire group">${icon(doc.layers.some(l=>l.group===layer.group&&!l.mute)?'eye':'hiddenEye')}</button></div>`:''}
      <div class="crLayerStrip">${layerPills}</div>
      <div class="crMergeRow">
        ${layer.composition?'<button data-cr="split">Split group</button>':''}
        ${selectedTracks.size>1?`<button data-cr="merge">Merge selected (${selectedTracks.size})</button>`:
          (layer.group&&doc.layers.filter(l=>l.group===layer.group).length>1?'<button data-cr="merge" title="Merge this effect into one editable clip">Merge group</button>':'')+
          (doc.layers.length>1&&doc.layers.some(l=>!layer.group||l.group!==layer.group)?'<button data-cr="merge:all" title="Ctrl-click layer names to merge a selection">Merge all</button>':'')}
      </div>
      ${layer ? `<div class="crLayerActions">
        ${[['muteLayer',layer.mute?'hiddenEye':'eye',layer.mute?'Show track':'Hide track',layer.mute],['soloLayer','solo','Solo track',layer.solo],
          ['dupLayer','copy','Clone this track only (Ctrl+D)'],['moveOrder:up','up','Move layer earlier'],
          ['moveOrder:down','down','Move layer later'],['delLayer','trash','Delete layer']].map(([key,glyph,label,on])=>
          `<button type="button" class="seg ${on?'active':''} ${key==='delLayer'?'crDanger':''}" data-cr="${key}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`).join('')}
      </div>` : ''}
      <nav class="crTabs" role="tablist" aria-label="Creative Inspector Sections">
        <button type="button" role="tab" aria-selected="${activeTab === 'layer'}" class="${activeTab === 'layer' ? 'active' : ''}" data-cr="tab:layer">Layer</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'motion'}" class="${activeTab === 'motion' ? 'active' : ''}" data-cr="tab:motion">Motion</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'color'}" class="${activeTab === 'color' ? 'active' : ''}" data-cr="tab:color">Color</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'director'}" class="${activeTab === 'director' ? 'active' : ''}" data-cr="tab:director">Beats</button>
      </nav>
      <div class="crBody">${tabBody}</div>${resizeTools}
    `
    find('.crBody').scrollTop=scroll||0
    const strip=find('.crLayerStrip'),pill=Array.from(strip.children).find(b=>b.dataset.cr==='selectLayer:'+layer.as)
    if(pill)strip.scrollLeft=Math.max(0,pill.offsetLeft-strip.offsetLeft-strip.clientWidth/2)
    layout?.update()
  }

  return {renderToolbelt,renderInspector}
}
