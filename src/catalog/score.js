// Canonical simulation fractions. The editor owns conversions to elapsed
// seconds, retiming and cadence. No display clock is sampled in this module.
import {onRoll} from '../engine/retime.js'
import {timeMarks} from './collection.js'
import {names} from '../i18n/lang.js'
import {contacts,eventLabel} from '../engine/events/index.js'
import {shotPlan,hasTarget,blades,integrityAt} from '../effects/ballistics/plan.js'

const en=(_,text)=>text.split("|")[0]
const sentence=text=>/[.!?…]$/.test(text)?text:text+'.'
const unpack=(text,lang)=>text.split('/').map(t=>en(lang,t))
function fit(rows){
  const marks=new Map()
  for(const [time,title,detail] of rows){
    if(Number.isFinite(time)&&time>=0&&time<1)marks.set(time,{start:time,title,detail})
  }
  const slots=[...marks.values()].sort((a,b)=>a.start-b.start)
  return slots.map((slot,i)=>({...slot,end:slots[i+1]?.start??1}))
}

const flight={
  fan:'Trails fan out from a common launch line.',
  line:'The flight follows a straight firing lane.',
  helix:'Glowing wakes coil around the flight axis.',
  rain:'The projectiles drop from high above the target.',
  swarm:'Trails curl inwards from the surrounding ring.',
  orbit:'The incoming paths twist out of the launch ring.',
  barrage:'The shots leave scattered firing positions.',
  pincer:'Opposing flanks release their shots.',
  cascade:'The barrage sweeps down from a high line.',
  serpent:'The flight bends from side to side.',
  bow:'The projectiles arc upwards before descending.',
  sweep:'Trails spread across the firing lane.'
}
const aim={
  focus:'Every trajectory converges on one point.',
  cluster:'The shots converge on a small patch of the target.',
  scatter:'The shots spread out across the target.',
  cross:'The volley splits towards four separate sectors.',
  sweep:'The aim shifts along a diagonal.',
  whorl:'The impact points trace out a widening spiral.'
}
function barrage(s,l){
  const paths=shotPlan(s),first=paths[0],last=paths.at(-1),d=s.duration
  const wall=hasTarget(s),swords=blades(s),single=paths.length===1
  const route=single?'A single luminous wake traces the trajectory.':flight[s.pattern]||flight.line
  const rows=[]
  const add=(t,title,description)=>rows.push([t/d,l(title),l(description)])
  add(0,swords?'Summon':'Charge',swords?
    'Light gates take shape around the suspended blades.':
    wall?'The shield lights up across from the charging shot.':
    'Light gathers at the launch point.')
  add(first.launch,single?'Launch':('Volley ×'+paths.length+''+paths.length),swords?
    'The blades break free of their gates.':route)
  add((first.launch+first.hit)*.5,'Flight',(!single&&aim[s.aim])||(
    wall?'The bright tip closes in on the shield.':
    'The trail stretches out behind the leading shot.'))
  add(first.hit,wall?'Shield hit':'Impact',
    wall?'A local flare spreads across the struck surface.':
    'A flash marks the end of the first trajectory.')
  if(wall){
    const broken=paths.find(p=>!p.passes&&integrityAt(s,p.hit,...p.uv)<=0)
    if(broken)add(broken.hit,'Breach',
      'The shield loses its last local resistance at the impact point.')
    const through=paths.find(p=>p.passes)
    if(through)add(through.hit,'Pass-through',
      'The next shot passes through a gap without recoil.')
  }
  const recover=wall&&s.healing>0
  add(last.hit+(d-last.hit)*.41,recover?'Recovery':'Afterglow',recover?
    'Local damage recedes as the field recovers.':
    'The last wakes and flashes fade.')
  return rows
}

function barrier(s,l){
  const rows=[]
  const add=(at,label,text)=>rows.push([at,l(label),l(text)])
  if(s.shieldMode==='still'){
    add(0,'Static field','The surface and its highlights stay frozen.')
  }else if(s.shieldMode==='raise'){
    add(0,'Assembly','The first sections illuminate in sequence.')
    add(.24,'Lock','The complete shell holds its shape.')
    add(.8,'Dissolve','The field unravels and loses its glow.')
  }else if(s.shieldMode==='break'||s.shieldMode==='impact'){
    const shatter=s.shieldMode==='break'
    add(0,'Guard','The shield holds its original shape.')
    if(s.force>0)add(Math.max(0,.36-1.04/s.duration),'Incoming lance',
      'A focused lance races towards the chosen point on the shield.')
    add(.36,'Contact','A flash radiates from the chosen hit point.')
    add(.52,shatter?'Shatter':'Cracks',shatter?
      'Detached fragments fly out from the damaged shell.':
      'Fracture lines stay lit around the point of contact.')
    add(shatter?.8:.72,shatter?'Debris':'Repair',shatter?
      'The scattered pieces dim and disappear.':
      'The fractures close as the shield recharges.')
  }else{
    add(0,'Power','Light gathers along the rigid surface.')
    add(.25,'Current','A luminous front moves along the pattern.')
    add(.5,'Resonance','A weaker glow follows the bright front.')
    add(.75,'Return','The light feeds back into the next cycle.')
  }
  return rows
}

