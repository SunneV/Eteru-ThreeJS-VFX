import {techniqueRows} from '../../shared/spirit/techniques.js'

const palette={
  flux:'Arcane 07011c a313ff 69fcff', red:'Blood 100110 f11838 ffad7c',
  force:'Cosmos 000419 3954fb 05ffef', ion:'Lightning 0e002c 744af8 f7fbff',
  noir:'Shadow 02031d 224a9b 8dfff1', acid:'Poison 091e26 72db26 c6ffb1',
  amber:'Earth 100920 d85910 ffc935', shrine:'Light 170108 d6a749 fff49e',
  ember:'Fire 160816 f13808 ffde76', scar:'Shadow 080014 8e1743 f481cd',
  jade:'Arcane 011a26 00b184 a7ffef', edge:'Metal 050925 83a5dd fbf9ec'
}
const words={
  sink:'gravity well', repel:'repulsion', lens:'lens',
  split:'fission', spark:'plasma arc', cage:'cage',
  boil:'boil', fault:'fault', null:'hollow core',
  tooth:'jaws', cuff:'manacles', grid:'grid',
  punch:'punch', nail:'nail', ink:'ink blot', sigil:'sigil',
  sting:'sting', rift:'displacement', eclipse:'eclipse',
  spine:'spine', veilwall:'wall', divide:'breakup'
}
const rows=`Weight of Absence|force 3.8 L 00glint 10sink 23lens 32null 48spark 59repel 69shards
Broken Poles|flux 3.25 L 00split 17cuff 28spark 37drain 49punch 61divide
Floating Cobblestones|amber 3.71 M 00quake 09lift 22shards 33sink 45press 56fault 65plume
Pressure Fold|jade 2.8 M 00wave 14lens-22 26rift 38line 52repel 68gust
Anchor of Matter|noir 3.84 L 00orb 13nail 29cuff 41chain 50sink 64scar
Endless Exhale|ion 4.7 L 00spiral 13lens 26dome 37null 50helix 60repel 71mist
Pulse in a Vacuum|red 3.49 M 00floor 15punch 26eclipse 39sink 49roar 61spark
Reversed Plumb|force 4.01 L 00spine 11press 24invert 32lift 46split+90 56repel 71sky
Scale of Shadows|scar 3.41 M 00mirror 12cuff 22hour 32ink 48sink 64veil
Bent Horizon|flux 4.5 L 00line 14fault 21lens 37null 49rift 61divide 69flare
Storm Knuckles|ion 2.43 M 00spark 15palm 25punch 44bolt 54spray 65roar
Buried Fist|amber 2.94 L 00pool 09fault 19spires 35punch+55 46lift 61quake
Serpentine Reprisal|acid 3.18 M 00wisp 12spine 25hook 36sting 50tooth 68mist
Collision of Scars|red 3.36 L 00scar 15split 23punch-35 33punch+35 43cross 53ink 67repel
Second of Silence|noir 2.86 M 00clock 12null 26hour 39nail-49 57punch 67glint
Palm Ignition|ember 2.75 M 00boil 21palm 34spark 47punch 54flame 70plume
Strike from the Mirror|jade 3.08 M 00square 13mirror 23rift 34punch+20 51fork 61shards
Ram Elbow|edge 2.55 M 00bars 16cuff 30hook-28 41punch+12 53fault 69spray
Midnight Kick|flux 2.67 M 00mist 13scoop 25arc+29 34spark 47repel 62ribs
Fifth Bone|scar 3.41 L 00spine 16ribs 25tooth 41punch 50ink 60shards 73veil
Signed Sentence|scar 4.75 L 00pages 14quill 25ink 33script 48sigil 59nail 68lock
Black Tide|noir 4.02 L 00pool 12ink 23wave 34veilwall 47tooth 61spray
Spilled Testament|red 3.31 M 00seal 12fault 24drain 32ink 43pages 58divide 69mist
Drop on Glass|flux 3.72 M 00mirror 09droplet 22ink 32web 42lens 56scar 68shards
Lightning Graffiti|ion 3.98 L 00grid 13brush+19 21ink 37spark 49zig 59sigil 70bolt
Squid Eye|noir 4.24 L 00mist 10braid 23ink 35eye 46spine 55sting 69sink
Ink Lips|scar 3.65 M 00brush 13brush+180 26tooth 35ink 47roar 61needles
Blurred Map|jade 4.23 L 00pages 12grid 24pool 36ink 48rift 61gate 73invert
Night Blister|acid 3.44 M 00thorn 13boil 26ink 39orb 50divide 63swarm
Fire Calligraphy|ember 3.7 L 00glint 11script 25ink 38flame 46sigil 61sun 73spray
Oath of Six Walls|shrine 5.41 L 00polygon 11floor 20cage 33veilwall 45sigil 59lock 71halo
Doorless Cell|force 4.48 L 00grid 11bars 24box 32cuff 45null 54press 65divide
Courtyard of Whispers|scar 4.96 L 00mist 13gate 23veilwall 34wisp 45eye 57cage 67seal
Cornered Flame|ember 3.85 L 00flame 12ribs 22cage 35boil 48sun 58split 68plume
Great Clamp|edge 4.54 L 00chain 12twin 24cuff 36tooth 47lock 57nail 68shards
Mirror Loop|jade 4.19 L 00mirror 11lasso 22rift 36cage 44lens 56invert 66sky
Buried Altar|amber 4.9 L 00spires 12gate 24sigil 37press 48fault 58quake 70mist
Double Partition|ion 4.02 L 00line 14grid 27split 39veilwall 50spark 63shards
Acid Chamber|acid 4.28 M 00pool 14boil 25bars 37dome 48tooth 59mist 71rain
Membrane Beyond|flux 4.87 L 00veil 12eclipse 23web 36lens 48sting 58rift 70waves
Venom Stitch|acid 2.91 M 00scar 16zig 24sting 34thorn 48boil 63spray
Raven Rib|noir 3.45 M 00quill 13spine 27ribs 40wings 54sink 68ink
Avalanche Teeth|edge 3.8 L 00rain 12spires 23tooth 34fall 47shards 58fault 70quake
Salamander Crest|ember 3.74 M 00comet 13boil 24spine 38flame 50crown 63fan
Beast Beneath|red 4.19 L 00orb 13ribs 21palm 37tooth 47ink 58spine 72roar
Copper Bird|amber 3.82 L 00quill 14wings 26lift 36spark 49sting-32 58fall 70plume
Tongue of Dusk|scar 3.11 M 00eye 14tooth 26braid 40sting+12 51hook 64ink
Mantis Armor|jade 3.69 M 00polygon 12cage 24fork 36hook-30 47sting 60split 74shards
Tempest Scales|ion 4.1 L 00spine 11spark 20ribs 36helix 44bolt 58divide 69mist
Gravity Maw|force 4.69 L 00lens 10orb 22sink 35tooth 47null 56drain 68eclipse
Zenith Nail|shrine 3.5 L 00sun 13nail 28seal 41bolt 53quake 66halo
Two-Sided Knife|edge 2.58 S 00line 15split 29dart 38cross 52spark 64scar
Wall Piercer|force 3.44 M 00veilwall 14arrow 23lens 37nail-90 49rift 64shards
Three Sentences|scar 3.34 L 00tri 13nail-29 20nail+29 27nail 39ink 52sigil 65press
Orbital Puncture|flux 3.97 L 00clock 12spiral 22lens 32sting+45 42eclipse 55comet 68divide
Long Reckoning|red 3.5 M 00chain 15nail-40 29cuff 42drain 55tooth 68spray
Shrapnel Threads|edge 3.75 M 00web 15needles 27spark 39split 53shards 61fan 72roar
Overload Blade|ion 3.02 M 00reed 13spark 25line+18 39fault 49bolt 64repel
Ember Harpoon|ember 3.22 M 00flame 13nail-70 25hook 38chain 51press 65boil
Dead Light Javelin|noir 3.48 L 00halo 12null 26dart 37sting-20 47scar 60ink 69sky
Vacuum Equation|force 5.2 L 00pages 11grid 23lens 32hour 45null 56sink 68divide
Division by Shadow|noir 4.51 L 00eclipse 12mirror 26split 39rift 50divide 64sky
Curve of Time|jade 4.42 M 00clock 13hour 27spine 37invert 47lens 58sigil 70glint
Fatal Chessboard|scar 4.7 L 00floor 12grid 24square 36nail 48ink 60cage 72press
Echo Cube|ion 4.08 L 00roar 12box 25spark 33grid 46repel 58dome 71waves
Axis Sever|edge 3.6 M 00grid 12line 25reed 35cross 47divide 56split 67shards
Clock of Captives|shrine 4.9 L 00halo 14cuff 22clock 34bars 43hour 56lock 69sigil
Between Points|flux 4.3 L 00twin 11spark 24knot 33lens 45rift 57punch 70spray
Broken Continuum|force 4.67 L 00gate 09rift 21line 34fault 46grid 59divide 71mist
Prayer of Numbers|jade 4.32 L 00script 11sigil 23polygon 36grid 47spiral 55lotus 68glint
Well Beneath the City|noir 4.85 L 00spires 12quake 25sink 36fault 46hole 57invert 69plume
Molten Fissure|ember 3.81 L 00scar 11fault 25boil 37jet 48flame 59divide 71spray
Thunder Wall|ion 4.12 L 00bolt 13spark 23veilwall 35press 47roar 60fault 69rain
Desert Tribunal|amber 4.52 L 00gust 14gate 25tooth 37sigil 47nail 58quake 68plume
Heart Pillar|red 3.52 M 00glint 11punch+90 24spine 34lift 48jet 56ink 70rain
Blight Bloom|acid 4.29 L 00floor 12boil 26lotus 38thorn 47sting 60swarm 70mist
Far Bank|jade 4.71 L 00pool 12rift 25mirror 38wave 48veilwall 59drain 72sky
Shard Underfoot|edge 2.85 S 00glint 14shards 28fault 40sting+90 56spray 69floor
Black Star Rising|flux 5.08 L 00floor 10lift 23null 35eclipse 47sun 58spark 70sky
Sacrificial Chasm|scar 4.8 L 00seal 14nail 26fault 35ink 46tooth 56hole 70mist
Betrothed to Shadow|scar 4.02 M 00wreath 13cuff 26mirror 38ink 49sigil 61lock
Torn Ribbon Curse|red 3.6 M 00braid 14knot 26split 39scar 49divide 63spray
Oath of Thorns|acid 3.98 M 00thorn 13cuff 25sting 36seal 48ink 58swarm 69veil
Ash Witness|amber 4.23 L 00plume 12eye 22spine 34sigil 45press 58divide 69gust
Untouchable Vault|shrine 4.62 L 00box 12chain 26lock 34cage 46repel 58sun 71seal
Fire Pact|ember 4.41 L 00palm 13sigil 25flame 37cuff 49spark 59crown 71plume
Witness of the Void|noir 3.98 M 00eye 10grid 22cuff 36null 50nail 60eclipse 73mist
Liar's Noose|jade 3.72 M 00script 12lasso 25cuff 37chain 48sink 61knot 69glint
Law of Lightning|ion 4.33 L 00pages 11sigil 24bolt 35spark 45polygon 55nail 70seal
No Return|force 4.78 L 00gate 11null 22veilwall 35cuff 48seal 60rift 71repel
Dimensionless Night|flux 5.97 L 00grid 09drain 18lens 28split 37null 47spark 57eclipse 66divide 74sky
Cathedral of Teeth|scar 5.63 L 00gate 10spires 19ribs 29tooth 40dome 53ink 62roar 72quake
Storm Devourer|ion 5.62 L 00rain 10bolt 19spark 28sink 38cage 49boil 58repel 69flare
Burnt Geometry|ember 5.85 L 00square 11grid 21box 28boil 38fault 47flame 57divide 70plume
Red Circle of Guilt|red 5.91 L 00floor 11sigil 20chain 31cuff 39punch 49ink 60eclipse 71rain
Heart of a Heavy Star|force 6.1 L 00sky 10orb 18sink 29lens 38null 49spine 59sun 69repel
Leaden Sanctuary|edge 5.64 L 00bars 10veilwall 22cage 31nail 40press 51shards 61fault 70quake
Garden of Final Sleep|jade 6.04 L 00mist 10pool 21lotus 31spine 41eye 51rift 61eclipse 70swarm
Womb of Shifting Earth|amber 5.55 L 00fault 11quake 22tooth 32boil 40lift 50spires 60divide 69plume
Beyond Zero|noir 6.45 L 00glint 08split 17rift 26hour 36sink 43null 52invert 61repel 70sky`
const descriptor={
  palette,words,kind:'curse',category:'cursed-seals',firstId:3501,inspiration:'Cursed Seals'
}

export function curseCatalog(){
  return techniqueRows(rows,descriptor)
}
