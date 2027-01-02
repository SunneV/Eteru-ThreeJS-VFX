import {Vector3} from 'three'

// A label only overlaps its own cell and the eight neighbours. Retain the
// original first-placed tie break even when candidates span multiple cells.
function labelGrid() {
  const columns = new Map()
  let order = 0
  function place(x,y) {
    const col = Math.floor(x/106), row = Math.floor(y/24)
    if (!columns.has(col)) columns.set(col,new Map())
    const rows = columns.get(col)
    if (!rows.has(row)) rows.set(row,[])
    rows.get(row).push({x,y,order:order++})
  }
  function collision(x,y) {
    const col = Math.floor(x/106), row = Math.floor(y/24)
    let hit
    for (let i=-1;i<=1;i++) {
      const rows = columns.get(col+i)
      if (!rows) continue
      for (let j=-1;j<=1;j++) {
        const cell = rows.get(row+j)
        if (!cell) continue
        for (const p of cell) {
          if (hit && p.order >= hit.order) break
          if (Math.abs(p.x-x)<106 && Math.abs(p.y-y)<24) {hit=p;break}
        }
      }
    }
    return hit
  }
  return {place,collision}
}

function createLabel(host,name) {
  const el = host.ownerDocument.createElement('button')
  el.type = 'button'
  el.dataset.crPin = name
  el.innerHTML = '<i></i><b></b><small></small>'
  el.querySelector('b').textContent = name
  host.appendChild(el)
  return {el,small:el.querySelector('small')}
}

function updateLabel(label,item,x,y) {
  const {el,small} = label
  const badge = item.muted ? 'Muted' : !item.active ? '@ '+item.startSec+'s' : item.count>1 ? '×'+item.count : ''
  if (small.textContent !== badge) small.textContent = badge
  if (small.hidden !== !badge) small.hidden = !badge
  if (el.hidden) el.hidden = false
  const className = 'crPinLabel'+(item.selected ? ' selected' : '')+(!item.active ? ' ghost' : '')
  if (el.className !== className) el.className = className
  const left = x.toFixed(1)+'px', top = y.toFixed(1)+'px'
  if (label.left !== left) el.style.left = label.left = left
  if (label.top !== top) el.style.top = label.top = top
  if (label.color !== item.color) el.style.setProperty('--pin-col',label.color = item.color)
}

export function gizmoLabels(overlay) {
  const labels = new Map(), v = new Vector3()
  function project(data,camera,layout,{names,hoveredLayer,tool,hidden}) {
    const {rect,view,hud} = layout
    if (!camera || !rect?.width || !rect.height) return
    const grid = labelGrid(), shown = new Set(), pivots = new Map()
    data.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(b.as===hoveredLayer)-Number(a.as===hoveredLayer))
    for (const item of data) {
      if (hidden) break
      if (tool==='path' && item.selected) continue
      // Only siblings in the same group can occupy a shared pivot.
      if (item.group) {
        if (!pivots.has(item.group)) pivots.set(item.group,[])
        const siblings = pivots.get(item.group)
        if (siblings.some(p => p.distanceToSquared(item.pos)<.0025)) continue
        siblings.push(item.pos)
      }
      v.copy(item.pos).project(camera)
      if (Math.abs(v.z) > 1) continue
      const extended = item.selected && tool!=='select'
      const x = rect.left + (.5 + .5*v.x)*rect.width - (extended ? 71 : 0)
      let y = rect.top + (.5 - .5*v.y)*rect.height - (extended ? 39 : 14)
      for (let pass=0;pass<6;pass++) {
        const hit = grid.collision(x,y)
        if (!hit) break
        y = hit.y-25
      }
      if (x<rect.left+42 || x>rect.right-42 || y<rect.top+55 || y>rect.bottom-12) continue
      if (hud.some(b => x>=b.left-44 && x<=b.right+44 && y>=b.top-8 && y<=b.bottom+23)) continue
      grid.place(x,y)
      shown.add(item.as)
      if (!labels.has(item.as)) labels.set(item.as,createLabel(overlay,item.as))
      updateLabel(labels.get(item.as),item,x-view.left,y-view.top)
    }
    for (const [name,{el}] of labels) if (!shown.has(name)) {
      if (!names.has(name)) {
        el.remove()
        labels.delete(name)
      } else if (!el.hidden) el.hidden = true
    }
  }
  return {project,dispose:() => labels.clear()}
}
