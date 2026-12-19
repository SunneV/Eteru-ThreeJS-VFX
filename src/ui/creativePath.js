import {bendsAlongPath,editableMotion,followsPath,MAX_PATH_POINTS} from '../core/creativeMotion.js'
import {axes} from '../core/pathFrame.js'

const button = (action, label, active = false, disabled = false) =>
  `<button type="button" class="seg${active ? ' active' : ''}" data-cr="pathAction:${action}"${disabled ? ' disabled' : ''}>${label}</button>`

// Keep picking and the inspector on the same point after insert, delete or undo.
export function pathPanel(layer, gizmos) {
  const {drawing, plane = 'view', index = 0, allHeights = true} = gizmos?.pathState ?? {}
  const editing = gizmos?.tool === 'path' && gizmos?.xray
  const motion = editableMotion(layer)
  const knots = motion.mode === 'spline' ? motion.points : null
  const i = knots ? Math.min(index, knots.length - 1) : 0
  let html = `<div class="crPills" aria-label="Path tool">
    ${button('draw', drawing ? 'Cancel drawing' : 'Draw path', drawing)}
    ${button('edit', 'Edit points', editing && !drawing)}
    ${editing?`<button type="button" class="seg${allHeights?' active':''}" data-cr="pathAction:heights" aria-pressed="${allHeights}" title="Measure every point above the floor">All heights</button>`:''}
  </div>`
  if(layer.motion?.mode&&layer.motion.mode!=='static'){
    const facing=followsPath(motion),axis=motion.frontAxis??'+Z'
    html+=`<div class="crHeading">
      <label class="crCheckRow"><input type="checkbox" data-cr-field="mot:orientToPath" ${facing?'checked':''}><span>Face travel direction</span></label>
      ${knots?button('reverse','Reverse path'):''}
      <label class="crAxis">Front
        <select data-cr-field="mot:frontAxis" aria-label="Forward axis">${axes.map(a=>`<option ${a===axis?'selected':''}>${a}</option>`).join('')}</select>
      </label>
      ${button('flip','Flip front')}
      ${knots?`<label class="crCheckRow"><input type="checkbox" data-cr-field="mot:bend" ${bendsAlongPath(layer)?'checked':''} ${facing?'':'disabled'}><span>Bend along path</span></label>`:''}
    </div>`
  }
  if (!editing) return html
  html += `<div class="crSubLabel">Drawing plane</div><div class="crPills">
    ${['view','xz','xy','yz'].map(p => button('plane:'+p, p === 'view' ? 'View' : p.toUpperCase(), p === plane)).join('')}
  </div>`
  if (drawing) return html + `<p>Drag on the scene to replace the path. Esc cancels. Up to ${MAX_PATH_POINTS} points.</p>`
  if (!layer.motion?.mode || layer.motion.mode === 'static')
    return html + '<p>Drag a handle to create an arc, or draw your own path.</p>'
  if (!knots) return html + '<p>Drag a handle to move it. Draw a path to add freeform bends.</p>'
  html += `<div class="crSubLabel">Point ${i+1} of ${knots.length} · metres</div>
    <div class="crPills">
      ${button('select:'+(i-1), 'Previous', false, !i)}
      ${button('select:'+(i+1), 'Next', false, i === knots.length-1)}
      ${button('insert', '+ Point', false, knots.length >= MAX_PATH_POINTS)}
      ${button('remove', 'Remove', false, knots.length <= 2)}
    </div>
    <div class="crPills" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr))">
    ${knots[i].map((n,k) => `<label>${'XYZ'[k]} <input type="number" step="any" data-path-axis="${k}" value="${+n.toFixed(4)}" style="min-width:0;width:100%"></label>`).join('')}
    </div>
    <p>Drag a point freely or use its arrows. Shift-click the line to insert a point.</p>`
  return html
}
