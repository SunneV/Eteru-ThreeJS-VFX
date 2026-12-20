import {gizmoLayout} from './gizmoLayout.js'
import {gizmoLabels} from './gizmoLabels.js'
import {pathGuides} from './pathGuides.js'

// The overlay owns its layout observer and DOM nodes. Event subscriptions
// share the lifetime of the pointer handlers registered by the viewport.
export function gizmoOverlay(options,events,invalidate) {
  const {canvas,overlayHost,getDoc,getDuration,onSelectLayer,onToggleSolo,onSeek} = options
  let labelOverlay = null,drawGuides=null
  let dragHudBadge = null

  const owner = overlayHost?.ownerDocument ?? globalThis.document
  if (overlayHost && owner) {
    labelOverlay = owner.createElement('div')
    labelOverlay.id = 'creativeViewportOverlay'
    labelOverlay.className = 'crViewportOverlay'
    labelOverlay.hidden = true
    overlayHost.appendChild(labelOverlay)
    drawGuides=pathGuides(labelOverlay)

    dragHudBadge = owner.createElement('div')
    dragHudBadge.className = 'crDragReadout paper'
    dragHudBadge.hidden = true
    overlayHost.appendChild(dragHudBadge)
  }
  const labels = labelOverlay && gizmoLabels(labelOverlay)
  const layout = gizmoLayout(canvas,labelOverlay,invalidate)
  function showOverlay(visible) {
    if (!labelOverlay || labelOverlay.hidden === !visible) return
    labelOverlay.hidden = !visible
    layout.reset()
  }
  function badge(text = '') {
    if (dragHudBadge) {
      dragHudBadge.hidden = !text
      dragHudBadge.textContent = text
    }
  }
  if (labelOverlay) {
    events.on(labelOverlay,'click', e => {
      const btn = e.target.closest('[data-cr-pin]')
      if (!btn) return
      const as = btn.dataset.crPin
      if (e.altKey) onToggleSolo?.(as)
      else onSelectLayer?.(as)
    })
    events.on(labelOverlay,'dblclick', e => {
      const btn = e.target.closest('[data-cr-pin]')
      if (!btn) return
      const rawDoc = getDoc?.()?.raw
      const layer = rawDoc?.layers?.find(l => l.as === btn.dataset.crPin)
      if (layer) {
        const dur = getDuration?.() || rawDoc.duration || 4
        onSeek?.((layer.at?.[0] ?? 0) * dur + 0.001)
      }
    })
  }
  function dispose() {
    layout.dispose()
    labelOverlay?.remove()
    dragHudBadge?.remove()
    labels?.dispose()
  }
  return {layout,labels,drawGuides,showOverlay,badge,dispose}
}
