import {editField} from './creativeFields.js'
import {hexColor} from './dom.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

// Range changes preview edits immediately. Commit a single document when
// the value is finalized, including values typed into precise controls.
export function bindCreativeInputs(events,root,{camera,shelf,gizmos,getStage,find,rawDoc,ensureSelection,
  onPreviewDoc,onLiveRecolor,onCommitDoc,render,renderInspector,updateWindow}){
  const {readFrame,fraction}=camera
  events.on(root,'input', handleInput)
  events.on(root,'change', handleChange)
  events.on(root,'keydown',e=>{
    if(e.target.matches('[data-precise],[data-path-axis],input[data-cr-field]:not([type=range]):not([type=color])')){
      if(e.key==='Escape'){e.stopPropagation();e.target.value=e.target.defaultValue;e.target.blur()}
      if(e.key==='Enter'){e.preventDefault();e.target.blur()}
    }
  })

  function handleInput(e) {
    const el = e.target
    if (el.id === 'crShelfQuery') {
      shelf.search(el.value)
      return
    }
    const field = el.dataset?.crField
    if (!field) return
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return

    if (el.type === 'range') {
      const min = Number(el.min) || 0, max = Number(el.max) || 1
      const pct = (((Number(el.value) - min) / Math.max(1e-6, max - min)) * 100).toFixed(1) + '%'
      el.style.setProperty('--pct', pct)
    }
    const outEl = el.closest('.crSliderRow')?.querySelector('[data-precise]')
    if(outEl)outEl.value=el.value

    const value = el.type === 'checkbox' ? el.checked : el.value
    const next = editField(doc,ensureSelection(doc),field,value,{readFrame,fraction})

    if(field.startsWith('shot:')||field.startsWith('frame:')){
      camera.setEditing(true)
      getStage()?.setShot?.(next.cameraTrack)
      return
    }
    if (field.startsWith('dir:') && onLiveRecolor) {
      onLiveRecolor(next.colorDirector, next)
      const grad = find('.crMasterGradient')
      if (grad) grad.style.background = `linear-gradient(90deg, ${next.palette.map(hexColor).join(', ')})`
      return
    }
    onPreviewDoc?.(next)
  }

  async function handleChange(e) {
    const el = e.target
    if(el.id==='crInsert'){
      shelf.setDropTarget(el.value)
      updateWindow()
      return
    }
    if(el.matches('[data-path-axis]')){
      if(el.value!==''&&el.validity.valid)gizmos?.pathAction('coord',[Number(el.dataset.pathAxis),Number(el.value)])
      render();return
    }
    const field = el.dataset?.crField??el.dataset?.precise
    if (!field) return
    if(el.hasAttribute('data-precise')){
      if(el.value===''||!Number.isFinite(+el.value)){el.value=el.defaultValue;return}
      el.value=clamp(+el.value,+el.min,+el.max)
    }
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return
    const before = doc
    camera.setEditing(false)
    const value = el.type === 'checkbox' ? el.checked : el.value
    const next = editField(doc,ensureSelection(doc),field,value,{readFrame,fraction})
    await onCommitDoc?.(next, before)
    renderInspector()
  }
}

// Holding comparison temporarily bypasses the director. Restore it on
// release, pointer cancellation, leaving the workspace or shutdown.
export function bindCreativePointers(events,root,{
  camera,pauseCamera,previewCamera,onDragging,onPreviewDoc,onLiveRecolor,rawDoc
}){
  let compareSnapshot=null
  function startAbCompare() {
    const doc = rawDoc()
    if (!doc || compareSnapshot) return
    compareSnapshot = doc
    const clean = {...doc}
    if (doc.colorDirector) clean.colorDirector = {...doc.colorDirector,enabled:false}
    onPreviewDoc?.(clean)
  }

  function stopAbCompare() {
    if (!compareSnapshot) return
    const restore = compareSnapshot
    compareSnapshot = null
    onLiveRecolor?.(restore.colorDirector)
  }

  events.on(root,'pointerdown', e => {
    if(camera.cameraMode&&e.target.closest('#creativeInspector input,#creativeInspector select')){
      pauseCamera?.()
      previewCamera?.()
    }
    if(e.target.matches('input[type="range"]'))onDragging?.(true)
    if (e.target.closest('[data-cr="abCompare"]')) startAbCompare()
  })
  for(const name of ['pointerup','pointercancel'])events.on(root,name,()=>{
    onDragging?.(false)
    stopAbCompare()
  })
  events.on(root,'pointerleave', e => {
    if (compareSnapshot && e.target === root) stopAbCompare()
  })
  return stopAbCompare
}
