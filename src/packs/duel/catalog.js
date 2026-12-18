import {biomeScores} from '../../shared/cueScores.js'

// Scores describe attack, resistance and recoil, with opposing colors.
// After the angle, a pair of letters encodes the two weapon profiles.
// l longsword, r rapier, s curved saber, a axe, p spear, h hammer,
// k hooked blade, d dagger, b breaker, t trident, f flamberge.
export function duelCatalog(){
  const pigments={
    forge:['Fire','328fe3 ff621c fff19b'],ice:['Ice','ee5528 24b8ed e7feff'],
    smoke:['Fire','3c7b9b e2361d ffc682'],lava:['Fire','7564f1 fc560e ffe87d'],
    pearl:['Ice','bf4f87 5ba1ed d3fffb'],winter:['Ice','ffc259 698dff e5fcff'],
    steel:['Metal','cf8435 7496b6 fffbdb'],silver:['Metal','9853ce 80c7d9 ffffff'],
    light:['Light','765de0 ffbd44 fff8c2'],sun:['Light','23789d ff8a42 fffeb6'],
    dusk:['Shadow','d58a48 7140cb f0b0ff'],ruin:['Shadow','ae366f 494bbd b8dfff'],
    flash:['Lightning','ffd05a 5165ff bbfaff'],arc:['Lightning','9b5bde 24dfd3 fffed3'],
    wind:['Air','d97755 7ebfc4 fff6d9'],earth:['Earth','61bad2 cc733d fff1ac'],
    sea:['Water','d5413e 168faf 9ffff2'],iris:['Arcane','f69341 985ce8 ffcaff'],
    ivy:['Nature','e55495 28b55e e9ffab'],blood:['Blood','83b4da d51c47 ffe49b'],
    void:['Cosmos','bd489f 6139ce 95fffa']
  }
  const scores=`Tempering Trial|forge 4.12 27 ls edge0 wedge18 cross33 burst47 steel59
Under Ice|ice 3.79 -13 sr shelf0 sabre16 split34 flare47 hail61
Frost on the Guard|winter 3.42 65 ll dew0 ward17 parry36 shards51
Thermal Divide|forge 4.87 5 ap plume0 wedge14 tremor29 axe42 pressure54 spray64
Thaw Charge|ice 4.1 -22 pb spine0 drill18 flare33 break48 river60
Glacial Guillotine|ice 4.72 -74 ah arch0 hail12 crash29 axe40 fissure53 burst65
Blade Ignition|smoke 2.98 33 fl ash0 cut17 bolt35 flare50
Ice and Coal|forge 4.24 42 th hanging0 steel14 fan33 crush45 plume61
Forge Trap|lava 4.65 -35 ba jaws0 lattice16 parry28 pressure42 basket62
Solstice Collision|winter 5.86 9 lf orbit0 inward14 cross32 flare41 wedge52 rain67
Fencing Master’s Feint|steel 2.71 -9 rr bow0 lance14 parry29 counter43
Second Wrist|silver 2.93 37 dr dart0 twin15 sickle30 lance44/20
Blade from Behind|steel 3.55 160 ds coil0 claw17 sabre35/180 shards53
Fountain Lunge|steel 3.26 5 rp fountain0 drill19 split37 spray51
Overhead Feint|silver 3.93 48 sl edge0 sickle13 twin31/-45 counter47 burst61
Half Circle Step|wind 3.52 23 sr wakes0 sickle17 parry35 wing54
Retreating Slash|steel 3.07 159 sk cut0/145 counter19/180 wakes34 leaves54
Blind Fencing|silver 3.82 17 rf veil0 dart21 lance36 lattice51
Pommel Lock|steel 3.1 68 dd snare0 parry17 jaws34 shards54
Broken Line|steel 4.65 -16 lp stairs0 drill18 tremor31 counter42 break57 pressure69
Miner’s Roller|earth 4.73 55 hb dunes0 coil17/90 axe34 crush45 ash62
Armor Breach|steel 4.16 -33 bp plates0 drill16 split31 shards48 lance60
Weight of the Vault|earth 5.63 -80 ha rib0 tether13 crash31 fissure44 break55 plume69
Avalanche Axe|winter 5.36 -57 ab wedge0 shelf15 axe31 hail48 crush61
Rivet Burst|steel 3.81 10 hl basket0 tremor13 cross32 burst48 steel62
Stone Vise|earth 4.59 -17 bh plates0 snare19 jaws36 crash47 spine61
Foundry Bell|forge 5.12 66 hf bell0 bolt18 trident34 pressure48 flare61
Hammer Aflame|forge 4.54 -88 hh plume0 comet21 crush39 fissure52 geysers64
Split Anvil|lava 5.34 43 ah shelf0 split15 axe31 burst43 ash59
Marching Wall|earth 5.55 3 bp spine0 stairs13 drill28 plates43 pressure58 dunes71
Scorched Rune|iris 4.44 17 lf web0 knot14 cut29 flare42 ash58
School of Reflection|light 3.97 0 rr ward0 dart15 parry29 dart43/180 swarm59
Shield Ricochet|flash 3.55 29 rl field0 lance14 tremor27 bolt40/58 burst59
Radiant Guard|light -5.56 40 ll ward0 wing21 orbit39
Enchanter’s Blades|iris 5.14 -11 ft prism0 tether16 trident28 steel42 counter57 petals70
Edge Enchantment|iris -4.73 33 fk cocoon0 ward19 helix34/26
Open Grimoire|light 4.67 74 lp wing0 lattice17 bolt32 split47 spray62
Fractured Seal|ruin 4.32 12 br ward0 orbit12 claw28 split43 break59
Trial Without Magic|steel 3.9 -35 ld veil0 parry17 sabre32 cross46 crush60
Sword Against Storm|flash 6.43 70 lt cap0 rain13 bolt29/180 ward43 cross51 flare64 shards74
Tidecleaver|sea 4.86 17 st tide0 edge17 split33 wakes45 shoal59
Three Blades Bay|sea 4.92 45 ts pool0 trident16 claw33 spray49 fountain63
Captive Spear|ice 4.27 8 pk dew0 lance19 cocoon31 wedge44 break63
Tidewater Duel|wind 4.78 28 rs river0 frond14 cross31 surf46 leaves59
Storm Shaft|flash 4.11 66 pt twister0 lance18/66 bolt31 trident45 spray61
Abyssal Jab|sea 3.78 -57 pr snare0 lance18/-57 crash32 pressure44 burst58
Copper Beneath the Wave|sun 4.32 -25 tb surf0 hood15 drill31 geysers47 field60
Shattered Pier|sea 5.16 7 at stairs0 cataract13 axe33 split46 tide59
Squall on Steel|wind 4.75 -13 sk ash0 shoal19 sabre33 twin43 wing56
Reef Ring|sea -5.27 31 tt pool0 crown21 orbit39 shoal53
Dagger Under the Rib|blood 2.86 21 dr rib0 dart16 cut31 spit49
Price of Shadow|dusk 4.33 163 kd tether0 snare16 claw31 sickle47 swarm61
Twilight Scar|ruin 3.75 -16 dl veil0 sabre19/165 split35 ash54
Stolen Thrust|blood 3.44 4 dk lance0 snare13 parry26 counter44 pressure59
Crimson Wound|blood 4.29 38 sk cross0 split15 fork32 fountain46 fall63
Nocturnal Order|dusk 5.8 -70 fp arch0 hanging18 steel28 crash42 pressure53 hood66
Silent Executioner|ruin 4.33 -84 ak coil0 sickle16 axe35 crush46 shards59
Last Dodge|wind 2.93 13 ds drill0 edge16 wakes33 leaves48
Veil Ripper|dusk 4.91 -6 kk veil0 jaws17 twin29 split44 spiral59
Hunter’s Oath|blood -5.49 61 dd web0 claw18 field33 swarm55
Hilt Lightning|flash 3.81 6 rl tremor0 tether12 dart28 bolt39/93 parry57
Blade Tension|arc -4.6 37 rr orbit0 cross16 tremor33 bolt46
Conductive Pair|flash 4.63 32 ss braid0 fork16 twin31 bolt42 cross57
Divided Thunder|flash 4.81 -26 ft cap0 trident18 bolt30/180 split43 pressure57
Magnetic Retreat|arc 4.48 146 pb steel0 field19 inward36 drill49/180 fall62
First Thunder|flash 2.83 80 rh lance0/80 bolt17 flare33 pressure49
Spark in the Fissure|arc 4.9 73 hl fissure0 branch13 tremor26 cross37 bolt51 plume64
Double Short|flash 4.45 15 ds dart0 parry12 burst28 twin42 flare58
Arc Between Spears|arc 4.78 6 pp fork0 lance15 tremor29 whip42 spray61
Crown of Thunder|flash 5.94 78 th crown0 field14 orbit28 trident41 bolt54 shards69
Garden Verdict|ivy 4.63 12 kr creep0 frond17 sabre32 jaws47 petals61
Bramble and Silk|ivy 4.71 22 fr braid0 spine17 whip30 parry46 leaves61
Enchanted Leaf|ivy 3.6 -25 sd leaves0 edge17 dart35 swarm51
Petal Blade|pearl 4.54 -9 sf lotus0 petals14 inward26 sabre43 wing58
Living Blade|ivy -6.31 27 kl trunk0 branch16 fern34 swarm47
Freezing Roses|pearl 5.64 72 rp lotus0 dew16 prism31 needles44 hail59
Broken Dance|wind 4.11 38 sr helix0 twin14 parry31 counter45 petals63
Dagger Garden|ivy 5.14 -66 dd grove0 steel17 crown32 jaws45 spray61
Orchard Gale|wind 5.38 5 pa leaves0 twister14 lance34 axe45 crush61
Petals on Steel|pearl 4.13 161 ss petals0 sickle14/180 cross33 counter49/180 fall64
The Space Between|void 5.51 -21 kf knot0 split19 orbit31 sabre44 spiral62
Eclipse Duel|dusk 5.41 37 lb orbit0 field13 sickle29 cross44 flare58
Comet Fang|void 4.98 -44 kp cap0 comet23 claw36 crash48 steel63
Horizon Spear|sun 4.19 0 pr shelf0 dew14 drill33 pressure49 wing61
Against Gravity|void 5.66 88 hp islands0 inward17 axe31 needles44 stairs58 fall71
Star Seam|void 4.89 44 rf lattice0 twin17 knot33 bolt46 swarm64
Dawnbreak Strike|light 4.11 28 lf hood0 cut18 flare33 fan46 spray60
Double Moon|pearl -6.81 31 kk orbit0 sickle19 sickle38/180 dew56
Shattered Hourglass|void 5.8 33 hb glass0 tether13 cross31 split47 shards59 dunes72
Night Breaker|light 6.36 45 bl veil0 field15 axe27 flare41 wing55 pressure67
The Last Tower|steel 5.75 -67 bh stairs0 arch15 crash28 break41 cross53 ash67
Guardian Awakening|light 5.91 37 tt ward0 helix16 trident31 edge44 pressure55 leaves69
War of the Poles|winter 6.28 0 fa wedge0 plume14 lance29 axe41 flare53 hail68
Vanguard|steel 5.14 7 pl plates0 drill15 parry29 counter43 steel58
Storm Legacy|arc 6.44 70 sp rain0 bolt16 fork31 snare44 cut56 shards70
Ash Coronation|smoke 5.83 -51 ak ash0 inward15 axe29 plume43 crown56 swarm70
Timeless Cleave|iris 6.33 37 sr glass0 orbit14 sabre31 field47 split57 petals69
Trial of Three Blades|forge 5.97 14 tf trident0 twin16 ward29 parry43 flare55 pressure68
Winter’s Last Ray|ice 6.14 -37 rp hail0 wedge12 lance29 break41 spray56 wing70
Summit Finale|forge 7.12 25 lb stairs0 edge14 parry26 cross39 flare47 wing55 steel67 burst76`
  const forms=[]
  const score=scores.replace(/ ([-\d]+) ([a-z]{2}) /g,(_,angle,pair)=>{
    forms.push(pair)
    return ' '+angle+' '
  })
  return biomeScores(4301,'spellblade-duels','duel','Spellblade Duels',pigments,score).map((e,i)=>({...e,arms:forms[i]}))
}
