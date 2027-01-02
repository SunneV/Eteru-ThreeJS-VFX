// Cue scores of biome, tempest and duel records (catalog rows to records).
// Timing notation used by tempest.js and duel.js. A cue is a path name,
// a percentage onset, and optional /roll/scale. The release follows the
// next cue with an overlap that depends on whether the path is ballistic.
// The words below also form a bilingual choreography summary in the library.
export function biomeScores(start,cat,kind,inspiration,swatches,scores){
  const glossary=`creep ground veins
lotus energy bloom
stamen luminous filaments
swarm spark swarm
trunk twisted columns
arch ward arch
hanging hanging strands
fern feather fan
jaws snapping jaws
spit debris arc
fall falling seeds
grove rising spires
mushroom cloud bloom
web web
hood dome
lance straight thrust
spray spray
petals falling petals
braid double braid
tide surge
branch branching streams
lattice grid
tether coiled thread
cocoon cocoon
burst detonation
crown spiked crown
bow drawn bow
dart converging darts
shards shard volley
spine rising spikes
sickle crescent
twin twin slashes
coil coil
whip whip
snare closing snare
basket woven cage
inward compression
cut cleave
split rift
spiral spiral
needles needle volley
claw claw marks
crash vertical strike
fork fork
frond spreading fronds
surf breaking wave
wing wingspan
wakes ground wake
bell bell
trident trident
spring jet
shelf shelf
cataract waterfall
rib vault
helix double helix
veil veil
fountain fountain
fan fan
shoal shoal
pool pool
knot knot
auger auger
break breakup
rain rain
twister funnel
fissure fissure
geysers geysers
plates breach
islands levitation
field force field
crush recoil
glass hourglass
dunes dunes
tremor vibration
comet comet
stairs staggered ledges
leaves foliage
plume smoke column
bolt lightning
prism prism
dew dew condensation
funnel mist intake
cap storm front
hail hail
orbit satellite orbit
slug projectile strike
ash ash gust
pressure pressure wave
river river current
flare plasma flare
cross weapon clash
edge blade arc
ward spell shield
drill rush
parry parry
axe axe
wedge ice wedge
sabre running cut
counter riposte
steel steel storm`
  const lexicon=Object.fromEntries(glossary.split('\n').map(s=>[s.slice(0,s.indexOf(' ')),s.slice(s.indexOf(' ')+1)]))
  const fast=new Set('spit lance dart burst spray shards cut twin sickle whip split needles claw crash wakes fan shoal auger break tremor comet bolt slug pressure flare cross edge drill parry axe sabre counter steel'.split(' '))
  return scores.trim().split('\n').filter(Boolean).map((line,variant)=>{
    const [short,plan]=line.split('|')
    const [pigment,length,direction,...parts]=plan.split(' ')
    const [element,hex]=swatches[pigment]
    const path=parts.map(part=>{
      const [,shape,onset,angle='0',scale='1']=part.match(/^([a-z]+)(\d+)(?:\/(-?\d+))?(?:\/([.\d]+))?$/)
      return {shape,start:+onset,angle,scale}
    })
    const describe=path.map(p=>lexicon[p.shape]).join(' → ')
    const cues=path.map(({shape,start,angle,scale},i)=>{
      const next=path[i+1]?.start??100
      const end=Math.min(100,next+(fast.has(shape)?23:shape==='dew'||shape==='funnel'?32:43))
      return [shape,start,end,scale,angle].join(':')
    }).join(' ')
    const duration=Math.abs(length)
    return {id:start+variant,cat,kind,short,name:short+' — '+describe,
      colors:hex.split(' ').map(s=>'#'+s),mods:[],size:1,energy:1,duration,loop:+length<0,variant,element,
      scaleTag:duration>4.65?'epic':duration<3.12?'small':'medium',inspiration,cues,tilt:+direction}
  })
}