const sequences={
  judgment:[
    'An incantation circle begins to form overhead.',
    'Segments join to complete the outer seal.',
    'Spiral pulses travel from the rim into the centre.',
    'Energy compresses at the core to charge the beam.',
    'The beam leaves the seal and races towards the ground.',
    'The tip strikes the ground in a concentrated flash.',
    'A shock front expands from the impact site.',
    'The column recedes and residual light fades.'],
  bolide:[
    'The incoming body comes into view high above the ground.',
    'The leading edge heats up as the descent steepens.',
    'Material peels away into a turbulent wake.',
    'The falling mass hits the ground and throws debris upwards.',
    'The front sweeps outwards across the terrain.',
    'Airborne fragments lose speed and settle.'],
  4767:[
    'Two koi trace opposite sides of the same whirlpool.',
    'The koi climb, lifting the outer edge of the current.',
    'Their wakes curl past each other above the pool.',
    'The leading edges bank inwards, drawing the water up behind them.',
    'Water gathers into a pearl between the tightening spirals.',
    'The two wakes wind around the suspended pearl.',
    'The pearl pulls both wakes down into the eye of the whirlpool.',
    'The first wave spreads, then draws back into the opening.',
    'Returning water launches a fan of spray and rock.',
    'The falling spray feeds the whirlpool as the koi resurface.']
}

export function phaseScore(s,lang='en'){
  const phases=authoredScore(s,lang)
  return s.phaseTiming?phases.map(p=>({...p,start:onRoll(s,p.start),end:onRoll(s,p.end)})):phases
}
export function authoredScore(s,lang='en'){
  const l=text=>en(lang,text)
  if(s.main===false)return fit([[0,l('Layers'),l('Only the enabled secondary layers are visible.')]])
  if(s.kind==='volley')return fit(barrage(s,l))
  if(s.kind==='bastion'||s.shieldMode==='still')return fit(barrier(s,l))
  return fit(materialize(s,lang,l))
}

