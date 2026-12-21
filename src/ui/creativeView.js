import {languageSlot} from './languageMenu.js'
import {t} from '../i18n/runtime.js'
import {escapeHtml as esc,updateMarkup,translatedHtml as th} from './dom.js'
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
      <div id="creativeToolbelt" class="paper crToolbelt" role="toolbar">
        <div class="crTools"></div>
        ${languageSlot}
      </div>
      <div class="crPaneSwitch paper">
        <button type="button" aria-controls="creativeShelf" data-pane="creativeShelf"></button>
        <button type="button" aria-controls="creativeInspector" data-pane="creativeInspector"></button>
      </div>
      <div class="crPaneArea">
        <section id="creativeShelf" class="paper crShelf"></section>
        <aside id="creativeInspector" class="paper crInspector"></aside>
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
  return `<header class="crHead" title="${th('creative.dragDock')}">${dockTools()}<strong>${th('creativeCamera.camera')}</strong>
    <button data-cr="camera:reset" title="${th('creativeCamera.reset')}">${icon('restart')}</button></header>
    <div class="crBody">
      ${framePanel(frame,slider)}
      <div class="crSection"><h4>${th('creativeCamera.contact')}</h4>
        ${slider('shot:at',t('creativeCamera.impact'),s.at*doc.duration,.01*doc.duration,.99*doc.duration,.001,'s')}
        ${slider('shot:holdMs',t('creativeCues.hitStop'),s.holdMs,0,500,1,' ms')}
        <div class="crCameraActions"><button data-cr="camera:set">${th('creativeCamera.playhead')}</button>
        <button data-cr="camera:seek">${th('creativeCamera.go')}</button></div>
      </div>
      <div class="crSection"><h4>${th('creativeCamera.motion')}</h4>
        ${slider('shot:travel',t('creativeCamera.lens'),s.travel*100,0,150,1,'%')}
        ${slider('shot:shake',t('creativeCamera.shift'),s.shake*100,0,150,1,'%')}
        ${slider('shot:impactBlur',t('creativeCamera.blur'),s.impactBlur*100,0,100,1,'%')}
      </div>
    </div>${resizeTools()}`
}

