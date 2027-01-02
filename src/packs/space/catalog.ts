// The order of each row sets its public ID and the shape used by saved projects.
const fields:[string,string,string,string,string][]=[
  ['Ion Honeycomb','A blue shield lights one cell at a time as the impact spreads around the hull.','Lightning','082193 18acff d2fcff',
    'ion honeycomb hex hexagon hexagonal cells grid sphere spherical bubble blue'],
  ['Viridian Bow','Twin green crescents guard the prow as a beam runs along the edge and drains back to the centre.','Light','044c62 1ce79b c6ffe5',
    'viridian bow twin crescent crescents frontal front prow green deflector'],
  ['Quasar Lattice','A violet cage of crossing orbits catches the charge in a handful of bright knots.','Arcane','421091 b051ff ffe0ff',
    'quasar lattice orbit orbital cage intersecting rings knots violet ellipsoid'],
  ['Solar Sail','Concentric amber shutters close over the bow and send a pressure wave along the ribs.','Light','9b2909 ff9c26 fff6b5',
    'solar sail concentric amber iris shutters bow frontal front deflector'],
  ['Redoubt Plates','Crimson armour facets separate into a second shell to bear the blow.','Fire','8d0032 ff3650 ffe6b1',
    'redoubt plates plating double shell hull armour armor triangular crimson egg ellipsoid'],
  ['Polar Magnetosphere','Charged threads bend around both magnetic poles and flare along the equator.','Lightning','042a78 09d6dd d6ffff',
    'polar magnetosphere magnetic poles equator cyan oval ovoid egg ellipsoid'],
  ['Constellation Net','A fine cage of gold filaments catches the shot between stars of white light.','Light','693319 ffd16b fff9e7',
    'constellation net web mesh golden star filaments cage sphere'],
  ['Vesper Prism','An array of diamonds bends the shock into a luminous violet fan.','Arcane','280873 9660fe b8faff',
    'vesper prism diamond diamonds lattice grid violet elongated oval egg ellipsoid'],
  ['Cryo Hull','A split in the ice field sends blue light into branching faults.','Ice','123b7e 69c5ff e9fcff',
    'cryo hull ice frozen cracked cracks fractures branching blue oval ellipsoid'],
  ['Event Horizon','An indigo well draws thin waves into a dark core at the point of contact.','Void','260753 693dff ff9de7',
    'event horizon black hole vortex indigo gravity dark sphere spherical bubble'],
  ['Aurora Curtain','Ribbons of emerald light climb the shield and ripple out along its flank.','Air','112b83 17daae e1ff70',
    'aurora curtain green ribbons waves ripple elongated oval egg ellipsoid'],
  ['Heliocentric Crown','Six gold arcs slide over a second skin and lock into a rotating crown.','Light','91220e ffaa32 fff9dd',
    'heliocentric crown golden rotating arcs layered sphere spherical bubble'],
  // Invisible until struck. Each of them wakes up in a way of its own.
  ['Stillwater','Nothing is there until a shot falls into it and sends rings around the hull like rain on a still lake.','Water','05324f 2fb4d8 e9fbff',
    'stillwater water rain ripples rings drops lake invisible'],
  ['Scarab Mail','Folded scales snap down one after another and close around the ship in shimmering green mail.','Earth','8a2c0a 27d17c ffe9a8',
    'scarab mail scales plates beetle folding domino iridescent invisible'],
  ['Tempest Meridian','Lightning crawls from the hit to both poles, leaps along the meridians and closes the net at the equator.','Lightning','5a0c86 ff4fc4 fff0fb',
    'tempest meridian lightning net poles pink arcs crawling invisible'],
  ['Nacre Tide','A film of oil wells up from the wound, runs over the hull in every colour and drains off the keel.','Arcane','8a35ff 12d3c2 ffd3ea',
    'nacre tide oil film rainbow liquid flowing mother pearl invisible'],
  ['Night Garden','Light climbs through hidden stems, and every bud it finds throws its petals open.','Nature','159a5b ff5c93 fff1c9',
    'night garden flowers blossoms petals stems bloom rose invisible'],
  ['Silent Script','Rows of forgotten signs write themselves around the ship, stroke by stroke, away from the point of contact.','Arcane','0b4a58 5ff0c4 ffffff',
    'silent script runes signs letters writing glyphs text invisible']
]
// Profile keys are local to the renderer. The records only need their stable variant.
const weapons:[string,string,string,string,number,string,string,string][]=[
  ['Ruby Lance','A ruby laser punches a hot white filament through a column of red light.','Light','970620 ff2529 fff4ca',.18,'laser','beam',
    'ruby lance red lasers beams piercing filament continuous'],
  ['Binary Phasers','Two cyan beams braid around one another and meet in a shivering blue flare.','Light','1532bd 25ceff ebffff',.28,'twin','beam',
    'binary phaser phasers dual beams braided cyan blue'],
  ['Arc Dynamo','Forked ion discharges jump the gap in a succession of sharp blue strokes.','Lightning','142571 6994ff f2ffff',.34,'arc','lightning',
    'dynamo ion discharge electric chain forked electricity bolt blue'],
  ['Prism Array','Five rays spread out from the emitter and fold back into a white lance.','Arcane','681593 db5aff c7ffff',.36,'prism','beam',
    'array split beams rays converging fan violet multibeam'],
  ['Gravity Drill','A dark beam drives pulsing rings of violet light down a narrow bore.','Void','27034c 9c49ff ffacff',.46,'drill','beam',
    'gravity dark pulse pulsing rings violet bore'],
  ['Helix Cannon','A magnetic trident trails two coils of blue fire from its outer prongs.','Lightning','1e0587 616dff b9f4ff',.69,'helix','projectile',
    'cannon trident double spiral coils twin trails magnetic blue'],
  ['Emerald Plasma','A captive ball of green plasma peels back in streamers and bursts against its target.','Fire','036035 37ef51 e8ffb4',.98,'plasma','projectile',
    'emerald green ball orb sphere fireball streamers burst'],
  ['Sunspot Torpedo','An orange torpedo wraps a white core in flaring tongues of solar plasma.','Fire','ad1111 ff7614 fff7b5',1.14,'solar','projectile',
    'sunspot plasma torpedo torpedoes orange flare core fireball'],
  ['Comet Battery','Five blue comets spread into a fan and strike in a rapid sequence.','Ice','1a379a 67cfff e9ffff',1.24,'comet','volley',
    'battery comets icy ice blue salvo spread scatter barrage fan'],
  ['Pioneer Missile','A finned missile climbs on a long trail of hot exhaust before diving into the target.','Fire','99250c ffb036 fff4d7',1.46,'rocket','projectile',
    'pioneer missile missiles rockets guided homing finned smoke exhaust trail'],
  ['Kestrel Swarm','Six guided rockets scatter on launch and cross their smoke trails on the way in.','Fire','95132b ff4c18 fff2b0',1.6,'swarm','volley',
    'kestrel guided rockets rocket missiles missile salvo spread scatter barrage smoke explosion'],
  ['Null Star','A black orb traps bright spirals in its wake before its collapsing core throws out a violet ring.','Void','33095a de30cb ffe9f8',1.3,'void','projectile',
    'null star black hole orb singularity implosion collapse shockwave violet'],
  ['Rail Needle','A tungsten dart cuts a straight path through a chain of collapsing accelerator rings.','Earth','713e12 ffbe69 ffffff',.32,'rail','projectile',
    'needle railgun kinetic tungsten dart spike accelerator rings piercing'],
  ['Crescent Cutter','A pulsing green crescent leaves two twisting trails at its tips.','Air','085769 2bfbad f5ffbe',1.86,'crescent','projectile',
    'cutter twin tips wingtips dual trails boomerang blade green wave shockwave'],
  ['Pulsar Charge','A white star gathers three rings of ionised gas and detonates in a wide flash.','Light','1335ba 5aeeff ffffff',1.34,'pulsar','projectile',
    'charge star ion gas ionized rings flash detonation explosion white'],
  ['Photon Fusillade','Golden photon bolts strike in quick succession across a target or converge on a single point.','Light','bb310a ffc94a fffce3',.63,'pulse','volley',
    'photon fusillade bolts golden rapid burst salvo spread scatter barrage']
]
// How hard a round of each weapon shakes the field it lands on.
const heft={laser:.8,twin:.8,arc:.74,prism:.95,drill:1.1,plasma:1.14,solar:1.25,comet:.62,rocket:1.36,swarm:.7,void:1.4,rail:1.2,pulsar:1.42,pulse:.5}
export const weaponWeight=variant=>heft[weaponProfile(variant)]??1
export const breachDelay=.24
export const fieldDuration=5.4
export const launchDelay=.6
export const weaponProfile=variant=>weapons[variant]?.[5]??weapons[0][5]
export const launchX=s=>weaponProfile(s.variant)==='crescent'?-10:-6
export const weaponType=variant=>weapons[variant]?.[6]??weapons[0][6]

