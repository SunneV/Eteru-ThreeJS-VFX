// Inspector markup is independent of editor lifetime and input dispatch.
import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {controlsOf} from '../core/registry.js'
import {COLOR_ROLES,CREATIVE_THEMES,generateColorVariations,normalizeColorDirector,resolveRolePalette} from '../core/creativeColor.js'
import {ARRAY_PATTERNS,EDGE_STYLES,EASE_NAMES,ENVELOPE_PRESETS,MOTION_MODES} from '../core/creativeMotion.js'
import {escapeHtml as esc,hexColor} from './dom.js'
import {pathPanel} from './creativePath.js'
import {timingEditor} from './creativeCues.js'
import {icon} from './icons.js'
import {MOTION_PRESETS} from './creativeLayerActions.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const rad2deg = r => Math.round(((Number(r) || 0) * 180) / Math.PI)

export function slider(field, label, val, min, max, step = 0.05, unit = '') {
  const v = Number.isFinite(Number(val)) ? Number(val) : min
  const pct = clamp(((v - min) / Math.max(1e-6, max - min)) * 100, 0, 100).toFixed(1) + '%'
  return `<div class="crSliderRow"><span title="${esc(label)}">${esc(label)}</span>` +
    `<input type="range" aria-label="${esc(label)}" style="--pct:${pct}" data-cr-field="${esc(field)}" min="${min}" max="${max}" step="${step}" value="${v}">` +
    `<label class="crNumber"><input type="number" step="${step}" data-precise="${esc(field)}" min="${min}" max="${max}" value="${+v.toFixed(3)}" aria-label="${esc(label+unit)} value"><small>${esc(unit)}</small></label></div>`
}