// Additional readings of the motion score. The source keys stay in the
// renderer files and are never exposed to either language of the editor.
const expandedMotifs={reverberate:'Echo',brush:'Brushstroke',inward:'Inward pull',tri:'Triangle',zig:'Zigzag',creep:'Roots',press:'Pressure',refract:'Refraction',tidal:'Tidal wave',twin:'Doubling',hanging:'Tendrils',stalk:'Stem',invert:'Inversion',roar:'Pressure wave'}
function motif(code){
  return code?(expandedMotifs[code]||code[0].toUpperCase()+code.slice(1)):null
}
function timedMotifs(s){
  if(s.loop)return null
  const byTime=new Map()
  const assign=(t,key)=>{
    const label=motif(key)
    if(label&&!byTime.has(t))byTime.set(t,label)
  }
  switch(s.kind){
    case 'gesture':s.sequence.forEach((v,i)=>assign([0,.14,.31,.57][i],v));break
    case 'spirit':s.spiritScore.split(' ').forEach(word=>assign(parseInt(word,10)/100,word.match(/[a-z]+/)[0]));break
    case 'biome':s.cues.split(' ').forEach(word=>{
      const [key,start]=word.split(':')
      assign(start/100,key)
    });break
    case 'celestia':s.score.forEach((v,i)=>assign([0,.088,.29,.505][i],v));break
    case 'babylon':[s.source,s.flight,s.impact].forEach((v,i)=>assign([0,.18,.526][i],v));break
    default:return null
  }
  return byTime
}
const shared={
  trail:'Trail/Extension/Afterimage/Decay',
  wind:'Gust/Sweep/Curl/Wake',
  leaves:'Lift/Gust/Tumble/Drift',
  steps:'Footfall/Imprint/Residue/Decay',
  crystals:'Nucleation/Growth/Facets/Glint',
  projectile:'Launch/Flight/Approach/Wake',
  meteor:'Ignition/Descent/Passage/Wake',
  blade:'Wind-up/Swing/Follow-through/Wake',
  slash:'Draw/Arc/Afterimage/Fade',
  rift:'Fissure/Opening/Depth/Closure',
  nova:'Core/Charge/Compression/Afterglow',
  vortex:'Inflow/Spin/Funnel/Outflow',
  tracks:'Footfall/Imprint/Residue/Decay',
  plumes:'Emission/Ascent/Drift/Diffusion',
  bolt:'Charge/Arc/Branches/Afterglow',
  burst:'Ignition/Expansion/Debris/Decay',
  portal:'Rim/Aperture/Depth/Edges',
  mist:'Haze/Spread/Veil/Drift',
  waterfall:'Source/Descent/Pool/Spray',
  flame:'Fuel/Flare/Convection/Heat',
  tide:'Swell/Current/Crest/Spray',
  wave:'Swell/Front/Crest/Wake',
  heal:'Charge/Pulse/Aura/Afterglow',
  implosion:'Pull/Infall/Compression/Core',
  shield:'Field/Surface/Reflections/Rim',
  empower:'Pulse/Boost/Aura/Afterglow',
  elemental:'Source/Channel/Crest/Trail',
  cataclysm:'Omen/Approach/Crest/Aftermath',
  aura:'Source/Radiance/Halo/Afterglow',
  runes:'Trace/Inscription/Seal/Glow',
  smoke:'Emission/Wisp/Billow/Drift',
  frost:'Rime/Growth/Crystal/Glint'
}
for(const key of ['sparks','stars','motes','fireflies'])shared[key]='Light/Drift/Glints/Glow'
for(const key of ['fountain','splash'])shared[key]='Source/Surge/Spray/Fall'
for(const key of ['dust','shards'])shared[key]='Release/Spread/Cloud/Settling'
for(const key of ['laser','beam'])shared[key]='Source/Focus/Beam/Halo'
for(const key of ['snow','rain'])shared[key]='Cloud/Descent/Gust/Drift'
for(const key of ['web','vines','crack'])shared[key]='Origin/Branches/Spread/Tips'
for(const key of ['aurora','rainbow','flag'])shared[key]='Band/Flow/Fold/Edge'
for(const key of ['orb','eclipse'])shared[key]='Core/Surface/Rim/Halo'
shared.ripple='Source/Rings/Spread/Rim'
shared.quake='Tension/Stress/Ground/Decay'
shared.wall='Base/Rise/Wall/Surface'

