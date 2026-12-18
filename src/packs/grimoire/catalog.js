// Original spellbook. A row is a bilingual name, ink, seconds (+ for a loop)
// and four cues ordered by their entrance on the common spell timeline.
export function grimoireCatalog(){
  const ink={
    gold:['Light','82371c ffab35 fff8be'],mint:['Arcane','163663 47efd2 fff8c0'],
    frost:['Ice','293381 51caff e5fffc'],fire:['Fire','921635 ff622c fff388'],
    leaf:['Nature','104839 74de66 fff1a6'],void:['Shadow','120a31 7449db ffad73'],
    wave:['Water','121954 1faec4 adffe7'],rose:['Arcane','701649 ff6996 ffeba1'],
    star:['Cosmos','231356 705eff 9efff8'],ore:['Earth','62232c cc793c ffe58f'],
    storm:['Lightning','260961 6968fd fff2b0'],wind:['Air','2a5777 70d6b7 f3fff7']
  }
  const scores=[
    // The college of wards
    'Amber Bastion|gold 5.3 wand hive lens gild',
    'Shelter in the Snow|frost 6.4+ basin crystal hive veil',
    'Closing the Rift|mint 3.8 rip quilt hive knot',
    'Scribe’s Nullification|void 4.7 books hive erode well',
    'Beam Refraction|star 3.6 ray hive mirror dart',
    'Lantern Spire|wave 5.8+ tower lens hive sun',
    'Pollen Ward|leaf 6.1+ tree hive blossom moths',
    'Gateless Keep|ore 5.7 fault blocks hive nest',
    'A Thousand Splinters|storm 4.1 hive storm cross crystal',
    'Cushioned Blow|wind 3.5 comet tide hive feathers',
    // Scripts in motion
    'Silver Comma|mint 2.8 wand dart moon flareline',
    'Record of the Blaze|fire 3.7 books ray dart embers',
    'Sky Stitch|frost 4.4 quilt steps dart arrow',
    'Sunlit Dispatch|gold 3.4 sun lens ray gild',
    'Reversed Flight|star 3.9 arrow mirror dart sphere',
    'Piercing the Plate|ore 3.5 blocks ray fault erode',
    'Course Correction|storm 3.3 wand lens dart storm',
    'Upstream Thread|wave 3.7 veil dart tide knot',
    'Shadow Inquiry|void 3.9 moon ray well rip',
    'Wind from the South|wind 4.6 flock flareline dart spiral',
    // Gilding and entropy
    'Alchemy of Ruins|gold 5.1 blocks erode gild sun',
    'Summer Effigy|gold 5.7 tower tree gild moths',
    'Coin of Fate|gold 4.4 lens altar mirror gild',
    'Golden Shroud|gold 6.1+ veil quilt gild embers',
    'Copper Root|ore 4.2 wand fault tree gild',
    'Feast of Sparks|fire 3.5 crown gild moths comet',
    'Light Beneath the Crust|gold 4.8 sphere crystal erode gild',
    'Noon Shard|gold 3.1 gild dart cross flareline',
    'Thawing Memory|frost 4.6 books crystal gild tide',
    'Brass Stair|gold 5.3 steps chimes gild blades',
    // Collapse, hunger and spatial magic
    'Bottomless Well|void 6.8+ knot well sphere flareline',
    'Missing Chapter|star 5.3 books tower well erode',
    'Silence After the Storm|storm 4.9 storm well knot basin',
    'Stone Heavier Than Night|ore 4.3 fault blocks well comet',
    'Division of Space|void 4.9 mirror rip well cross',
    'Equinox|star 6.5+ sun mirror moon well',
    'Calling the Void|void 5.7 wand knot well hands',
    'Sourceless Falls|wave 6.1+ well veil chimes basin',
    'Chimney Wind|wind 4.4 tower well spiral feathers',
    'Last Ink|void 4.7 quilt well ray erode',
    // Everyday enchantments elevated to battlefield scale
    'Spring in Midwinter|leaf 5.6 crystal blossom tree moths',
    'Lights on the Path|mint 6.4+ steps moths chimes flareline',
    'Whisper in Leaves|leaf 6.8+ tree knot moths flock',
    'Fabric of Rain|wave 5.1 chimes quilt veil tide',
    'Compass Rose|rose 5.9+ wand blossom star spiral',
    'Twilight Glade|star 7.4+ moon tree chimes moths',
    'House of Mist|wind 5.9 arch quilt tower veil',
    'Garden on the Cliff|leaf 5.3 blocks fault blossom lilies',
    'Unravelling Thorns|rose 4.6 knot rose erode moths',
    'Meadow Breeze|wind 4.1 blossom tide flock flareline',
    // Minerals and elemental transformations
    'Palace of the North|frost 6.3+ basin tower crystal crown',
    'Splitting the Geode|ore 4.6 sphere fault crystal dart',
    'Cloud Anvil|storm 4.4 storm blocks smite flareline',
    'Glass Thaw|wave 5.2 mirror crystal erode basin',
    'Obsidian Arch|void 4.9 arch crystal bow arrow',
    'Continental Shift|ore 5.7 fault steps blocks tide',
    'Ice Lute|frost 5.6+ harp chimes crystal star',
    'Inverted Mountain|ore 5.1 tower blocks hour comet',
    'Firing Clay|fire 4.8 blocks smite erode embers',
    'Glacier Wreath|frost 5.3 lilies knot crystal moon',
    // Applied optics
    'Mirror Gallery|mint 6.8+ arch mirror lens steps',
    'Storm Lens|storm 4.8 sphere lens storm smite',
    'Beyond the Water Wall|wave 5.7+ veil mirror basin moths',
    'Crooked Looking Glass|void 4.4 mirror knot rip sickle',
    'Light Interception|gold 4.1 dart lens chains star',
    'Bending the Horizon|star 5.2 tide lens mirror sphere',
    'Last Ray of Winter|frost 4.3 crystal lens ray moon',
    'Reflected Bloom|rose 6.7+ basin blossom mirror rose',
    'Spark Magnification|fire 3.8 embers lens sun comet',
    'Line of Sight|wind 3.9 wand mirror bow flareline',
    // Inscriptions, ink and memory
    'Windborne Library|wind 6.9+ books tower flock quilt',
    'Sealing Wax|rose 4.4 wand quilt altar gild',
    'Endless Page|star 7.2+ books knot hour spiral',
    'Spell Written in Rain|wave 4.9 veil books wand ray',
    'Burnt Parchment|fire 4.1 books quilt erode embers',
    'Stellar Manuscript|star 6.1 wand books lens star',
    'Ice Lace|frost 5.1 knot quilt crystal cross',
    'Forest Tale|leaf 5.8 books tree blossom chimes',
    'Black Margin|void 4.6 books mirror erode rip',
    'Ciphered Map|mint 4.8 quilt sphere steps dart',
    // Time and weather
    'Midday Bell|gold 5.5 hour chimes sun flareline',
    'A Minute to Dawn|rose 6.4+ moon hour lens blossom',
    'Last Drop Echo|wave 5.3 basin chimes sphere tide',
    'Loop of Seasons|mint 7.8+ hour tree crystal blossom',
    'Night Clock|star 7.6+ sphere hour knot chimes',
    'Sand of Memories|ore 4.6 hour erode steps gild',
    'Storm Between Pages|storm 4.5 books chimes storm dart',
    'Enchanted Monsoon|wave 5.8 knot spiral veil ray',
    'Solstice Fire|fire 5.6 star tower sun embers',
    'Orchard Reborn|leaf 6.5 erode tree moths blossom',
    // Grand incantations
    'Citadel of a Thousand Mirrors|mint 6.8 tower mirror hive ray',
    'Death of a Constellation|void 6.4 star well erode gild',
    'Porcelain Sky|frost 6.5 quilt arch crystal fault',
    'Grand Revision|star 7.1 books knot lens flareline',
    'March of Giants|ore 5.8 steps blocks tower storm',
    'Timeless Garden|leaf 8.2+ hour blossom tree quilt',
    'Final Bulwark|storm 6.3 chains hive storm erode',
    'Solar Library|gold 7.3 books sun tower gild',
    'Falling Ocean|wave 6.7 well sphere veil crystal',
    'Dawn After a Thousand Winters|rose 7.8 crystal chimes blossom sun'
  ]
  const cues={
    wand:'Wand',hive:'Hex ward',lens:'Lens',gild:'Gold dust',
    crystal:'Crystals',quilt:'Woven runes',knot:'Knot',erode:'Disintegration',
    well:'Well',ray:'Beam',mirror:'Mirrors',dart:'Volley',tower:'Tower',
    blossom:'Bloom',moths:'Moths',blocks:'Blocks',flareline:'Flash',chimes:'Chimes',
    basin:'Vortex',veil:'Curtain',rip:'Rift',books:'Books',sun:'Sun',
    tree:'Tree',fault:'Cracks',nest:'Cage',storm:'Storm',cross:'Slash',
    comet:'Comet',tide:'Wave',feathers:'Feathers',moon:'Moon',embers:'Embers',
    steps:'Stairs',arrow:'Arrows',sphere:'Orbit',flock:'Flight',spiral:'Spiral',
    altar:'Seal',crown:'Crown',blades:'Blades',hands:'Hands',star:'Star',
    arch:'Gate',lilies:'Lilies',rose:'Rose',smite:'Smite',bow:'Bow',
    harp:'Harp',hour:'Hourglass',sickle:'Sickle',chains:'Chains'
  }
  return scores.map((s,i)=>{
    const [short,config]=s.split('|'),[key,len,...score]=config.split(' ')
    const [element,colors]=ink[key],duration=parseFloat(len)
    const describe=score.map(x=>cues[x]).join(' → ')
    return {id:3401+i,cat:'ancient-grimoire',kind:'grimoire',short,name:describe,
      colors:colors.split(' ').map(x=>'#'+x),mods:[],size:1,energy:1,duration,loop:len.endsWith('+'),variant:i,
      element,scaleTag:i>=90||duration>=5.2?'epic':'medium',inspiration:'Ancient Grimoire',score}
  })
}