const base=([short,name,element,swatches]:readonly [string,string,string,string,...unknown[]],variant)=>({
  short,name,variant,element,colors:swatches.split(' ').map(value=>'#'+value),
  size:1,energy:1,scaleTag:'epic',inspiration:'Space Game',mods:[]
})
export const spaceFields=fields.map((row,i)=>({
  ...base(row,i),id:i<12?5017+i:5047+i,kind:'spacefield',cat:'space-fields',
  keywords:'space game force field energy shield fleet barrier starship defense '+row[4],
  loop:true,duration:fieldDuration,shieldMode:'absorb',force:1,shockRadius:1,spall:1,veil:i<12?.7:1,impactX:0,impactY:0
}))
export const spaceWeapons=weapons.map((row,i)=>({
  ...base(row,i),id:5029+i,kind:'spaceweapon',cat:'space-weapons',
  keywords:'space game weapon attack starship '+row[5]+' '+row[6]+' '+row[7],
  loop:false,flight:row[4],duration:launchDelay+row[4]+2,...(row[6]==='volley'?{spread:.82}:{})
}))
// The catalog converts category names to legacy numbers. Keep the fleet records immutable to that pass.
export const catalog=()=>[...spaceFields,...spaceWeapons].map(row=>({...row,colors:[...row.colors],mods:[]}))
