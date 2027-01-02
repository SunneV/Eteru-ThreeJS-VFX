// Times are authored seconds, height is the centre of the first power stroke.
// A species owns its point of emergence, palette and landing count.
type View = [number[],number[],number]
interface Framing {opening?:View,handoff?:View,end?:View,lift?:number,crest?:number}
function species(form,short,element,colors,description,keywords,events,count,type,framing:Framing={}){
  const [birth,origin,hit,height,release,duration]=events
  // Each gesture holds its silhouette before the scales leave for the habitat.
  const shed=hit+release,home=duration-1.12
  const opening=framing.opening??[[-1.85,3.54,8.06],[0,.91+origin*.52,0],46]
  const handoff=framing.handoff??[[-2.25,4.91,9.36],[0,1.56,0],47]
  const end=framing.end??[[-2.7,5.44,9.02],[0,1.24,0],46]
  const lift=framing.lift??0,crest=framing.crest??0
  const overview=[[.36,4.01,11.67],[0,2.84,0],49]
  return {form,short,element,colors,name:description,keywords,birth,origin,hit,height,duration,shed,home,
    point:[0,height,0],previewAt:hit+.42,echoes:[[birth,.54,[0,origin,0],'wave']],
    phases:[[0,'Gather'],[birth,'Rise'],[hit-.84,'Charge'],[hit,'Impact'],[hit+.32,'Bloom'],[shed,'Dissolve']],
    seed:{count,layout:3,direction:true,size:true,pattern:true,path:true},sort:{type,role:'ambient'},
    fit:1.51,overview,mirror:1,
    camera:[[0,...opening],
      [birth/duration,[-.72,2.48,7.27],[0,.56+origin*.82,0],43],
      [(birth+1.28)/duration,[1.27,3.98,10.84+lift],[0,height+.04+.61*lift,.26],48.5],
      [(hit-.32)/duration,[.81,3.88,10.69],[0,height+.23+crest*.48,.23],48],
      [(hit+.32)/duration,[.34,3.34,9.63+crest],[0,height+.23+crest*.69,.27],47],
      [shed/duration,[-1.25,3.78,10.96],[0,height+.2+crest*.51,.24],48],
      [(shed+.54)/duration,[-1.64,4,10.87],[0,height-.04,.24],48],
      [home/duration,...handoff],[1,...end]]}
}

