// Original shadow techniques. The four names after the duration are
// independent, overlapping cues. A plus suffix means a sustained cast.
export function umbraCatalog(){
  const ink={
    dusk:['Shadow','04061a 4147ce a8f9ff'],elder:['Shadow','100523 832ec4 b9caff'],
    deep:['Arcane','070927 155ec6 7efdee'],void:['Cosmos','09031c 4d33bd f2aeff'],
    fang:['Blood','28041f bc174a ffc088'],steel:['Metal','0f112c 6079ba c6fffb'],
    rot:['Poison','001725 06a783 d5ff75'],grave:['Earth','21102a a45143 ffcb75'],
    spark:['Lightning','0b052d 4b44ff 9afffd'],winter:['Ice','0b123a 1f81d5 e2fdff'],
    flame:['Fire','2d041c dc3346 ffd278'],rotor:['Air','121537 287f98 aeffe8']
  }
  const scores=[
    // Ground-born shades
    'Shadow’s First Breath|dusk 5.2 pitch wisp mask smoke',
    'Crypt Whisper|elder 6.7+ grave smoke eyes rib',
    'Smouldering Battlefield|flame 4.7 fault wisp march embers',
    'Dusk Messenger|dusk 4.3 pitch mask wings comet',
    'Wraith Core|deep 5.8+ smoke rib orb spark',
    'Poisoned Seams|rot 4.9 fissure pitch hands smoke',
    'Watch Awakens|steel 5.2 steps march mask blades',
    'Grave Lights|deep 6.4+ grave lantern wisp flock',
    'Sunless City|void 6.9+ eclipse spire grave smoke',
    'Blood Trace|fang 4.1 claw pitch eyes wolf',
    // Packs and spectral beasts
    'Gaping Night|elder 4.7 eyes jaw smoke bite',
    'Pack Call|dusk 5.1 moon eyes wolf march',
    'Buried Hook|grave 3.9 fault claw sickle rib',
    'Glacier Talon|winter 3.6 fissure claw cross arrow',
    'Night Tracker|deep 5.7+ pitch eyes steps flock',
    'Viper Nest|rot 5.6+ nest coils jaw smoke',
    'Raptor Flight|rotor 3.7 void eyes comet claw',
    'Twin Bite|fang 3.2 sickle jaw bite cross',
    'Fangs Beneath the Ice|winter 4.4 basin rib wolf fissure',
    'Deepwater Fiend|elder 5.5 tide coils eyes jaw',
    // Runic containment
    'Bastion of Seals|deep 6.7+ altar ward mask crown',
    'Thorn Cordon|rot 4.8 fault spire ward chains',
    'Gate for a Night|dusk 6.2+ arch ward lantern rip',
    'Broken Order|spark 4.5 march ward storm cross',
    'Giant’s Cage|steel 5.7 shrine rib chains ward',
    'Cursed Ring|void 5.6+ moon knot ward orb',
    'Red Watch Sigil|fang 4.2 mask ward cross claw',
    'Dawn Trap|grave 3.6 snare steps ward smite',
    'Oathbreaker|elder 4.7 ward shield fissure smoke',
    'Knight’s Trial|steel 5.3 shield duel mask blades',
    // Gravity control
    'Weight of Heaven|void 5.9 sphere weight fissure pitch',
    'Moon Collision|deep 4.8 moon orb weight spark',
    'Whorl in the Armour|steel 4.2 mask coils weight blades',
    'Gravity Pendulum|elder 6.4+ chains orb hour weight',
    'Vacuum Leap|dusk 3.7 steps rip weight comet',
    'Sealed Sky|spark 5.3 storm ward weight smite',
    'Swallowed Spear|void 3.9 spear weight orb eclipse',
    'Space Bend|void 6.7+ arch coils weight rip',
    'Subterranean Star|grave 4.9 fissure weight star spire',
    'Lunar Well|winter 6.5+ basin pitch orb moon',
    // Daggers, velocity and reaping
    'Crossed Daggers|steel 3.1 mask duel cross spark',
    'Throat Mark|fang 2.9 eyes sickle duel bite',
    'Upwind Cut|rotor 3.4 flock dart duel spiral',
    'Blades Behind the Veil|dusk 3.8 veil smoke duel arrow',
    'Black Knife Flight|elder 3.3 duel dart moon rip',
    'Sickle Underfoot|rot 3.2 snare pitch sickle coils',
    'Wing Piercer|steel 4.3 void dart spear feathers',
    'Blade Wake|deep 3.5 dart fissure blades tide',
    'Thunder Unstitched|spark 3.7 storm duel rip spark',
    'Cut Through the Shroud|winter 3.3 smoke claw veil cross',
    // Necropolis
    'Restless Mound|grave 6.2+ grave rib lantern hands',
    'Wraith Harvest|elder 5.7 grave sickle march wisp',
    'Bone Path|dusk 5.1 steps rib jaw pitch',
    'Ossuary Gate|steel 6.6+ arch rib mask chains',
    'Poison Bones|rot 4.7 grave coils rib bite',
    'Soul in a Lantern|deep 6.3+ smoke lantern orb nest',
    'Grave Watch|winter 5.8+ grave mask spear veil',
    'Crypt Under Ice|winter 5.4 basin grave spire fissure',
    'Funeral Flame|flame 5.1 grave wisp smite embers',
    'Book of the Dead|elder 7.3+ books lantern ward march',
    // Ambushes
    'Step Through the Crack|dusk 3.7 fissure steps rip duel',
    'Fog Hunt|rotor 4.4 veil smoke eyes dart',
    'Crystal Bait|winter 3.9 orb snare spire jaw',
    'Bridge Ambush|steel 4.3 steps chains snare spear',
    'Strangler’s Loop|rot 4.7 pitch snare coils hands',
    'Under the Shield|deep 3.8 shield pitch dart claw',
    'Hunter’s Brand|fang 3.5 eyes altar snare bite',
    'Spark Vanish|spark 3.2 mask spark smoke rip',
    'Lightning Net|spark 4.1 snare storm ward chains',
    'Exitless Trap|void 5.3 arch snare weight eclipse',
    // Armies and siege
    'Faceless Parade|dusk 7.3+ pitch march ward smoke',
    'Halberd Charge|steel 4.8 march spear dart spark',
    'Crown of Spears|deep 6.7+ spire march spear crown',
    'Watchtower Siege|grave 5.7 shrine march comet fissure',
    'Rear Guard|winter 5.2 march shield ward arrow',
    'Armoured Wings|steel 5.3 rib mask wings blades',
    'Crypt Archers|elder 4.9 grave bow arrow wisp',
    'Venom Spill|rot 5.5 march fissure pitch coils',
    'Blade Avalanche|winter 4.8 spire blades arrow tide',
    'Assault Throne|fang 5.8 march crown mask duel',
    // Elemental abyss
    'Sea of Burning Shade|flame 6.1+ pitch wisp tide embers',
    'Gale in the Abyss|rotor 5.8+ spiral coils smoke feathers',
    'Permafrost|winter 6.5+ fault spire rib veil',
    'Venom Breath|rot 4.9 jaw smoke dart tide',
    'Dark Voltage|spark 4.2 pitch spark storm orb',
    'Fire in the Seam|flame 4.6 fissure wisp rip sun',
    'Stone Hunger|grave 4.9 fault jaw weight bite',
    'Stellar Soot Rain|void 6.2+ sphere lantern smoke arrow',
    'Shackled Thunder|spark 5.4 chains spark spire storm',
    'Red Tides|fang 5.1 tide claw wisp moon',
    // World-scale releases
    'Eclipse Above the Crypt|void 7.2 grave eclipse jaw wisp',
    'Hunger of the Black Crown|elder 6.6 crown mask weight pitch',
    'Last Gate Breach|steel 6.3 arch march duel fissure',
    'Eyes Over the Battlefield|dusk 8.3+ march eyes smoke moon',
    'Giant from the Depths|grave 7.1 fissure hands rib mask',
    'Storm’s Last Breath|spark 6.3 storm orb void spark',
    'Underground Cataclysm|flame 6.5 weight comet spire wisp',
    'Flight of the Dead|deep 7.5 grave lantern wings flock',
    'Rite of Decay|rot 7.3+ altar rib coils eyes',
    'Extinguishing the Firmament|void 8.4 star orb eclipse fissure'
  ]
  const cues={
    pitch:'Ground shadow',wisp:'Ghost flame',mask:'Helmet',smoke:'Smoke',
    grave:'Gravestones',eyes:'Gaze',rib:'Ribs',march:'March',orb:'Singularity',
    spark:'Discharge',fissure:'Fissure',lantern:'Lanterns',spire:'Spires',
    claw:'Claws',jaw:'Jaws',bite:'Bite',coils:'Coils',ward:'Runes',
    snare:'Snare',duel:'Daggers',weight:'Compression',dart:'Throw',knot:'Knot',
    fault:'Cracks',embers:'Embers',wings:'Wings',comet:'Comet',hands:'Hands',
    steps:'Stairs',blades:'Blades',flock:'Flight',eclipse:'Eclipse',wolf:'Fangs',
    moon:'Moon',sickle:'Sickle',cross:'Slash',arrow:'Arrows',nest:'Cage',
    void:'Membranes',basin:'Vortex',tide:'Wave',altar:'Seal',crown:'Crown',
    chains:'Chains',arch:'Gate',rip:'Rift',storm:'Storm',shrine:'Pillars',
    smite:'Bolt',shield:'Shield',sphere:'Orbit',hour:'Hourglass',spear:'Spear',
    star:'Star',spiral:'Spiral',veil:'Curtain',feathers:'Feathers',books:'Books',
    bow:'Bow',sun:'Sun'
  }
  return scores.map((s,i)=>{
    const [short,config]=s.split('|'),[key,len,...score]=config.split(' ')
    const [element,colors]=ink[key],duration=parseFloat(len)
    const describe=score.map(x=>cues[x]).join(' → ')
    return {id:4101+i,cat:'shadow-monarch',kind:'umbra',short,name:describe,
      colors:colors.split(' ').map(x=>'#'+x),mods:[],size:1,energy:1,duration,loop:len.endsWith('+'),variant:i,
      element,scaleTag:i>=90||duration>=5.2?'epic':'medium',inspiration:'Shadow Monarch',score}
  })
}