function transitions(doc,layer,span){
  const env=layer.envelope??{}
  const edges=[['in','In','fadeIn'],['out','Out','fadeOut']]
  const labels={off:'Off',smooth:'Fade',linear:'Linear',scale:'Scale',pop:'Pop',spiral:'Spiral',rise:'Rise'}
  return `<div class="crSection crTransitions">
    <div class="crRowHead"><h4>Transitions</h4><div class="crMiniActs">
      ${layer.group?'<button class="seg" data-cr="copyEdges:group" title="Copy transitions to this group">Group</button>':''}
      ${doc.layers.length>1?'<button class="seg" data-cr="copyEdges:all" title="Copy transitions to all tracks">All</button>':''}
    </div></div>
    ${edges.map(([edge,label,key])=>{
      const style=env[key]?env[edge+'Style']||'smooth':'off'
      return `<label class="crEdge"><span>${label}</span>
        <select aria-label="${label} transition" data-cr-field="edge:${edge}:style">
        ${['off',...EDGE_STYLES].map(s=>`<option value="${s}" ${style===s?'selected':''}>${labels[s]}</option>`).join('')}</select>
        <input type="number" aria-label="${label} seconds" data-precise="edge:${edge}:seconds" value="${+((env[key]||0)*span).toFixed(3)}" min="0" max="${span*.95}" step=".01"><small>s</small></label>`
    }).join('')}
  </div>`
}
function renderLayerTab(doc, layer) {
  const dur = Math.max(0.1, doc.duration || 4)
  const pos = layer.transform?.position ?? [0, 0, 0]
  const rot = layer.transform?.rotation ?? [0, 0, 0]
  const scl = typeof layer.transform?.scale === 'number' ? layer.transform.scale : (layer.transform?.scale?.[0] ?? 1)
  const [a0, a1] = layer.at ?? [0, 1]
  const arr = layer.array ?? {count: 1, pattern: 'single', radius: 1.8, arcDeg: 90, step: 1.1, tiltDeg: 0, stagger: 0.06, scaleStep: 0}
  const beats = doc.beats ?? []

  return `
    <div class="crSection">
      <div class="crRowHead">
        <h4>Transform</h4>
        <div class="crMiniActs">
          <button type="button" class="seg" data-cr="dropGround" title="Snap Y to floor">Floor</button>
          <button type="button" class="seg" data-cr="resetTransform" title="Reset transform">Reset</button>
        </div>
      </div>
      ${slider('pos:0', 'X · Horizontal', pos[0], -12, 12, 0.05, ' m')}
      ${slider('pos:1', 'Y · Height', pos[1], -3, 12, 0.05, ' m')}
      ${slider('pos:2', 'Z · Depth', pos[2], -12, 12, 0.05, ' m')}
      ${slider('rot:0', 'Tilt / Pitch X', rad2deg(rot[0]), -180, 180, 1, '°')}
      ${slider('rot:1', 'Heading / Yaw Y', rad2deg(rot[1]), -180, 180, 1, '°')}
      ${slider('rot:2', 'Roll Z', rad2deg(rot[2]), -180, 180, 1, '°')}
      ${slider('scale', 'Layer Scale', scl, 0.1, 4.5, 0.05, '×')}
    </div>

    <div class="crSection">
      <h4>Timing</h4>
      ${slider('winStart', 'Start Time', +(a0 * dur).toFixed(2), 0, +(dur - 0.01).toFixed(2), 0.01, ' s')}
      ${slider('winEnd', 'End Time', +(a1 * dur).toFixed(2), 0.01, +dur.toFixed(2), 0.01, ' s')}
      ${slider('speed', 'Playback Speed', layer.speed ?? 1, 0.15, 4.0, 0.05, '×')}
      <label class="crSelectRow"><span>Lock to Beat</span>
        <select data-cr-field="beatAnchor">
          <option value="">Free (Unanchored)</option>
          ${beats.map(b => `<option value="${esc(b.id)}" ${layer.beatAnchor === b.id ? 'selected' : ''}>⚓ ${esc(b.label || b.id)} (${(b.at * dur).toFixed(2)}s)</option>`).join('')}
        </select>
      </label>
    </div>

    ${transitions(doc,layer,(a1-a0)*doc.duration)}
    <div class="crSection">
      <div class="crRowHead">
        <h4>Copies</h4>
        <div class="crMiniActs">
          ${[1, 3, 5, 8, 12].map(n => `<button type="button" class="seg ${(arr.count ?? 1) === n ? 'active' : ''}" data-cr="quickCount:${n}">×${n}</button>`).join('')}
        </div>
      </div>
      <div class="crPills">
        ${ARRAY_PATTERNS.map(p => `<button type="button" class="seg ${(arr.pattern || 'single') === p ? 'active' : ''}" data-cr="arrayPattern:${p}">${p[0].toUpperCase() + p.slice(1)}</button>`).join('')}
      </div>
      ${slider('arr:count', 'Instance Count', arr.count ?? 1, 1, 24, 1, '×')}
      ${(arr.count ?? 1) > 1 || (arr.pattern && arr.pattern !== 'single') ? `
        ${slider('arr:arcDeg', 'Spread / Fan Angle', arr.arcDeg ?? 90, 0, 360, 5, '°')}
        ${slider('arr:radius', 'Ring / Fan Radius', arr.radius ?? 1.8, 0, 12, 0.1, ' m')}
        ${arr.pattern === 'line' ? slider('arr:step', 'Wave Step Distance', arr.step ?? 1.1, 0.1, 6, 0.1, ' m') : ''}
        ${slider('arr:tiltDeg', 'Clone Tilt', arr.tiltDeg ?? 0, -90, 90, 2, '°')}
        ${slider('arr:stagger', 'Cascade Delay (Wave)', arr.stagger ?? 0, 0, 0.65, 0.01, '')}
        ${slider('arr:scaleStep', 'Scale Crescendo / Decay', arr.scaleStep ?? 0, -0.8, 1.2, 0.05, '')}
      ` : ''}
    </div>
  `
}

