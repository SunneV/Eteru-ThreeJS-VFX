import {translatedHtml as th} from './dom.js'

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
  let html = `<div class="crPills" aria-label="${th('creativePath.tool')}">
    ${button('draw', drawing ? th('creativePath.cancel') : th('creativePath.draw'), drawing)}
    ${button('edit', th('creativePath.edit'), editing && !drawing)}
    ${editing?`<button type="button" class="seg${allHeights?' active':''}" data-cr="pathAction:heights" aria-pressed="${allHeights}" title="${th('creativePath.heightsTip')}">${th('creativePath.heights')}</button>`:''}
  </div>`
  if(layer.motion?.mode&&layer.motion.mode!=='static'){
    const facing=followsPath(motion),axis=motion.frontAxis??'+Z'
    html+=`<div class="crHeading">
      <label class="crCheckRow"><input type="checkbox" data-cr-field="mot:orientToPath" ${facing?'checked':''}><span>${th('creativePath.orient')}</span></label>
      ${knots?button('reverse',th('creativePath.reverse')):''}
      <label class="crAxis">${th('creativePath.front')}
        <select data-cr-field="mot:frontAxis" aria-label="${th('creativePath.axis')}">${axes.map(a=>`<option ${a===axis?'selected':''}>${a}</option>`).join('')}</select>
      </label>
      ${button('flip',th('creativePath.flip'))}
      ${knots?`<label class="crCheckRow"><input type="checkbox" data-cr-field="mot:bend" ${bendsAlongPath(layer)?'checked':''} ${facing?'':'disabled'}><span>${th('creativePath.bend')}</span></label>`:''}
    </div>`
  }
  if (!editing) return html
  html += `<div class="crSubLabel">${th('creativePath.plane')}</div><div class="crPills">
    ${['view','xz','xy','yz'].map(p => button('plane:'+p, p === 'view' ? th('creativePath.view') : p.toUpperCase(), p === plane)).join('')}
  </div>`
  if (drawing) return html + `<p>${th('creativePath.drawHelp',{count:MAX_PATH_POINTS})}</p>`
  if (!layer.motion?.mode || layer.motion.mode === 'static')
    return html + `<p>${th('creativePath.staticHelp')}</p>`
  if (!knots) return html + `<p>${th('creativePath.arcHelp')}</p>`
  html += `<div class="crSubLabel">${th('creativePath.point',{index:i+1,total:knots.length})}</div>
    <div class="crPills">
      ${button('select:'+(i-1), th('creativePath.previous'), false, !i)}
      ${button('select:'+(i+1), th('creativePath.next'), false, i === knots.length-1)}
      ${button('insert', th('creativePath.insert'), false, knots.length >= MAX_PATH_POINTS)}
      ${button('remove', th('creativePath.remove'), false, knots.length <= 2)}
    </div>
    <div class="crPills" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr))">
    ${knots[i].map((n,k) => `<label>${'XYZ'[k]} <input type="number" step="any" data-path-axis="${k}" value="${+n.toFixed(4)}" style="min-width:0;width:100%"></label>`).join('')}
    </div>
    <p>${th('creativePath.editHelp')}</p>`
  return html
}