export function createCreativeView({find,rawDoc,layout,projects,ensureSelection,gizmos,camera,selection}){
  function renderToolbelt() {
    const {cameraMode,tool,guides}=camera
    const belt = find('#creativeToolbelt')
    if (!belt) return
    belt.setAttribute('aria-label',t('creative.tools'))
    find('[data-pane="creativeShelf"]').textContent=t('creativeShelf.title')
    find('[data-pane="creativeInspector"]').textContent=cameraMode?t('creativeCamera.camera'):t('creative.inspector')
    find('#creativeShelf').setAttribute('aria-label',t('creative.library'))
    find('#creativeInspector').setAttribute('aria-label',t('creative.inspectorTitle'))
    const curTool = gizmos?.tool || 'move'
    const isXray = Boolean(gizmos?.xray)
    const isSnap = Boolean(gizmos?.gridSnap)
    const isDummy = Boolean(gizmos?.showDummy)
    const toolBtn = (id, label, key) =>
      `<button type="button" class="crBeltBtn ${curTool === id ? 'active' : ''}" data-cr="tool:${id}" aria-label="${label}" aria-pressed="${curTool === id}" title="${label} (${key})">${icon(id)}<kbd>${key}</kbd></button>`

    const controls = (cameraMode?cameraTools(tool,guides):
      `<button type="button" class="crBeltBtn crXrayBtn ${isXray ? 'active' : ''}" data-cr="xray" aria-label="${th('creative.xray')}" aria-pressed="${isXray}" title="${th('creative.toggleXray')}">${icon(isXray?'eye':'hiddenEye')}<kbd>X</kbd></button>` +
      `<span class="crSep"></span>` +
      `<div class="crToolGroup" role="group" aria-label="${th('creative.gizmoMode')}">` +
        toolBtn('select', th('creative.select'), '1') +
        toolBtn('move', th('creative.move'), '2') +
        toolBtn('rotate', th('creative.angle'), '3') +
        toolBtn('scale', th('creative.scale'), '4') +
        toolBtn('path', th('creative.path'), 'P') +
      `</div>` +
      `<span class="crSep"></span>` +
      `<button type="button" class="crBeltBtn ${isSnap ? 'active' : ''}" data-cr="snap" aria-pressed="${isSnap}" title="${th('creative.snapTip')}" aria-label="${th('creative.snap')}">${icon('grid')}</button>` +
      `<button type="button" class="crBeltBtn ${isDummy ? 'active' : ''}" data-cr="dummy" aria-pressed="${isDummy}" title="${th('creative.dummiesTip')}" aria-label="${th('creative.dummies')}">${icon('mannequin')}</button>` +
      `<span class="crSep"></span>` +
      `<button type="button" class="crBeltBtn" data-cr="unpackLayer" aria-label="${th('creative.unpack')}" title="${th('creative.unpackTip')}">${icon('layers')}</button>`) +
      `<button type="button" class="crBeltBtn" data-cr="newBlank" aria-label="${th('creative.newComposition')}" title="${th('creative.newProject')}">${icon('file')}<span>${th('creative.create')}</span></button>` +
      `<button type="button" class="crBeltBtn" data-cr="saveProject" aria-label="${th('history.saveTo')}" title="${th('creative.saveTip')}">${icon('save')}<span data-save-status>${esc(projects?.status??t('history.save'))}</span></button>`+
      `<button type="button" class="crBeltBtn" data-layout-reset title="${th('creative.restoreLayoutTip')}" aria-label="${th('creative.restoreLayout')}">${icon('focus')}</button>`
    updateMarkup(belt.querySelector('.crTools'),controls)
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
      insp.innerHTML = `<header class="crHead"><strong>${th('creative.studio')}</strong></header><div class="crBody"><p class="crEmpty">${th('creative.selectFirst').replace('{new}',`<b>${th('creative.create')}</b>`)}</p></div>`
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
      insp.innerHTML=`<header class="crHead">${dockTools()}<strong>${th('creative.inspector')}</strong></header>
        <div class="crBody"><div class="crSection"><label class="crTextRow">${th('history.name')}<input class="inp" data-cr-field="docName" value="${esc(doc.name)}"></label></div>
          <p class="crEmpty">${th('creative.dragPreset')}</p>${timingEditor(doc,esc,icon)}</div>${resizeTools()}`
      layout?.update()
      return
    }
    if (inspectorCollapsed) {
      insp.classList.add('collapsed')
      insp.innerHTML = `<header class="crHead" title="${th('creative.dragMove')}">${dockTools()}<strong>${esc(layer?.as || t('creative.inspector'))}</strong><button type="button" class="flat" data-cr="collapse" title="${th('creative.expandInspector')}">▾</button></header>`
      layout?.update()
      return
    }
    insp.classList.remove('collapsed')

    const layerPills = doc.layers.map((l, idx) => {
      const col = trackColor(idx)
      const isSel = l.as === layer?.as||selectedTracks.has(l.as)
      return `<button type="button" class="crLayerPill ${isSel?'selected':''} ${l.mute?'muted':''}" data-cr="selectLayer:${esc(l.as)}" style="--l-col:${col}" aria-label="${esc(l.as)}" aria-pressed="${isSel}" title="${idx+1} · ${esc(l.as)} · ${th('creative.multiSelect')}"><i></i></button>`
    }).join('')

    const tabBody=inspectorTab(activeTab,doc,layer,gizmos)

    insp.innerHTML = `
      <header class="crHead" title="${th('creative.dragReset')}">
        ${dockTools()}<strong>${th('creative.inspector')}</strong>
        <span class="crCountBadge">${th('creative.layers',{count:doc.layers.length},doc.layers.length)}</span>
        <button type="button" class="flat" data-cr="collapse" title="${th('creative.collapseInspector')}">▴</button>
      </header>
      ${layer?.group?`<div class="crGroupHead">${icon('layers')}<b>${esc(layer.group)}</b>
        <button data-cr="groupSolo" title="${th('creative.soloEffect')}" aria-label="${th('creative.soloEffect')}" aria-pressed="${doc.layers.filter(l=>l.group===layer.group).every(l=>l.solo)}">${icon('solo')}</button>
        <button data-cr="groupMute" title="${th('creative.toggleGroup')}" aria-label="${th('creative.toggleGroup')}">${icon(doc.layers.some(l=>l.group===layer.group&&!l.mute)?'eye':'hiddenEye')}</button></div>`:''}
      <div class="crLayerStrip">${layerPills}</div>
      <div class="crMergeRow">
        ${layer.composition?`<button data-cr="split">${th('creative.splitGroup')}</button>`:''}
        ${selectedTracks.size>1?`<button data-cr="merge">${th('creative.mergeSelected',{count:selectedTracks.size})}</button>`:
          (layer.group&&doc.layers.filter(l=>l.group===layer.group).length>1?`<button data-cr="merge" title="${th('creative.mergeGroupTip')}">${th('creative.mergeGroup')}</button>`:'')+
          (doc.layers.length>1&&doc.layers.some(l=>!layer.group||l.group!==layer.group)?`<button data-cr="merge:all" title="${th('creative.mergeTip')}">${th('creative.mergeAll')}</button>`:'')}
      </div>
      ${layer ? `<div class="crLayerActions">
        ${[['muteLayer',layer.mute?'hiddenEye':'eye',layer.mute?th('creative.showTrack'):th('creative.hideTrack'),layer.mute],['soloLayer','solo',th('creative.soloTrack'),layer.solo],
          ['dupLayer','copy',th('creative.cloneTrack')],['moveOrder:up','up',th('creative.earlier')],
          ['moveOrder:down','down',th('creative.later')],['delLayer','trash',th('creative.deleteLayer')]].map(([key,glyph,label,on])=>
          `<button type="button" class="seg ${on?'active':''} ${key==='delLayer'?'crDanger':''}" data-cr="${key}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`).join('')}
      </div>` : ''}
      <nav class="crTabs" role="tablist" aria-label="${th('creative.sections')}">
        <button type="button" role="tab" aria-selected="${activeTab === 'layer'}" class="${activeTab === 'layer' ? 'active' : ''}" data-cr="tab:layer">${th('creative.layer')}</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'motion'}" class="${activeTab === 'motion' ? 'active' : ''}" data-cr="tab:motion">${th('creative.motion')}</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'color'}" class="${activeTab === 'color' ? 'active' : ''}" data-cr="tab:color">${th('creative.color')}</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'director'}" class="${activeTab === 'director' ? 'active' : ''}" data-cr="tab:director">${th('creative.beats')}</button>
      </nav>
      <div class="crBody">${tabBody}</div>${resizeTools()}
    `
    find('.crBody').scrollTop=scroll||0
    const strip=find('.crLayerStrip'),pill=Array.from(strip.children).find(b=>b.dataset.cr==='selectLayer:'+layer.as)
    if(pill)strip.scrollLeft=Math.max(0,pill.offsetLeft-strip.offsetLeft-strip.clientWidth/2)
    layout?.update()
  }

  return {renderToolbelt,renderInspector}
}
