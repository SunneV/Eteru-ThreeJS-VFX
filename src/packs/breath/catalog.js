import {techniqueRows} from '../../shared/spirit/techniques.js'

const palette={
  wave:'Water 02185a 008cd6 bbfff9', ice:'Ice 163a68 55dbfb f7ffff',
  spray:'Water 09113a 00bba4 cbfff6', fog:'Air 182552 8abee8 f1ffef',
  peach:'Nature 521049 f16081 ffe3bb', grove:'Nature 11211f 5ab14d ffef7c',
  sun:'Fire 4a071d ff3706 ffef5f', dawn:'Light 3a0d26 ff8a31 ffffbc',
  storm:'Lightning 2d1456 8659ff c6ffff', volt:'Lightning 45201c ffa721 fffff7',
  ore:'Metal 11223d aab9ce fff6dd', dusk:'Shadow 140934 7632b5 f5bbff',
  sand:'Earth 3d180c c9763a ffd48a', wind:'Air 073234 19d69b ebffcd',
  rose:'Poison 341441 ae49d9 ffbded', ruby:'Blood 4d0828 e31b38 ffc8ac'
}
const words={
  crest:'breaker',fin:'fin',river:'current',ripple:'ripple',
  cascade:'cascade',coil:'water coil',oar:'oar',
  talon:'talons',scorch:'scorch',cinder:'firebrands',
  blaze:'ring of fire',mane:'mane',rush:'dash',
  sparkline:'electric edge',strike:'lightning strike',rail:'lightning trail',
  fern:'fern',petal:'petals',leaf:'leaf',cliff:'cliff',
  silk:'silk',drift:'drift',lunar:'crescent',furrow:'furrow'
}
const rows=`Rising Breaker|wave 3.65 L 00pool 09river 21crest 35foam 44arc+22 54fin 67spray
Current at My Back|spray 3.04 M 00wisp 14river-17 28rush 42scoop 55ripple 67mist
Waterfall Edge|wave 3.38 L 00rain 12cascade 27reed 38pool 49crest 62foam
Cup of the Spring|spray 3.96 M 00droplet 12ripple 25oar 36lotus 48jet 62mist
Coiled River|wave 3.6 M 00river 14coil 24drain 39hook 51foam 65spray
Azure Fin|ice 2.72 M 00pool 13fin 26line+12 39rush 49slice 66ripple
Steaming Cut|spray 3.02 M 00mist 15oar-23 27wave 37sparkline 48foam 64plume
Twin Harbors|wave 3.44 L 00twin 10oar 20oar+180 33crest 47cross 56ripple 69spray
Wheel of the Deep|wave 4.27 L 00drain 14coil 26halo 37fin 47arc-45 60cascade 71pool
Ocean Floor|spray 4.61 L 00mist 10river 21dome 31press 44quake 56jet 64crest 73foam
Campfire Claw|sun 2.72 M 00glint 15talon 26scorch-12 42cinder 56fan 69plume
Split Torch|sun 3.41 L 00flame 13fork 24mane 37twin 48scorch+25 60spray
Kindling Circle|dawn 3.28 M 00floor 14cinder 28blaze 40lift 50palm 66sun
Flame Gallop|sun 2.96 L 00rush 10mane 26hook 36scorch 52flare 65plume
Hearth Dance|sun 4.31 L 00pool 12flame 26scorch+36 36arc-32 44blaze 56cinder 68mist
Sun Leap|dawn 3.57 L 00scoop 10lift 23rush+32 38sun 51fall 61cinder 72quake
Glowing Trail|sun 3.02 M 00furrow 12rush 27scorch 38line 49flame 62gust
Forge Roar|dawn 3.81 M 00glint 12cinder 28roar 39mane 50fan 62blaze 72spray
Meteor Trace|sun 3.43 L 00sky 12comet 23scorch-43 36quake 48cinder 60spires 71plume
Scarlet Wildfire|ruby 4.57 L 00brush 11scorch 21cross 34blaze 43wings 54mane 65cinder 74mist
Raindrop Dash|volt 2.57 M 00rain 13rush 25sparkline 38dart 49strike 65spray
Cloud Edge|storm 3.62 L 00mist 12rail 24line 36sparkline+25 45fork 59bolt 71roar
Thunder Trident|volt 3.14 M 00tri 14rail 27fork 36strike 51needles 66quake
Lightning in the Sheath|volt 2.34 S 00glint 17line 29sparkline 43rush 59flare 69scar
Tempest Arch|storm 3.47 L 00bolt 13scoop 25sparkline-14 40dome 52rail 64rain
Grass Spark|volt 3.12 M 00fern 12glint 27rail 39furrow 54cinder 64gust
Divided Sky|storm 3.98 L 00sky 12scar 25strike 34cross 45sparkline 57shards 70mist
Return Current|storm 3.28 M 00river 11sparkline 25invert 34rail+180 49hook 62bolt
Silver Lightning Rod|ore 3.65 L 00reed 10lift 24strike 33helix 48bars 60sparkline 70spray
Chain of Sparks|volt 3.74 L 00glint 11rush-18 20rail+26 31zig 43rush+19 51sparkline 62strike 73roar
Moorland Streak|fog 3.19 M 00mist 11drift 26wisp 39silk 51line-15 66gust
Turning Fern|wind 3.61 M 00leaf 11fern 23spiral 33arc 47swarm 58drift 69mist
Wind Wedge|wind 2.74 M 00gust 14rush 24fork 37talon 51fan 65drift
Unseen Step|fog 3.76 M 00floor 10mist 24rush 34veil 44lunar 54wisp 67ripple
Migration Arc|wind 3.92 L 00quill 14swarm 25leaf 37wings 48scoop 61drift 71sky
Cloud Ribbon|fog 4.22 L 00mist 11silk 25braid 38drift 52helix 63dome 72rain
Quiet Circle|wind 4.11 M 00pool 14ripple 26wreath 39leaf 48lasso 60silk 72mist
Swallow Curtain|fog 3.23 M 00veil 14talon 27twin 42wings 51rush+25 67quill
Vertical Squall|wind 3.62 L 00furrow 11jet 21drift+60 36lift 49reed 62gust 72swarm
Silent Eye of the Gale|fog 4.65 L 00drift 12spiral 25eye 38hole 49silk 58invert 69roar
Petals After Rain|peach 3.83 M 00rain 11ripple 23leaf 34petal 49lotus 61gust 73swarm
Bud in a Closed Palm|peach 3.32 S 00palm 15knot 27lotus 37petal 52fan 67glint
Orchid Venom|rose 3.69 M 00thorn 13leaf 26needles 37dart 46petal 58spray 70mist
Fern on Stone|grove 3.85 L 00cliff 12scar 25fern 39lift 50leaf 63scoop 71swarm
Bough Turn|grove 3.14 M 00reed 14fork 23fern 38hook 51arc 65leaf
Late Summer Fragrance|peach 4.13 L 00wisp 13silk 26wreath 37petal 49drift 60sky 69mist
Twilight Sting|rose 2.78 M 00glint 11wings 25rush-29 34needles 44talon 56petal 68veil
Rose Maze|peach 4.4 L 00floor 12thorn 23fern 36spiral 49petal 57cross 70lotus
Green Rain|grove 3.86 M 00leaf 14swarm 25rain 38furrow 50fern 62wreath 73glint
Nectar Trap|rose 4.25 L 00droplet 12petal 24pool 37drain 47thorn 57ribs 69swarm
First Fault|sand 3.32 L 00quake 13furrow 28cliff 42palm 53shards 65plume
Iron Trail|ore 2.75 M 00chain 14rush 27furrow 38line 49sparkline 65scar
Avalanche Edge|ice 3.88 L 00cliff 14flake 27fall 38drift 48shards 59arc 71mist
Broken Looking Glass|ore 3.33 M 00mirror 13talon 29cross 39shards 53lunar 66spray
Dune Wall|sand 4.01 L 00gust 12drift 26cliff 40wave 54scoop 64plume 74mist
Steel Cable Knot|ore 3.67 M 00braid 15knot 24chain 37lasso 49rush 58sparkline 69lock
Precipice Edge|sand 3.47 L 00cliff 13line 24scar 39fall 47furrow 58quake 70shards
Wolf Teeth|ore 3.24 M 00roar 14talon+24 24fork 36hook 52twin 65spray
Snow Shelf|ice 3.63 L 00drift 11furrow 24cliff 34spires 48flake 58shards 68rain
Column of Dust|sand 4.17 L 00floor 12furrow 25plume 36helix 49lift 61drift 72sky
Crescent on Water|dusk 3.96 M 00pool 11lunar 23mirror 37oar 51ripple 62sky 71mist
Sickle Glint|ore 2.49 S 00glint 11hook 24lunar-36 37rush 50line 67spray
Silver Full Moon|ice 4.41 L 00sky 12lunar 24halo 36orb 50cascade 62flake 71mist
Comet Braid|dusk 4.25 L 00quill 12silk 22braid 35comet 48lunar 59shards 70sky
Shadow on the Summit|dusk 4.12 L 00cliff 13veil 25lunar 38fall 50talon 62plume 72mist
New Moon Mirror|dusk 3.59 M 00mirror 14hole 24lunar 39invert 52scar 68glint
Severed Constellation|storm 4.51 L 00sky 13lunar 26cross 37sparkline 49shards 58rail 70spray
Night Under Snow|ice 4.08 L 00mist 12drift 27lunar 41flake 54ripple 67pool
Clock of Clear Skies|dawn 4.56 L 00clock 12lunar 24hour 36silk 48sun 61lift 73sky
Crown Eclipse|dusk 4.9 L 00crown 10halo 25lunar 37veil 47hole 60talon 70roar
Acrobat's Ribbon|peach 3.25 M 00silk 16scoop 27invert 37rush-15 47lasso 63petal
Spinning Whip|ruby 3.47 M 00knot 11silk 24spiral 36hook 51scorch 65scar
Dancing Sleeves|peach 4.45 L 00twin 10silk 23mirror 34wings 45silk+180 58lotus 69petal
Vine Braid|grove 3.96 M 00fern 11braid 23silk 36knot 49leaf 60swarm 71gust
Stream Serpent|spray 3.83 L 00river 13silk 26coil 40dart 51fin 61crest 71foam
Thread of Fire|sun 3.29 M 00glint 13wisp 26silk 37scorch 52cinder 66mist
Wind Beneath the Cloak|wind 3.56 M 00veil 15gust 24silk 39lift 51rush 67drift
Scarlet Knot|ruby 3.84 M 00silk 12lasso 25knot 39palm 50cross 61petal 70spray
Nine Bends|rose 3.49 L 00zig 11silk 26thorn 36chain 48dart 58talon 70swarm
Scarf in a Blizzard|ice 4.38 L 00rain 12silk 26drift 37helix 49flake 62rush 71mist
Rainbow Over the Falls|spray 4.52 L 00cliff 11cascade 23foam 32halo 43lunar 52crest 67spray
Baptism by Lightning|storm 4.19 L 00pool 11ripple 22strike 34jet 47sparkline 57cascade 70mist
Magma River|sun 4.05 L 00furrow 13river 24flame 37crest 47scorch 60cinder 70plume
Water Lily|peach 4.43 L 00pool 10ripple 21leaf 34oar 45lotus 56foam 68petal
Sandstorm|sand 4.65 L 00gust 12furrow 22drift 34helix 46cliff 56talon 67plume
Sunlit Thunder|volt 4.24 L 00sun 12strike 22rail 36mane 48sparkline 59blaze 71roar
Bloom on Ice|ice 4.74 L 00flake 10cliff 23fern 35shards 47petal 57cascade 69mist
Flower in Moonshadow|dusk 4.96 L 00lunar 12veil 24leaf 37lotus 50talon 59petal 71sky
Northern Lights|wind 4.46 L 00sky 11silk 22drift 33wave 44sparkline 57wings 67mist
Forge Awakening|ore 4.51 L 00cliff 12reed 25cinder 37strike 49scorch 59chain 68shards
Great Ocean Arc|wave 5.79 L 00pool 09river 20crest 29coil 38fin 47arc+24 57cascade 68foam 74spray
Day of Burning Skies|sun 5.98 L 00sky 10sun 20mane 31rush 39scorch 49blaze 56wings 68cinder 74plume
Storm Hunter|volt 5.28 L 00rain 10rail 19rush 26strike 35talon 43sparkline 52zig 61bolt 71roar
Flowers on Four Winds|peach 5.72 L 00fern 10leaf 20gust 33silk 42petal 54wings 61drift 70lotus
Ridge of the Earth|sand 5.97 L 00furrow 10quake 21cliff 31spires 41rush 51cross 60shards 71plume
Moon Between Worlds|dusk 6.04 L 00sky 10mirror 19lunar 31drain 41veil 52arc-23 61lunar+170 70spray
White Gorge|ice 5.67 L 00cliff 10cascade 21drift 31flake 42talon 50fall 59shards 70mist
Torn Silk Sky|ruby 5.39 L 00wisp 11silk 20braid 30rush 37sparkline 47scorch 57scar 68petal
Forest Spirit Vortex|grove 5.95 L 00floor 10fern 21leaf 32swarm 41helix 50drift 61wreath 70sky
Breath of First Light|dawn 6.37 L 00glint 09lunar 18lift 28sun 38rush 46mane 56blaze 64sparkline 72wings`
const descriptor={
  palette,words,kind:'breath',category:'elemental-swordplay',firstId:3801,inspiration:'Elemental Swordplay'
}

export function breathCatalog(){
  return techniqueRows(rows,descriptor)
}
