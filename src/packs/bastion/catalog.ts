// Stable ordering is part of the project JSON format. Append new shapes at the end.
const forms=`Sovereign mirror|0|1|0.08|Convex buckler with concentric gold filigree|mirror buckler convex filigree ring gold
Dawn crest|1|3|0.22|Crowned kite shield with a central ridge|kite crown crowned ridge crest plate
Last watch|2|0|0.8|A glass wall splits along the impact front|cracked fractured glass wall pane split fault
Thousand scales|3|0|0.25|A hemisphere woven from cells of light|dome hemisphere scales honeycomb cells
Magnetosphere|4|2|0.08|Curved magnetic lines enclose a sphere|magnetic sphere magnetosphere flux lines
Sealed well|5|1|0|Inlaid seals guard a cylindrical tower|cylinder tower seals well runes
Raven wings|6|5|0.22|Layered raven feathers form a rigid shield|raven feathers wings bird shadow mantle
Garden arch|7|4|0.15|A high arch contains an opalescent membrane|arch membrane opal opalescent gate
Glass phalanx|8|0|0.6|Five interlocked pavises|wall phalanx formation pavise tower five
Glacier curtain|9|4|0.95|Fractured ice spires bear a crushing weight|ice glacier curtain spires shards fractured
Observer cage|10|3|0.05|Metallic ribs enclose a hollow core|cage ribs metal iron skeletal hollow
Sixfold keep|11|0|0.35|Six moving walls protect a central point|hexagon hexagonal fortress keep prism rotating
Time vault|12|5|0.17|Prismatic edges split light across a cube|cube box prism time spectral edges
Hourglass|13|2|0|A pinched waist concentrates magnetic pulses|hourglass time magnetic pinch pulse
Vernal lotus|14|4|0.1|Eight closing petals fold over the sanctuary|lotus flower bloom petals sanctuary bud
Double helix|15|5|0|Two elastic ribbons protect a vertical axis|helix twin spiral ribbons double dna
Atlantean ring|16|2|0|A levitating torus absorbs incoming waves|ring torus halo floating wave
Three orbits|17|1|0.1|Intersecting hoops form a defensive gyroscope|orbit rings hoops gyroscope astral
Vanguard wedge|18|3|0.4|A pointed prow deflects strikes to the sides|wedge prow prowhead deflect vanguard plates
Rose window|19|1|0.08|A twelve-lobed stained glass rosette|stained glass window rose rosette radial
Breakwater|20|2|0.24|A concave tidal wall divides the surge|wall curved concave tidal wave water
Dusk boundary|21|5|0.63|Two opposing crescent blades|crescent moon twin blades dusk
Crown of thorns|22|3|0.1|Forward-facing spikes protect the perimeter|crown spikes thorns perimeter spiked
Sanctuary|23|1|0.24|Four gold faces meet at the summit of a pyramid|pyramid gold triangular sanctuary
Void diamond|24|5|0.61|Eight crystal facets trap the charge|diamond crystal facets octahedron charge
Storm pavilion|25|2|0.35|A wide canopy flares above a narrow stem|canopy storm funnel pavilion
Carapace|26|0|0.15|Overlapping carapace segments unfold along an axis|armor carapace scales plates shell segmented
Silk snare|27|1|1|Radial fractures cross an octagonal web|web spider silk cracked fracture octagon
Light cathedral|28|4|0.18|A sanctuary of six lancet arches|cathedral gothic arches arch sanctuary
Cyclone arc|29|5|0|A spinning rim crowns a flaring vortex|cyclone arc vortex spinning wind tornado
Titan ribs|30|3|0.59|Arcing ribs form a vaulted tunnel|ribs arch tunnel vault curved
Endless ribbon|31|4|0|A one-sided ribbon with a Möbius twist|mobius möbius twisted ribbon infinity
Light shutter|32|3|0.15|Pivoting shutters intercept the wave|shutter slats wave gate
Mirror flower|33|5|0.2|Seven mirrors surround a convex central lens|mirror flower lens petals convex
Twin bastion|34|0|0.78|Two concentric domes receive a strike|twin double dome concentric layers
Avalanche|35|4|0.95|Twelve slanting crystals form a bulwark|avalanche shards crystals slanted ice
Sunshade|36|1|0|Scalloped parasol with a solar crown|parasol crown sun solar shade
Iris shutter|37|3|0.46|Eight shutter leaves surround a narrow aperture|iris aperture leaves shutter lens
Rolling wave|38|2|0.19|A crest of water curls above the protected zone|water wave tidal curled rushing
Broken sky|39|0|1|Individual shield fragments separate after a direct hit|broken fragments broken-sky shattered cracked sky`.trim().split('\n')
const palettes=['1941b7 36caff d5fdff','923415 ffb434 fff3ca','074760 19d3a6 c5ffff','85151e f76739 fff3ba','2b3c96 87acff eeefff','3a1077 c150ff e2ffff']
export function bastionCatalog(){
  return forms.map((line,i)=>{
    const [short,variant,finish,damage,name,tags]=line.split('|')
    const keywords='bastion barrier shield defense impact absorb shatter breach implode cleave dissolve '+tags
    const sustained=+damage<.34
    return {id:4501+i,kind:'bastion',cat:'barriers',short,name,keywords,variant:+variant,finish:+finish,damage:+damage,impactX:0,impactY:.04,force:1,
      colors:palettes[finish].split(' ').map(s=>'#'+s),shieldMode:'powered',wardBreak:'burst',loop:true,duration:sustained?6:5.2,shockRadius:1,spall:1,energy:1,size:1,scaleTag:'epic',inspiration:'Barriers',element:['Arcane','Light','Water','Fire','Ice','Shadow'][finish],mods:[]}
  })
}