// Authored notes use the actual stage names as stable keys. Different
// attacks may share a contact type but its visible consequence still differs.
const siege={
  Deployment:'The firing line and its target take shape.',
  Interception:'The incoming attack closes on the face of the shield.',
  Reflection:'The shield redirects the attack onto a return path.',
  Convergence:'The projectiles converge on the defended position.',
  Overload:'Overlapping hits push the defence to its limit.',
  Bombardment:'The barrage climbs above the target before falling.',
  Detonation:'The first charge bursts and ignites the next.',
  Bounces:'The attack rebounds between the reflective surfaces.',
  Focus:'The reflections narrow to a single line of fire.',
  Release:'The launcher sends a heavy shaft across the field.',
  Penetration:'The first layer gives way in front of the tip.',
  'Arc transfer':'Successive conductors relay a bright arc.',
  Discharge:'The accumulated charge races along the circuit.',
  Transit:'The shot disappears into a gate.',
  Exit:'The shot emerges along a new axis.',
  Infall:'The incoming mass spirals towards the centre.',
  Ejection:'The compressed core expels a concentrated pulse.',
  Impact:'The attack discharges at the terminal contact point.',
  'Shock wave':'A pressure ring carries fragments away from the hit.',
  Decay:'The last shock dissipates and residual light fades.'
}
const conflux={
  Approach:'The two streams advance towards their meeting point.',
  Collision:'The opposing fronts collide and compress into a bright core.',
  Fountain:'The reaction throws material up in a plume.',
  Crystallisation:'Crystals spread from the contact point.',
  Discharge:'The stored charge branches into an electrical arc.',
  Cyclone:'The mixed streams turn around a new axis.',
  Bloom:'The compressed mass unfolds into petals.',
  Severance:'A sharp front slices through the reaction zone.',
  Spectrum:'Light splits into bands of colour.',
  Collapse:'Both streams sink into the centre.',
  Dissipation:'The last particles drift clear of the collision.'
}
const fracture={
  Blades:'Cutting edges line up along the opening seam.',
  Cleave:'A stroke separates the two sides of the rift.',
  Breach:'The widening slit exposes a distant landscape.',
  Accretion:'Matter streams into a disc around the core.',
  Collapse:'The disc compresses against the dark centre.',
  Jet:'A jet escapes along the rotation axis.',
  Countdown:'The marks on the dial sweep towards alignment.',
  'Time stop':'The moving fragments hang motionless in space.',
  Release:'The suspended fragments resume their flight.',
  Crossing:'Streams cross between the open gates.',
  Collision:'The incoming trajectories meet in a concentrated flash.',
  Separation:'The connected openings drift apart.',
  Gaze:'The iris opens and the pupil turns towards the target.',
  Focus:'The pupil contracts around a point of light.',
  Recoil:'A luminous ripple spreads across the iris.',
  Volley:'The portals release a formation of projectiles.',
  Wave:'A wave carries the remaining light outwards.',
  Stress:'Stress lines spread through the mirror.',
  Fracture:'The mirror splits along the stressed lines.',
  Splinters:'Individual fragments tumble away from the surface.',
  Petals:'Petals unfold around the central bud.',
  Blossom:'The flower opens to its full span.',
  Dispersal:'A cloud of glowing particles leaves the flower.',
  Afterglow:'Only the edge light remains as the opening closes.'
}
const aureole={
  'Rune circle':'Runes light up around the footprint of the ward.',
  'Golden weave':'Golden ribbons trace the curve of the dome.',
  Closure:'The illuminated seams lock into one surface.',
  Honeycomb:'The first strike reveals the hexagonal structure.',
  'Glass shards':'The second hit sends glass fragments outwards.',
  Orbits:'Reflective rings rise around the sphere.',
  Alignment:'The rings line up and reflect a single flash.',
  'Sphere collapse':'The sphere breaks along its engraved seams.',
  'Ice pillars':'Translucent ribs rise and angle inwards.',
  Frost:'A frost pattern lights up at the impact point.',
  'Vault fracture':'The upper shell breaks into icy splinters.',
  Budding:'The first whorl of petals lifts off the ground.',
  'Full bloom':'The overlapping petals form a translucent ward.',
  Pollen:'A cloud of luminous pollen escapes the petals.',
  Bastions:'The corners of the rampart rise from the seal.',
  'Searing seams':'Heat races along the seams between panels.',
  Breach:'The incandescent wall ruptures at the strike.',
  Unfurling:'The vertical disc opens from its centre.',
  Parry:'The strike lights up the rim of the disc.',
  Deflection:'The second impulse glances off the shield.',
  Afterglow:'The last marks of the seal fade from the ground.'
}
const directed={siege,conflux,fracture,aureole}
Object.assign(sequences,{
  2733:[
    'Light condenses into a narrow beam.',
    'The beam hits the centre of the prism.',
    'A luminous crown forms around the impact.',
    'Six spectral blades fan out from the prism.',
    'The blades accelerate away from the crown.',
    'A blast disperses the remaining energy.'
  ],
  4773:[
    'A molten rim spreads around the base of the sphere.',
    'The hot shell expands in a short burst.',
    'A wave of heat sweeps over the ground.',
    'Plasma swirls beneath the dark glass surface.',
    'The shell crumbles and the last embers fade.'
  ],
  4779:[
    'A low flame lights the fuel bed.',
    'The pale inner flame climbs above a violet base.',
    'The wind bends rising gas and carries sparks away.',
    'The flame shrinks towards the embers.',
    'Thin smoke trails curl away from the last hot spot.'
  ]
})
directed.current={
  Arch:'Two water ribbons reach across the arch.',
  Weave:'The first stream winds around the other.',
  Plait:'The strands tighten into a braid.',
  Release:'The water ribbons unwind.',
  'First crest':'Foam traces the first arm of the vortex.',
  'Second crest':'The second arm lifts and folds towards the centre.',
  'Third crest':'The last crest passes through the spiral.',
  Gathering:'Water gathers into a single drop.',
  Suspension:'The drop hangs over the stone floor.',
  Fall:'The drop stretches as it accelerates downwards.',
  Impact:'Water bursts outwards at ground contact.',
  Rupture:'A second shock breaks the stone surface.',
  Rubble:'The spray thins and the rubble settles.',
  Bend:'A ribbon of water draws the first curve.',
  Interlace:'The streams cross over and under each other.',
  Narrows:'The current squeezes through the knot.',
  Return:'The flowing loop returns to its first bend.',
  Tension:'A swell gathers under the water surface.',
  'Surface break':'The centre of the pool breaks open.',
  Crown:'Jets rise around the splash rim.',
  Apex:'The upper edge breaks into drops.',
  Rain:'Drops fall back into the widening pool.'
}
directed.kiln={
  Perigee:'The dark sphere reaches its low point.',
  Ascent:'Glowing loops climb with the sphere.',
  Apogee:'The sphere slows at the top of its path.',
  Descent:'The hot core moves downwards.',
  Birth:'Two bright cores appear at a distance.',
  'Binary orbit':'The cores circle around a shared centre.',
  Convergence:'The distance between the cores narrows.',
  Burnout:'The last streaks of heat fade.',
  Expansion:'The glowing shell swells outwards.',
  Compression:'The rising pressure tightens the core.',
  Implosion:'The core collapses in on itself.',
  Recoil:'An outward pulse follows the collapse.',
  Dust:'Dust settles around the implosion site.',
  'Left lantern':'The first light ignites on the left.',
  Centre:'A second core brightens in the middle.',
  'Right lantern':'The right-hand light completes the formation.',
  Levitation:'The three flames drift above the ground.',
  Dispersal:'The floating lights fade one after another.',
  Rotation:'A bright disc turns around the dark core.',
  Bank:'The glowing disc tilts to one side.',
  Transit:'The near edge passes in front of the sphere.',
  Turn:'Flame turns around the hot axis.',
  Twist:'The updraft tightens into a helix.',
  Exchange:'The two flames trade sides.',
  Return:'The rotation returns to its opening angle.',
  Fissure:'A line of fire opens along the surface.',
  'Flare-up':'The flames rise into a continuous wall.',
  Flow:'Wind bends the upper edges of the flame.',
  Wreath:'Small flames form a circle.',
  Curl:'The tips curl around the ring.',
  Pulse:'The ring briefly grows brighter.',
  Inflow:'Two narrow jets lean towards one another.',
  'Pressure rise':'The flames merge into one high plume.',
  Spark:'A spark lights the base of the front.',
  Flash:'The first flame bursts across the ground.',
  Wave:'A low wall of heat advances.',
  Spread:'The advancing fire leaves a burnt trace.',
  Ash:'Ash drifts above the charred ground.'
}