export const records=[
  species('admiral','Maple Admiral','Nature',['#25112d','#fb333e','#fff4ba'],
    'Dry maple keys spin and take root in the soil. The red admiral opens in the updraft and its scales plant a second spiral of seeds.',
    'vanessa atalanta red admiral maple samara leaf scarlet wind woodland',
    [1.45,0.49,4.47,2.77,1.215,8.85],[7,10],'wind'),
  species('malachite','Malachite Vine','Nature',['#072f2c','#50e565','#f5fb87'],
    'Spiralling tendrils lift a green chrysalis. The malachite opens its wings and tiny emerald scales light the tips of the vines.',
    'siproeta stelenes malachite green vine emerald chrysalis garden',
    [1.83,1.56,4.94,3.04,1.675,9.7],[5,8],'growth'),
  species('peacock','Peacock in the Sun Garden','Light',['#33133e','#f95730','#ffe17b'],
    'A golden flower opens at sunrise and releases a peacock butterfly. Its four eyespots flash and the smaller flowers turn towards the sparks.',
    'aglais io european peacock eyespot nectar golden flower sunflower',
    [1.57,0.96,4.72,2.94,1.74,9.32],[6,9],'growth'),
  species('oakleaf','Oakleaf Masquerade','Nature',['#362138','#ac6125','#ffc365'],
    'A falling oak leaf lands on a mossy branch. Its halves unfold into blue and copper wings, stirring a whirl of dry leaves in their wake.',
    'kallima inachus oakleaf leaf camouflage autumn branch dry foliage',
    [2.08,0.44,5.21,3.23,1.31,9.64],[6,10],'wind'),
  species('luna','Silk of the Moon','Light',['#083b58','#89eeb1','#fffcc9'],
    'Moonlight unwinds a suspended cocoon. A pale luna moth rises through the threads and its last scales string them with pearls.',
    'actias luna silk moon cocoon pale tails pearl thread starry',
    [1.81,1.58,4.86,3.48,1.285,9.61],[6,9],'aura'),
  species('comet','Comet of Amber','Light',['#461934','#ffbf24','#fff9bd'],
    'Two amber comets cross and a long-tailed moth emerges from the flare. Its trailing ribbons pull the scattered lights into a double spiral.',
    'argema mittrei madagascan comet moth amber spiral ribbons saturniid',
    [1.57,1.85,4.83,4.09,1.56,9.79],[7,10],'trail',{lift:.85,crest:.39}),
  species('owl','Twilight Owl','Shadow',['#161332','#c57947','#ffd899'],
    'A bronze iris opens in the dark and reveals an owl butterfly. Its eyespots flash, sending the moving shadow of each blade across the floor.',
    'caligo owl eye brass iris bronze eclipse twilight night',
    [1.64,1.23,4.87,2.91,1.49,9.35],[5,8],'aura'),
  species('atlas','Lantern Atlas','Fire',['#511427','#ef6734','#ffe593'],
    'A lantern opens its paper shutters and an atlas moth steps into the light. The sparks caught in its transparent windows kindle a circle of lanterns.',
    'attacus atlas moth lantern oriental kite paper light fireflies',
    [1.96,1.67,5.13,3.06,1.695,9.76],[5,8],'fire'),
  species('morpho','Morpho of the Blue Tide','Water',['#031b60','#087aff','#74fffc'],
    'Two wave fronts meet and lift a blue morpho on a crown of spray. Each returning scale strikes the pool and sets off another ripple.',
    'morpho menelaus blue iridescent pool rising tide ripples crown spray',
    [1.57,0.36,4.63,3.05,1.53,9.22],[6,9],'water-flow'),
  species('glasswing','Rain Glasswing','Water',['#181f50','#67cedc','#fff0bc'],
    'Drops of rain merge into a clear globe and a glasswing breaks through. Its wings scatter the beads across a circle of rippling pools.',
    'greta oto glasswing translucent rain refraction raindrop prism',
    [1.73,0.84,4.94,2.83,1.225,9.68],[7,11],'water-flow'),
  species('frost','Frost Orange-Tip','Ice',['#29365e','#d1f6ff','#ff933d'],
    'A frost flower cracks open under the ice. The orange tips of a butterfly warm its petals and droplets run from their melting ends.',
    'anthocharis cardamines orange tip frost ice blossom thaw drop',
    [1.84,0.93,5.08,2.91,1.42,9.95],[6,8],'ice'),
  species('swordtail','Swordtail of the Reef','Water',['#081737','#6cffd0','#ffffda'],
    'Coral branches part and a striped swordtail rises between two jets of foam. Its trailing tips draw twin wakes and luminous beads settle on the reef.',
    'graphium swordtail black white stripes mint foam reef coral sea',
    [1.62,1.27,4.9,4.03,1.36,9.57],[5,8],'water-flow',{lift:.38}),
  species('monarch','Monarch of Ash','Fire',['#24142e','#ff620f','#ffe394'],
    'Cracked coals turn in a shower of ash. A monarch climbs into the hot air and beats the embers back into flame.',
    'danaus plexippus monarch flame orange wing ember cinder ash',
    [1.82,0.52,4.85,2.95,1.49,9.54],[6,10],'fire',{crest:.45}),
  species('jay','Storm Jay','Lightning',['#110f42','#2cddff','#c6ff6b'],
    'Two electric branches meet above a ring of charged stones. The spotted jay flings the current from its wingtips back to the stones.',
    'graphium agamemnon tailed jay green lightning current storm branch electric',
    [1.59,1.66,4.49,3.12,1.18,8.93],[6,9],'lightning',{lift:.38}),
  species('sunset','Sunset Mosaic','Light',['#201047','#d74898','#ffcb59'],
    'Light passes through a mosaic of suspended glass. A sunset moth carries its colours away and returns them to the broken panes.',
    'chrysiridia rhipheus madagascan sunset moth mosaic stained glass rainbow',
    [2.04,1.24,5.29,3.37,1.785,10.05],[7,11],'aura',{
      opening:[[-1.78,3.42,8.97],[0,2.38,0],47]}),
  species('birdwing','Birdwing of the Eclipse','Cosmos',['#101b35','#0dcd74','#ffcc44'],
    'A black moon covers a golden sun and a giant birdwing breaks free of the corona. Its green scales mark the return of daylight around the rim.',
    'ornithoptera birdwing green solar eclipse corona day dawn orbit',
    [2.13,2.11,5.44,3.28,1.49,10.4],[6,10],'aura',{
      handoff:[[-.12,2.11,9.08],[0,2.31,-.27],47],end:[[.91,2.92,9.46],[0,2.26,-.37],46]})
]