function renderMotionTab(layer, gizmos) {
  const pos = layer.transform?.position ?? [0, 0, 0]
  const mot = layer.motion ?? {mode: 'static', from: pos, to: [pos[0], pos[1], pos[2] + 3], arcHeight: 1.4, swerve: 0, radiusStart: 2.2, radiusEnd: 0.4, turns: 1.5, orientToPath: true, spinDeg: 0, ease: 'smooth'}
  const env = layer.envelope ?? {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0}
  const kind = layer.effect?.render?.kind || ''
  const blockDef = BLOCK_BY_ID[kind]
  const blockParams = layer.effect?.render?.params ?? {}
  const {dynamics,physicsHint}=controlsOf({kind})
  const physics=dynamics?Object.entries(dynamics).map(([key,[label,min,max,step,unit,initial]])=>
    slider('blkParam:'+key,label,blockParams[key]??initial,min,max,step,unit)).join(''):''

  const blockFieldsHtml = blockDef ? Object.entries(blockDef.params || {}).map(([pk, spec]) => {
    const cur = blockParams[pk] ?? spec.default
    if (spec.type === 'boolean') {
      return `<label class="crCheckRow"><input type="checkbox" data-cr-field="blkParam:${esc(pk)}" ${cur ? 'checked' : ''}><span>${esc(spec.label || pk)}</span></label>`
    }
    if (spec.enum) {
      return `<label class="crSelectRow"><span>${esc(spec.label || pk)}</span><select data-cr-field="blkParam:${esc(pk)}">${spec.enum.map(v => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`
    }
    const min = spec.minimum ?? 0
    const max = spec.maximum ?? (typeof cur === 'number' && cur > 10 ? cur * 2 : 10)
    const step = spec.type === 'integer' ? 1 : +((max - min) / 100).toFixed(3) || 0.05
    return slider(`blkParam:${pk}`, spec.label || pk, cur ?? min, min, max, step)
  }).join('') : ''

  const pTo = mot.to ?? [pos[0], pos[1], pos[2] + 3]

  return `
    <div class="crSection">
      ${blockFieldsHtml ? `<h4>${esc(blockDef.name)}</h4>${blockFieldsHtml}</div><div class="crSection">` : ''}
      ${physics ? `<h4>Physics and shape</h4>${physics}<p class="hint">${esc(physicsHint)}</p></div><div class="crSection">` : ''}
      <h4>Motion path</h4>
      <div class="crPills">
        ${MOTION_MODES.map(m => `<button type="button" class="seg ${(mot.mode || 'static') === m ? 'active' : ''}" data-cr="motionMode:${m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}
      </div>
      <div class="crPresetChips">
        ${Object.entries(MOTION_PRESETS).map(([k, p]) => `<button type="button" class="crChip" data-cr="motionPreset:${k}">${esc(p.label)}</button>`).join('')}
      </div>
      ${pathPanel(layer,gizmos)}
      ${mot.mode && mot.mode !== 'static' ? `
        ${mot.mode !== 'orbit' && mot.mode !== 'spline' ? `
          ${slider('mot:to:0', 'Target X', pTo[0], -12, 12, 0.1, ' m')}
          ${slider('mot:to:1', 'Target Y', pTo[1], -2, 12, 0.1, ' m')}
          ${slider('mot:to:2', 'Target Z', pTo[2], -12, 12, 0.1, ' m')}
        ` : ''}
        ${mot.mode === 'arc' ? `
          ${slider('mot:arcHeight', 'Arc Apex Height', mot.arcHeight ?? 1.4, -6, 10, 0.1, ' m')}
          ${slider('mot:swerve', 'Side Swerve Curve', mot.swerve ?? 0, -8, 8, 0.1, ' m')}
        ` : ''}
        ${mot.mode === 'orbit' ? `
          ${slider('mot:radiusStart', 'Start Orbit Radius', mot.radiusStart ?? 2.2, 0, 10, 0.1, ' m')}
          ${slider('mot:radiusEnd', 'End Orbit Radius', mot.radiusEnd ?? 0.4, 0, 10, 0.1, ' m')}
          ${slider('mot:turns', 'Spiral Turns', mot.turns ?? 1.5, -6, 6, 0.25, '')}
          ${slider('mot:arcHeight', 'Vertical Climb', mot.arcHeight ?? 0, -6, 8, 0.1, ' m')}
        ` : ''}
        <label class="crSelectRow"><span>Speed Curve (Ease)</span>
          <select data-cr-field="mot:ease">
            ${EASE_NAMES.map(en => `<option value="${en}" ${(mot.ease || 'smooth') === en ? 'selected' : ''}>${en}</option>`).join('')}
          </select>
        </label>
      ` : ''}
      ${slider('mot:spinDeg', 'Axial Spin / Drill', mot.spinDeg ?? 0, -1440, 1440, 15, '°')}
    </div>

    <div class="crSection">
      <h4>Animation Envelopes (Scale &amp; Fade)</h4>
      <div class="crSubLabel">Scale Profile</div>
      <div class="crPills">
        ${ENVELOPE_PRESETS.filter(p => p !== 'custom').map(p => `<button type="button" class="seg ${(env.scalePreset || 'constant') === p ? 'active' : ''}" data-cr="envPreset:scale:${p}">${p}</button>`).join('')}
      </div>
      <div class="crSubLabel">Intensity Profile</div>
      <div class="crPills">
        ${ENVELOPE_PRESETS.filter(p => p !== 'custom').map(p => `<button type="button" class="seg ${(env.intensityPreset || 'constant') === p ? 'active' : ''}" data-cr="envPreset:intensity:${p}">${p}</button>`).join('')}
      </div>
    </div>

  `
}

export function renderColorTab(doc, layer) {
  const palette = (doc.palette || ['#201438', '#ff7722', '#fff4d0']).map(hexColor)
  const dir = normalizeColorDirector(doc.colorDirector, palette)
  const dirOn = Boolean(doc.colorDirector && doc.colorDirector.enabled !== false)
  const masterPal = dirOn ? resolveRolePalette(dir, 'body', palette) : palette
  const layerRole = layer.colorRole || 'auto'
  const ownPalette = layer.effect?.palette?.map(hexColor) ?? masterPal
  const layerPal = dirOn && layerRole !== 'locked'
    ? resolveRolePalette(dir, layerRole, ownPalette, layer.effect?.render?.kind ?? '', layer.as)
    : ownPalette
  const variations = generateColorVariations(dir, masterPal)
  const decay = layer.envelope?.decayShift ?? 0

  return `
    <div class="crSection">
      <div class="crRowHead">
        <h4>Smart Color Director (OKLCH)</h4>
        <div class="crMiniActs">
          <button type="button" class="seg" data-cr="abCompare" title="Hold to compare raw original colors vs Smart Color Director">Hold A/B</button>
          <button type="button" class="seg ${dirOn ? 'active' : ''}" data-cr="directorToggle">${dirOn ? 'ON' : 'OFF'}</button>
        </div>
      </div>
      <div class="crMasterGradient" style="background:linear-gradient(90deg, ${masterPal.join(', ')})"></div>
      <div class="crPills">
        ${[['harmony', 'Harmony'], ['duotone', 'Anime Dual-Tone'], ['blackbody', 'Blackbody Heat'], ['void', 'Void / Eclipse']].map(([k, lbl]) =>
          `<button type="button" class="seg ${dir.mode === k ? 'active' : ''}" data-cr="directorMode:${k}">${lbl}</button>`).join('')}
      </div>
      ${dir.mode === 'harmony' ? `<div class="crPills">
        ${[['analog', 'Analog'], ['complement', 'Complement'], ['triad', 'Triad'], ['split', 'Split'], ['mono', 'Mono']].map(([k, lbl]) =>
          `<button type="button" class="seg ${dir.harmony === k ? 'active' : ''}" data-cr="directorHarmony:${k}">${lbl}</button>`).join('')}
      </div>` : ''}
      ${slider('dir:primaryHue', 'Primary Element Hue', dir.primaryHue, 0, 359, 1, '°')}
      ${dir.mode === 'duotone' || dir.mode === 'void' ? slider('dir:accentHue', 'Counter-Accent Hue', dir.accentHue, 0, 359, 1, '°') : ''}
      ${slider('dir:temperature', 'Kelvin Temperature', dir.temperature, -1, 1, 0.05, '')}
      ${slider('dir:saturation', 'Chroma Saturation', dir.saturation, 0.2, 1.5, 0.05, '×')}
      ${slider('dir:contrast', 'Luminance Contrast', dir.contrast, 0.65, 1.45, 0.05, '×')}

      <div class="crSmartToolsRow">
        <button type="button" class="seg" data-cr="matchStage" title="Optimize contrast & palette for active stage lighting">${icon('wand')} Match Stage</button>
        <button type="button" class="seg" data-cr="extractImg" title="Extract 5-role OKLCH palette from any reference image">${icon('image')} From Image…</button>
      </div>
    </div>

    <div class="crSection">
      <h4>Layer Semantic Role (${esc(layer.as)})</h4>
      <div class="crPills">
        ${COLOR_ROLES.map(r => `<button type="button" class="seg ${layerRole === r ? 'active' : ''}" data-cr="colorRole:${r}">${r === 'locked' ? '🔒 Locked' : r[0].toUpperCase() + r.slice(1)}</button>`).join('')}
      </div>
      <div class="crSwatchesRow">
        ${['Shadow', 'Midtone', 'Highlight'].map((lbl, idx) =>
          `<label class="crSwatchPick"><input type="color" data-cr-field="layerColor:${idx}" value="${hexColor(layerPal[idx] || '#ffffff')}"><span>${lbl}</span></label>`
        ).join('')}
      </div>
      ${slider('env:decayShift', 'Color-over-Time Cooling', decay, -1, 1, 0.05, '')}
    </div>

    <div class="crSection">
      <h4>✨ 6 Smart Variations</h4>
      <div class="crVarGrid">
        ${variations.map((v, idx) => `
          <button type="button" class="crVarCard" data-cr="variation:${idx}" title="Apply ${esc(v.label)}">
            <span class="crVarBar">${v.swatches.map(c => `<i style="background:${hexColor(c)}"></i>`).join('')}</span>
            <b>${esc(v.label)}</b>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="crSection">
      <h4>Curated Elemental Themes (${CREATIVE_THEMES.length})</h4>
      <div class="crThemeGrid">
        ${CREATIVE_THEMES.map(th => `
          <button type="button" class="crThemeBtn ${dir.theme === th.key ? 'active' : ''}" data-cr="theme:${esc(th.key)}" title="${esc(th.name)} (${esc(th.element)})">
            <span class="crVarBar">${th.palette.map(c => `<i style="background:${hexColor(c)}"></i>`).join('')}</span>
            <small>${esc(th.name)}</small>
          </button>
        `).join('')}
      </div>
    </div>
  `
}

function renderDirectorTab(doc) {
  const dur = doc.duration || 4
  return `
    <div class="crSection">
      <h4>Composition Timing &amp; Identity</h4>
      <label class="crTextRow"><span>Title</span><input class="inp" type="text" data-cr-field="docName" value="${esc(doc.name || 'Creative VFX')}"></label>
      ${slider('docDuration', 'Duration', dur, 0.1, 120, 0.1, ' s')}
      <label class="crCheckRow"><input type="checkbox" data-cr-field="docLoop" ${doc.loop ? 'checked' : ''}><span>Loop exported composition</span></label>
      <div class="crRowHead">
        <span>Master Seed: <code>${esc(doc.seed ?? 1)}</code></span>
        <button type="button" class="seg" data-cr="rerollSeed">${icon('dice')} Reroll All Seeds</button>
      </div>
    </div>

    ${timingEditor(doc,esc,icon)}
  `
}

export function inspectorTab(activeTab,doc,layer,gizmos){
  if(activeTab==='layer'&&layer)return renderLayerTab(doc,layer)
  if(activeTab==='motion'&&layer)return renderMotionTab(layer,gizmos)
  if(activeTab==='color'&&layer)return renderColorTab(doc,layer)
  return renderDirectorTab(doc)
}