const readings={}
function reading(keys,growth,peak){
  for(const key of keys.split(' '))readings[key]=[growth,peak]
}
reading('steps tracks','Each contact presses a fresh mark into the ground.',
  'A fading rim reveals the outline of each print.')
reading('trail wind','The leading edge bends into the moving air.',
  'Fine strands separate from the main trail.')
reading('bolt laser beam','Light travels along the axis of the discharge.',
  'The bright centre casts a softer band of light around it.')
reading('fireflies sparks stars motes','Points of light move apart in depth.',
  'Individual glints emerge from the drifting cloud.')
reading('leaves rain snow','Individual particles drift at different speeds.',
  'The wind bends the falling trajectories.')
reading('smoke plumes mist','Fine strands merge into a denser cloud.',
  'The wind carries the softer outer layers away.')
reading('vortex','Streams wind around the central axis.',
  'The spinning layers narrow into a funnel.')
reading('fountain splash','The surge stretches into separate jets.',
  'The upper edges break into droplets.')
reading('tide wave','The current pushes the leading edge upwards.',
  'The crest curls over the oncoming flow.')
reading('waterfall','The stream separates into falling sheets.',
  'Spray gathers where the falling liquid lands.')
reading('flame','Hot gas stretches into separate tongues of flame.',
  'Wind bends the flame and carries hot particles away.')
reading('ripple','A ring spreads outwards from the source.',
  'The growing ripples catch highlights along their edges.')
reading('projectile','The head accelerates along its path.',
  'The wake stretches out behind the moving tip.')
reading('meteor','The falling body gathers speed.',
  'The bright wake hangs in the air above the descent.')
reading('aura heal empower','Light builds along the outline of the field.',
  'Bright strands pulse through the outer glow.')
reading('runes','Luminous strokes connect the separate marks.',
  'The lines meet to complete the inscription.')
reading('portal rift','The edges separate to reveal the opening.',
  'Light twists along the inner edge of the opening.')
reading('blade slash','The cutting edge sweeps out a bright curve.',
  'The blade leaves a ribbon of light in its wake.')
reading('burst shards dust','The first fragments spread away from the source.',
  'The scattered particles slow and drift apart.')
reading('aurora rainbow flag','Parallel bands separate along the curve.',
  'The outer edges soften against the background.')
reading('crack quake web vines','Thin lines branch out from their origin.',
  'The branches spread to the edge of the field.')
reading('orb eclipse','Light traces the curvature of the surface.',
  'The brightest rim separates the core from the background.')
reading('wall shield crystals','Light travels across the rising surface.',
  'Reflections trace the edges of the structure.')
reading('implosion nova','Energy draws inwards from the outer rim.',
  'The core tightens as the surrounding light gathers.')
reading('cataclysm elemental','The moving streams begin to converge.',
  'The motion spreads out from the centre of the field.')

