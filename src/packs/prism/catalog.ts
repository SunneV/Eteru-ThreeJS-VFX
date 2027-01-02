// A score is a list of gesture codes followed by their start time as a
// percentage. Add a row, or add a new gesture to the lexicon and player.
export function prismCatalog(){
  const pigments={
    f:['Fire','4a0759 ff3375 fff089'],
    a:['Fire','2f1369 ff6b23 59ffed'],
    s:['Light','661490 ffdf22 fff5f0'],
    p:['Arcane','29155f d326ff 48ffff'],
    b:['Lightning','521590 33f3ff ffd742'],
    i:['Ice','25156c 39baff abfff5'],
    c:['Ice','082971 1df8d3 ff8bfc'],
    w:['Water','150b67 5566ff 3dffdb'],
    m:['Metal','50134b ff2c99 a2fffa'],
    k:['Cosmos','231057 9265ff fff071']
  }
  const phrases={
    A:'Triangle flare', B:'Fuse', C:'Flame crown',
    D:'Pyramid', E:'Jet blast', F:'Wings', G:'Upthrust',
    H:'Ice grid', I:'Tall needle', J:'Rightward surge',
    K:'Blade spin', L:'Left cascade', M:'Sheet fracture',
    N:'Fire band', O:'Collapse', P:'Peaks', Q:'Backdraft',
    R:'Launch rack', S:'Falling tips', T:'Twin wedges',
    U:'Frost chips', V:'Split', W:'Fan', X:'Shear',
    Y:'Beam split', Z:'Short circuit',
    a:'Auger', b:'Diamond', c:'Heat swirl',
    d:'Glass rain', e:'Surge', f:'Horizon',
    g:'Core rupture', h:'Cube', i:'Pillars',
    j:'Ricochet', k:'Phase shift', l:'Iris',
    m:'Reverse cut', n:'Paired trails', o:'Cone',
    p:'Side blast', q:'Quench', r:'Edge ignition',
    s:'Focal point', t:'Stairs', u:'Shattered mirror',
    v:'Downstroke', w:'Droplet jet', x:'Rift',
    y:'Skyburst', z:'Pressure wave'
  }
  const rows=`f32|Ignition Crown|B3 D13 C23 I30 y50 d59
a36|Solar Turbine|A4 K15 l25 E37 g52
p29|Great Moth|b5 F12 n27 X42 u57
f27|Tunnel Flash|x4 G11 o26 a33 y59
s30|Noon Edge|s3 Y19 v32 M48 z53
m25|Razor Mill|r4 K10 J29 p43 e57
b24|Spark Knot|Z4 n11 T21 e33 g52
a33|Split Thruster|B4 R10 N19 V33 F44 y58
p32|Plasma Flower|A5 l10 W22 C32 g49
k35|Stellar Fall|y5 S8 d21 O36 G52 z57
i33|Thermal Cage|M3 H11 h23 Q37 u51
c30|Cold Wedge|U4 t11 T23 v40 q52
w31|Block Storm|w4 h10 R25 i38 U57
i35|Mirror Bastion|r3 P8 H19 J35 u51 d58
c38|Ice Run|x5 t8 j24 I32 y54 U59
i32|Snow Prism|d3 D12 b19 s34 q51
w26|Tidal Wall|L4 w11 H23 O32 z48
b30|Live Frost|H3 U14 Z24 e37 X53
c34|Frozen Bloom|M4 I8 W18 F29 d46 q58
i33|Crystal Collapse|i3 b11 h19 v36 M49 U56
m28|Crimson Drift|J5 p17 j30 V43 r54
a30|Heat Ram|N4 T14 J25 z41 M53
f30|Triple Spur|R4 J12 L25 g38 Q52
m26|Return Knife|X4 m15 j32 K44 e57
b30|Neon Zigzag|B3 j11 Z19 r31 Y42 y59
p35|Wall Ride|H6 t11 k20 m34 x48 E55
f27|Hinge Turn|A4 m9 K23 V41 g56
s28|Comet Tail|y5 L7 Q16 c29 E46
a34|Raging Arc|n5 j16 G32 a38 F49
p31|Swallow Turn|F4 V9 m20 n33 s48 g63
k38|Sky Beacon|D3 o13 I25 y43 l50 d59
s34|Storm Lens|l3 s14 Z21 e33 E49
p35|Orbital Glass|u4 b11 K19 k32 d46 O56
b32|Pulsar|e5 l13 o25 Y37 E50
k37|Antistar|S4 c14 O25 b36 X45 g59
p33|Dimensional Sill|r4 h13 k25 F41 p54
s36|Dawn Ring|f4 l12 s24 I38 y56
k40|Zenith Gate|i3 V9 D18 a34 k44 y58
m32|Satellite Crash|h6 u15 S24 v36 x52 z60
b30|Core Fission|b3 Z10 T18 Y32 g45 F55
w31|Jet Cooler|N4 w13 c25 q38 U53
c36|Pressure Test|M4 h9 s21 w37 u49 z57
a35|Hot Valve|K3 N13 Z23 c35 G46 Q55
i32|Cold Nebula|U5 n9 k22 O38 d51
w34|Arc Extinguisher|C3 G11 w18 J31 q48 M58
c28|Glacial Tube|t4 H8 a21 L32 U53
w35|Cooling Well|x4 o14 S23 w36 c49 q58
i30|Twin Dam|P5 i10 f23 T36 H49
b31|Capacitor|h5 e14 n19 Z31 I42 z58
c36|Water Grind|w4 K13 b22 m35 V48 d58
f34|Ember Stack|G4 i12 c21 C34 E47 y59
a31|Furnace Keel|r4 T11 o24 v33 Q49
f38|Cathedral of Fire|P3 i9 D20 W32 I43 d58
m32|Grid Breaker|H3 J12 m19 X29 u42 p54
a33|Underground Forge|M4 N9 r18 G32 W45 C56
f28|Red Spotlight|s4 o11 A24 E34 C51
m35|Vertical Rotor|B5 a10 I18 K24 F38 y52
f31|Ember Staircase|r4 t10 J23 L36 Q48
s34|Crown Hammer|C3 b14 v26 z42 R52
a33|Kiln Breach|D5 Q13 O23 x39 G47 p57
b32|Cross Salvo|R4 n11 X27 Z39 g54
p29|Triangle Cipher|A4 r13 K20 l36 Y48
m30|Ammo Belt|f4 R9 p21 J29 j43 e58
s30|Spike Cascade|W3 S16 v28 i37 M53
b32|Electromagnet|i3 Z11 O25 E38 z53
m36|Turret Nest|t3 h12 R20 K31 Y43 d59
p28|Vacuum Lance|o4 a12 T26 p39 g53
k33|Satellite Rain|l3 y12 S16 h28 d40 z55
s30|Crescent Volley|n4 W10 L23 j36 V51
b36|High Voltage|P4 Z10 Y23 e38 I47 y61
p40|Light Dispersion|f4 s10 D19 b28 Y39 F54
k34|Mirror Maze|h3 i10 k18 j30 u47 d56
m32|Folded Horizon|f4 m11 t23 v38 M52
s36|Solar Mosaic|b3 D10 A22 l28 W40 s52
p33|Meridians|n4 k13 o21 a35 g49
b28|Flux Diamond|b5 H10 e25 V36 X52
k35|Folding Star|K4 W14 O23 T35 b43 y57
s30|Oblique Cut|t3 r12 X21 v32 J46
i33|Fine Faceting|H4 l11 m24 b35 u50 U59
m34|Seam Blade|N3 f14 T22 V37 x51 Q59
w34|Cloudburst Wheel|L4 d12 K18 w33 M48 q57
c30|Under the Ice|H4 M10 c16 o29 G44 U57
i36|Eastern Glacier|P3 J12 i22 t33 S44 v53
w34|Neon Falls|f3 n12 d20 L32 w47 z55
b29|Grid Jump|H4 j10 G22 k34 E49
c38|Ice Curtain|y3 d6 P13 H22 u39 w49 q61
i32|Glass Corkscrew|b5 a14 U23 I32 Z45 u54
f34|Chamber Rupture|h4 C13 x24 s35 g51 Q59
m33|Thermal Plating|N3 A9 H17 p32 e45 T54
a36|Scorched Mirror|f5 Q12 u23 O31 D41 C54
k40|Orbit End|k3 c10 S20 O30 G42 Y54
p37|Light Volcano|x4 P11 g23 a30 W45 d58
m34|Steel Wing Snap|F4 X14 T23 r35 K43 p57
b39|Spectrum Accelerator|A5 K13 n21 e31 E45 z61
a36|Reverse Engine|R3 Q13 V22 N35 J47 M56
f40|Wildfire|B4 N11 x19 C27 F39 G47 y61
c40|Permafrost|w3 q12 P22 b30 V41 I50 d62
s39|Golden Hour|f4 l10 Y22 W30 C44 s55
p40|First Refraction|A3 b11 k19 T28 Z37 Y48 g61
f43|Final Spark|B4 r11 D17 O28 G40 F47 y61`
  return rows.split('\n').map((row,variant)=>{
    const [spec,short,script]=row.split('|')
    const [element,colors]=pigments[spec[0]]
    const describe=script.split(' ').map(key=>phrases[key[0]]).join(' · ')
    return {id:3701+variant,cat:'neon-geometry',kind:'prism',short,name:describe,variant,script,
      duration:Number(spec.slice(1))/10,loop:false,size:1,energy:1,mods:[],element,inspiration:'Neon Geometry',
      scaleTag:Number(spec.slice(1))>=34?'epic':'medium',colors:colors.split(' ').map(c=>'#'+c)}
  })
}
