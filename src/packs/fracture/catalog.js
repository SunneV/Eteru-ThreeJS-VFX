// Each verse identifies a gate arrangement and a flight path. Times are in
// hundredths of the sequence, shared by the GPU, fallback and camera.
const rows=`Firmament cleaver|An oblique cut splits the sky over a frozen moon.|301769 8f4aff 8cfff9|5.6 25 48 59
Orion's belt|Parallel tears send three cuts through one point.|081c61 008dff fff3ac|5.1 26 52 59
World crossing|Crossed tears open and eject a spark.|54062e ff285e ffeecd|4.7 24 43 53
Storm spectrum|Slender fissures revolve around a shared blade.|1b0c56 ad3eff ffacf1|6.2 32 54 68
Equatorial scar|A long horizontal fault disgorges a heat front.|5d1209 ff5914 fff6b0|4.9 21 41 52
Accretion crown|A plasma belt spirals beyond the event horizon.|4e1405 ff6806 fff4ad|7.5 31 56 70
Gravity tides|Twin shadows collide on decaying orbits.|091246 4a55ff d9f5ff|6.8 23 55 65
Last pulsar|Polar jets erupt from a dying star.|052c5e 09c5f3 ffe3d2|7.1 29 59 71
Orbit jump|Bright currents recoil as tilted disks collide.|510c3a f75791 96ffe4|5.5 28 51 64
Light limit|A falling cloud curls around a black disk.|172255 9a7cef ffd7a6|7.8 36 61 74
Thirteenth hour|The hands meet in a blast and its sparks freeze in place.|51300e f6a542 c3faff|7.4 28 46 72
Second minute|Offset clock faces suspend flying shards.|16375b 40bbf5 ffe3a0|6.5 22 48 66
Contact second|A pendulum cuts the dial just before time stops.|28214c eac1af d1fcff|6.9 27 44 68
Retrograde|Hands running backwards arrest a ring of sparks.|45062c e73957 ffc973|5.9 32 51 73
Eclipse of hours|Three spinning dials collide and freeze moving glass.|100e5a 9b67fa ffc380|8.1 33 53 76
Tunnel threads|Two gates braid threads of light into a knot.|102863 377eff f7a7ff|6.2 32 55 66
Gates of zenith|A vertical discharge connects opposing mouths of a tunnel.|143045 22e1d4 fffcbc|5.4 29 53 64
Twin arc|Pairs of charges race in arcs over an abyss.|672104 fa9f19 ffc7d6|5.9 24 50 62
Serpent route|A ring rises where two twisting paths meet.|092a1f 09de8a fdffb6|6.3 33 58 67
Bridge collapse|The tunnels drift apart after their currents collide.|341357 c534f3 79f9ff|6.6 27 52 64
Abyssal gaze|An eye opens in a star cloud. Its pupil contracts on impact.|591228 f52246 ffc571|6.7 31 57 67
Seer's dream|A golden gaze tilts under the pressure of spirals.|70270b f1a819 fff9d5|7.3 36 61 71
Meridian eye|A vertical cleft focuses rays from both sides.|140946 b03ef6 8dfbf2|5.5 22 45 58
Great watcher|Lesser pupils orbit a central eye.|092336 2ccda1 fbe68a|7.5 24 59 70
Medusa's gaze|Winding beams converge on an ice-blue iris.|102c66 278cff b9f6ff|5.3 34 52 61
Star battery|Three portals fire a salvo into the heart of the formation.|2d064f dc37ff ffe194|5.3 27 51 61
Cross of fire|Four portal cannons close a fiery pincer.|5e1913 fc670f fffdb3|5.6 29 49 58
Needle constellation|Five blue needles pour into a common well.|181556 116dff 98ffda|6.1 30 55 65
Six poles|Six eddies eject projectiles along bent paths.|3e0a37 e84583 b8fff6|6.7 32 57 69
Siege wreath|Seven foci merge inside a single ring.|4e2305 eaa21d fff1da|7.2 33 59 70
Shattered mirror|A monolith splits radially, revealing glints of distant galaxies.|082340 30d2ef ffc7ac|5.6 24 47 61
Midnight triangle|Three sharp edges cross the void and shatter its surface.|1a1954 755aef 7effef|6.8 34 58 69
Astral prison|A cage enclosing a luminous core breaks into glass scales.|0e3827 20d190 fff7b5|5.7 23 50 64
Crown fault|The spires of a crystalline crown turn inward one by one.|552505 f0a03e fff2bb|6.3 31 54 65
Glass rose|A layered mirror flexes and scatters sharp petals.|59082a ff3d6c fcbbff|6.5 27 51 63
Nebula blossom|Streams of light grow around a blossoming rift.|22104e 9948ff ffa070|7.3 35 58 68
Tidal lily|Cold petals curl into a narrow strait of blue light.|063665 00d5fc ffb5f5|6.9 30 56 69
Union of suns|Twin star rosettes fuse in a single flash.|742b0e f97417 fff38b|7.1 36 60 72
Void fern|Emerald shoots curl between collapsing petals.|0c3150 11da83 eeffb2|6.2 31 52 64
Falling star garden|Open blossoms cast streamers beyond the garden.|480652 ff49bc 99fcff|8 36 61 74`.trim().split('\n')
const stages=[
  ["Incision","Blades","Cleave","Breach"],
  ["Lensing","Accretion","Collapse","Jet"],
  ["Dial","Countdown","Time stop","Release"],
  ["Gates","Crossing","Collision","Separation"],
  ["Eyelids","Gaze","Focus","Recoil"],
  ["Portals","Volley","Collision","Wave"],
  ["Mirror","Stress","Fracture","Splinters"],
  ["Sprouting","Petals","Blossom","Dispersal"]
]
export function fractureCatalog(){
  return rows.map((row,variant)=>{
    const [short,name,colors,clock]=row.split('|')
    const [duration,l,h,w]=clock.split(' ').map(Number)
    const launch=l/100,hit=h/100,wave=w/100
    const family=Math.floor(variant/5),a=variant%5
    const phases=[0,launch,hit,wave,.866].map((time,i)=>[time,i<4?stages[family][i]:'Afterglow'])
    const type=['cut','quake','impact','blast','impact','blast','cut','blast'][family]
    const angle=family===3?[0,1.57,.14,.46,-.32][a]:[.86,.48,-.72,1.25,0][a]
    const focus=[0,2.7,0],origin=[-3.54*Math.cos(angle),2.7-2.27*Math.sin(angle),.47]
    if(family===3||family===5){
      const theta=family===3?angle+Math.PI:Math.PI*.5
      origin.splice(0,3,3.35*Math.cos(theta),2.7+1.93*Math.sin(theta),.4*Math.sin(theta*2))
    }
    const contacts=[
      {at:hit,type,power:[1.56,1.26,.91,1.17,.82,1.23,1.21,.93][family],span:family===2?.13:.31,x:Math.cos(angle),y:Math.sin(angle)},
      {at:wave,type:family===2?'blast':'wave',power:family===2?1.14:.64,span:family===2?.33:.47,x:-Math.sin(angle),y:.7}
    ]
    return {id:4721+variant,kind:'fracture',cat:'dimensional-fractures',short,name,variant,colors:colors.split(' ').map(c=>'#'+c),
      mods:[],duration,loop:false,size:1,energy:1,scaleTag:'epic',inspiration:'Dimensional Fractures',element:'Arcane',
      phases,contacts,cine:{rig:'fracture',launch,hit,wave,origin,focus}}
  })
}