const scripted=new Set(['mythos','grimoire','curse','pyre','prism','breath','tempest','psyche','umbra','ritual','duel'])
const action={
  impact:'The moving front strikes its target.',
  cut:'The leading edge cuts across the point of contact.',
  blast:'A flash expands outwards from the impact.',
  wave:'A wave sweeps outwards through the scene.',
  quake:'The force reaches the ground and kicks up debris.',
  splash:'Liquid breaks into a spray at the contact point.'
}
const prismTitles=[
  'Condensation','Contact','Crown',
  'Splitting','Volley','Blast'
]
const startLabels='Onset/Build-up/Peak/Fade'
const loopLabels='Source/Flow/Crest/Return'
const markTime=(s,lang)=>{
  if(s.id===2733)return timeMarks(s,lang).map(([v],i)=>[v,en(lang,prismTitles[i])])
  if(s.kind==='meteor'&&!s.loop)return [[0],[.17],[.37],[.83]]
  if(s.kind==='nova')return [[0],[.24],[.58],[.87]]
  if(s.kind==='quake')return [[0],[.3],[.58],[.89]]
  return timeMarks(s,lang)
}
function scriptedReading(s,l,caption,i,num,code=caption){
  if(!caption.includes(' + ')){
    const motion=accents.find(([test])=>test.test(code))
    if(motion)return l(motion[1])
  }
  if(i===0&&s.script)return l('The opening pose holds for the first gesture.')
  // Motif words come from the bilingual pack's own glossary.
  const parts=caption.split(' + ')
  const label=parts.map(part=>'“'+part+'”').join(l(' and '))
  if(i===0)return l('The first motif appears — ')+label+'.'
  if(i===num-1)return l('The final gesture leaves its trace — ')+label+'.'
  if(parts.length>1)return l('Two layers overlap — ')+label+'.'
  return l('The next gesture comes into view — ')+label+'.'
}
function proseReading(s,l,lines,i,n,caption){
  if(i===0)return sentence(lines[0])
  if(i===n-1){
    if(s.loop)return l('The movement carries into the next cycle.')
    if(s.kind==='rift')return l('The opening narrows until the edges meet.')
    if(s.kind==='tracks'||s.kind==='steps')return l('The remaining prints fade from the surface.')
    if(s.kind==='projectile')return l('The last trail thins and disappears.')
    if(s.kind==='plumes')return l('The outer wisps disperse into the air.')
    return l('The last traces dim and disappear.')
  }
  if(i>1&&lines[1]&&!lines[1].includes('→'))return sentence(lines[Math.min(i-1,lines.length-1)])
  const reading=readings[s.kind]
  if(reading)return l(reading[Math.min(i-1,1)])
  if(['vault','frontier'].includes(s.kind)||s.loop)return i===1?
    l('The first layer spreads from the centre of the field.'):
    l('The overlapping layers reach full intensity.')
  return scriptedReading(s,l,caption,i,n)
}
function directedReading(s,l,i,key,lines){
  if(s.kind==='electric'){
    if(s.id===4785&&key==='Return stroke')return l('A second stroke strikes beside the first channel.')
    if(s.id===4799&&key==='Grounding')return l('Five branches hit separate points in succession.')
    if(s.id===4803&&key==='Sweep')return l('The strike line advances from left to right.')
    if(s.id===4790&&key==='Rise')return l('The arc brightens between the two electrodes.')
    if(s.id===4801&&key==='Arc')return l('Hot air lifts the arc along the diverging rails.')
    if(s.id===4798&&key==='Grounding')return l('A ground contact starts a spreading network.')
  }
  if(key==='Second pulse')return l('A second discharge strikes the same point.')
  if(key==='Aftermath')return l(sequences.judgment.at(-1))
  if(s.kind==='judgment'&&i===1)return sentence(lines[0])
  if(s.kind==='judgment'&&i===5&&lines[1])return sentence(lines[1])
  if(s.kind==='bolide'&&key==='Separation')return l('The core breaks into fragments in mid-flight.')
  if(s.kind==='kiln'&&s.id===4782&&key==='Rotation')return l('The flames circle back to the starting point.')
  if(s.kind==='kiln'&&s.id===4783&&key==='Compression')return l('The two jet fronts meet and compress.')
  if(s.kind==='siege'&&i===2)return sentence(lines[1]||lines[0])
  const text=sequences[s.id]?.[i]||sequences[s.kind]?.[i]||directed[s.kind]?.[key]
  return text?l(text):sentence(lines[Math.min(i,lines.length-1)])
}
function materialize(s,lang,l){
  const marks=markTime(s,lang),n=marks.length
  const label=names(s,lang)
  const summary=label?.[1]||label?.[0]||s.kind
  const lines=summary.split(' — ').at(-1).split(/(?<=[.!?…])\s+/u)
  const custom=s.id===2733||(Array.isArray(s.phases?.[0])&&s.phases.length>0)
  const poses=timedMotifs(s,lang)
  const canonical=lang==='en'?marks:markTime(s,'en')
  const engl=lang==='en'?poses:poses&&timedMotifs(s,'en')
  const stages=unpack(shared[s.kind]||(s.loop?loopLabels:startLabels),lang)
  const prose=!custom&&!poses&&(!scripted.has(s.kind)||s.loop)
  const rows=marks.map(([start,title],i)=>{
    if(custom){
      const key=s.phases?.[i]?.[1]||title
      return [start,title,directedReading(s,l,i,key,lines)]
    }
    const role=stages[i===n-1?3:Math.min(i,2)]
    if(prose){
      const prepared=scripted.has(s.kind)?summary.split(' — ').at(-1).split(' → '):lines
      const caption=scripted.has(s.kind)?prepared[i]||role:role
      const source=s.name?.split(' — ').at(-1).split(' → ')[i]
      const detail=scripted.has(s.kind)?scriptedReading(s,l,caption,i,n,source):proseReading(s,l,prepared,i,n,caption)
      return [start,caption,detail]
    }
    if(poses){
      const caption=poses.get(start)||role
      if(i===0||i===n-1&&lines.length>1)return [start,caption,sentence(lines[i===0?0:lines.length-1])]
      return [start,caption,scriptedReading(s,l,caption,i,n,engl.get(start)||'Fade')]
    }
    // A non-zero first action leaves a brief neutral preparation interval.
    const caption=(s.script&&i===0&&start===0&&Number(s.script.split(' ')[0].slice(1))!==0)||!title||['Start','Omen','Build-up','Impact','Expansion','Echo'].includes(title)?role:title
    const visible=caption.split(' + ')[0]
    return [start,visible,scriptedReading(s,l,caption,i,n,canonical[i]?.[1])]
  })
  // Authored multitrack packs already annotate every onset. For classic
  // casts replace estimated contacts with the renderer's actual clock.
  if(prose&&!s.loop&&!scripted.has(s.kind)){
    const hits=contacts(s)
    if(hits.length){
      const first=hits[0]
      if(s.kind==='meteor'||s.kind==='burst'||s.kind==='slash'||s.kind==='nova'||s.kind==='blade'||s.kind==='cataclysm'||s.kind==='quake'){
        const pre=[rows[0]]
        if(first.at>.17)pre.push([Math.min(rows[1][0],first.at*.61),...rows[1].slice(1)])
        if(first.at>.57&&rows[2][0]<first.at-.08)pre.push(rows[2])
        rows.splice(0,rows.length,...pre,rows.at(-1))
      }
      for(const h of hits){
        for(let i=rows.length-1;i>0;i--)if(Math.abs(rows[i][0]-h.at)<.04&&rows[i].length===3)rows.splice(i,1)
        const detail=action[h.type]||action.impact
        rows.push([h.at,eventLabel(h,lang),l(detail),true])
      }
      if(first.at<.15&&hits.length===1&&rows.length<=3)rows.push([first.at+.29,...(s.kind==='burst'?[stages[2],l('Debris fans out behind the pressure front.')]:[stages[1],l('The leading stroke leaves a bright arc in the air.')])])
    }
  }
  return rows
}

