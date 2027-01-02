import {listeners} from './listeners.js'

const panels = ['#score','#studioProBar','#creativeInspector','#creativeToolbelt','#creativeShelf','#hud .wsDock']

// Canvas, SVG and labels use the same viewport coordinates. Read every rect
// together, before writing any guide attributes or label positions.
export function gizmoLayout(canvas,overlay,invalidate) {
  const document = canvas?.ownerDocument
  const view = document?.defaultView
  const events = listeners()
  let latest = null
  function reset() {
    if (!latest) return
    latest = null
    invalidate()
  }
  const observe = view?.ResizeObserver && view?.MutationObserver
  const sizes = observe && new view.ResizeObserver(reset)
  const changes = observe && new view.MutationObserver(reset)
  let targets = new Set<Element>()
  if (observe) {
    events.on(view,'resize',reset)
    events.on(view,'scroll',reset,true)
  }
  function watch(hud) {
    const next = new Set([canvas,overlay,...hud].filter(Boolean))
    for (const el of targets) if (!next.has(el)) sizes.unobserve(el)
    for (const el of next) if (!targets.has(el)) sizes.observe(el)
    targets = next
    // Styles move floating panels without resizing them. Watch their
    // containers for replacement too, but skip writes inside SVG and labels.
    const containers = new Set<Element>()
    for (const el of targets) {
      for (let p = el.parentElement; p && !containers.has(p); p = p.parentElement) containers.add(p)
    }
    changes.disconnect()
    for (const el of new Set([...containers,...targets])) {
      changes.observe(el,{
        childList:containers.has(el),
        attributeFilter:['class','style','hidden','data-dock-side','data-mode']
      })
    }
  }
  function read() {
    if (observe && latest && !changes.takeRecords().length) return latest
    const hud = overlay ? panels.map(sel => document?.querySelector?.(sel)).filter(Boolean) : []
    if (observe) watch(hud)
    latest = {
      rect:canvas?.getBoundingClientRect?.(),
      view:overlay?.getBoundingClientRect(),
      hud:hud.filter(el => !el.hidden).map(el => el.getBoundingClientRect())
    }
    return latest
  }
  function dispose() {
    sizes?.disconnect()
    changes?.disconnect()
    events.dispose()
    targets.clear()
    latest = null
  }
  return {read,reset,dispose}
}
