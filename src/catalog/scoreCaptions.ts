// Descriptions keyed by renderer stages and gestures.
export const shared:Record<string,string>={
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
export const directed:Record<string,Record<string,string>>={siege,conflux,fracture,aureole}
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

export const readings={}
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

// Family-specific captions also work for scores with two simultaneous
// actors. Dispatch on the English motion label, never on a translated sentence.
export const accents:[RegExp,string][]=[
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