// Family-specific captions also work for scores with two simultaneous
// actors. Dispatch on the English motion label, never on a translated sentence.
const accents=[
  [/incantation|seal|rune|glyph|inscription/i,'Lines join into a seal around the casting point.'],
  [/lightning|bolt|discharge|electric|plasma arc/i,'The current forks into bright secondary branches.'],
  [/crossbeam|beam|lance|laser/i,'The beam tightens along the firing axis.'],
  [/arrow|projectile|spear|dart|needle/i,'Narrow streaks race towards the target.'],
  [/blade|cut|slash|edge|crescent|sickle|claw|thrust/i,'A bright cutting edge leaves a tapered wake.'],
  [/wing|feather|plume/i,'Individual strands fan out from a common base.'],
  [/rift|tunnel|portal|gate|aperture|\brip\b/i,'The edges draw apart around a dark opening.'],
  [/wall|ward|shield|dome|cage|grid|veil|lattice|prison|curtain/i,'Light traces the outer surface of the field.'],
  [/shard|splinter|breakup|debris|glass rain|fragment/i,'Fragments separate and spin along diverging paths.'],
  [/fissure|fault|crack|scar/i,'A narrow seam opens and branches as it spreads.'],
  [/quake|seismic|ground|tremor|pavement/i,'A pulse travels through the ground and lifts debris.'],
  [/stone|spires?|tower|stalagmite|pyramid|crystal|stairs|column|pillar/i,'Solid forms rise and catch light along their edges.'],
  [/pressure wave|repulsion|shock|recoil/i,'A pressure front pushes nearby particles outwards.'],
  [/explosion|detonation|eruption|skyburst|blast|burst|flare/i,'A compact flash expands and scatters sparks.'],
  [/rain|hail|shower|comet|meteor/i,'Falling streaks stretch out as they accelerate.'],
  [/flame|fire|jet|ember/i,'Hot filaments peel away from the luminous core.'],
  [/mist|fog|smoke|dust|ash|nebula|cloud/i,'Fine particles drift into overlapping layers.'],
  [/foam|spray|splash|drop|fountain/i,'Drops break away from the outer edge of the stream.'],
  [/wave|current|pool|surf|flood|tide|water|lake|swell/i,'A ripple runs across the moving surface.'],
  [/thorn|root|tree|branch|leaf|leaves|vine/i,'Thin branches twist away from the main stem.'],
  [/petal|lotus|bloom|lily|flower|rose/i,'Petals unfold in a ring around the centre.'],
  [/spiral|orbit|whirlpool|vortex|storm|helix|braid|coil|twister/i,'Streams circle a shared axis at different depths.'],
  [/gravity|singularity|compression|inversion|well|hollow|void|convergence/i,'Light bends towards the centre and contracts.'],
  [/sun|star|eclipse|moon|pearl|sphere|orb|halo|iris|lens|eye/i,'A glowing rim outlines the centre of the field.'],
  [/chain|knot|web|thread|filament|ribbon|silk|rope|net/i,'Interwoven strands tighten around the crossing point.'],
  [/glint|spark|flash|aura|pulse|swarm/i,'Short highlights flicker at different depths.'],
  [/lift|ascent|levitation|upthrust|rise/i,'The upward motion carries particles away from the ground.'],
  [/dash|zigzag|gust|drift|fan/i,'The moving front stretches its wake across the scene.'],
  [/mirror|reflection|prism/i,'Reflections separate as the surfaces change angle.'],
  [/gears|clock|dial|wheel|hourglass/i,'The turning mechanism brings its marks into alignment.'],
  [/ink|brush|paint/i,'The spreading stroke thins to a sharp tip.'],
  [/fade|afterglow|decay/i,'Residual light dies down around the centre.']
]

directed.electric={
  Charge:'Potential builds up around the emitting terminal.',
  Recharge:'The field replenishes its charge for the next cycle.',
  Leader:'Thin leaders search the air for a conductive path.',
  'First strike':'The leading channel reaches the ground in a bright flash.',
  'Return stroke':'A bright return stroke travels up the channel.',
  Echo:'The last discharge lights the air above the ground.',
  Decay:'The ionized path cools and its glow recedes.',
  Split:'The main channel divides into several branches.',
  Arc:'A luminous path connects the charged terminals.',
  Rise:'The current rises above the lower terminal.',
  Pulse:'A brighter pulse travels along the conducting path.',
  Crown:'The discharge reaches the upper edge and fans out.',
  Grounding:'A bright contact point forms near ground level.',
  Winding:'Current moves along a curved conducting path.',
  Orbit:'The luminous channels circle the central axis.',
  Drift:'The arc flexes between its fixed endpoints.',
  Focus:'Charge contracts around the core of the emitter.',
  'Beam flight':'A narrow ion beam crosses the gap to the opposite pole.',
  Contact:'The discharge reaches its target in a brief flash.',
  'Jump I':'The spark jumps from the first conductor to the second.',
  'Jump II':'The first link stays active as the next one lights up.',
  'Jump III':'The arc reaches the far side of the conductor chain.',
  'Jump IV':'The last jump completes the conducting path.',
  Breakdown:'A stray plasma arc breaks through the shell.',
  Spark:'A spark bridges a narrow gap.',
  Overload:'The core discharges into a fan of unstable arcs.',
  Forking:'Branching discharges spread across the surface.',
  Expansion:'The electrical front expands away from the core.',
  Field:'The conducting paths outline the charged field.',
  Scorch:'The branching pattern cools from its centre.',
  Wave:'A low pressure ring races across the ground.',
  Sweep:'Sequential discharges light up neighbouring sectors.',
  Vortex:'Plasma starts to wind around the funnel.',
  Convergence:'The counterwound channels approach the same axis.'
}
