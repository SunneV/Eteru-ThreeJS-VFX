import {celestia,scoreContacts} from '../celestia/index.js'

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

// Faceted spell geometry is kept in local space. The celestial batcher supplies
// tapered ribbons, wind, level of detail, stage envelopes and secondary motes.
export function grimoire(group,r){
  const {PI,sin,cos,sqrt}=Math,t=2*PI,sgn=[-1,1]
  return celestia(group,r,(name,{line,lance,flare,oval,path,bolt,random})=>{
    const hex=(x,y,z,rad,motion)=>{
      const pt=i=>[x+rad*cos(t*i/6),y+rad*sin(t*i/6),z]
      for(let j=0;j<6;j++)line(pt(j),pt(j+1),.039,0,motion)
      path(8,rad*.866,2,motion,u=>[x+rad*(u*2-1),y,z-.02,Math.min(1,4*u,4-4*u)],0,1)
    }
    switch(name){
    case 'hive':
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        if(Math.abs(i+j)>2)continue
        const x=i*.89,y=(j+i*.5)*1.03
        hex(x,2.61+y,.4-.118*(x*x+y*y),.565,7)
      }
      break
    case 'lens':
      for(const s of sgn){
        oval(0,2.61,1.05*s,1.38,1.38,0,.048,0,1)
        oval(0,2.61,.91*s,1.32,1.32,0,.102,2,1)
        for(let i=0;i<12;i++){
          const a=t*i/12,x=cos(a),y=sin(a)
          line([x*1.52,2.61+y*1.52,s*1.05],[x*1.29,2.61+y*1.29,s*1.05],.031,0,1)
          lance([x*1.23,2.61+y*1.23,s*1.05],[0,2.61,0],.022,0,1)
        }
      }
      flare(0,2.61,0,1.19)
      break
    case 'wand':
      for(const s of sgn){
        lance([-.92,.28,0],[.64,4.36,0],.073,5,4,s*.07)
        lance([.51,4.02,0],[.96,5.15,0],.11,5,4,s*.46)
        lance([.74,4.23,0],[.89,4.94,0],.13,2,4,s*.09)
      }
      flare(.81,4.53,0,.98,4)
      for(let i=0;i<3;i++)oval(.8,4.51,0,.84-.1*i,.46,.39,.031,0,4,.2,5.87,i*1.05)
      break
    case 'gild':
      for(let i=0;i<75;i++){
        const a=random()*t,y=random()*4.43+.28,radius=.18+random()*1.75
        const x=cos(a)*radius+.44*sin(1.71*y),z=sin(a)*radius
        lance([x,y,z],[x+random()*.42,y+.14+random()*.61,z+.26],.019+random()*.071,5,4,.1,.07,(y-.2)*.027)
        if(i%6===1)flare(x,y,z,.19+random()*.32,4)
      }
      break
    case 'crystal':
      for(let j=0;j<9;j++){
        const a=t*j/9,x=cos(a),z=sin(a),h=.89+random()*1.72+(z<-.72?1.32:0)
        const foot=[x*1.5,.05,z*1.41],peak=[x*2.39,h+1.23,z*2.11]
        for(let i=0;i<4;i++){
          const v=i*PI/2,k=[x*2+.32*cos(v),h,z*1.79+.31*sin(v)]
          line(foot,k,.117,2,7);line(k,peak,.12,2,7)
          line(k,peak,.024,0,7)
        }
        flare(...peak,.46,7)
      }
      break
    case 'quilt':
      for(let j=0;j<10;j++){
        const a=t*j/10
        for(const s of sgn)path(31,.043,0,1,u=>{
          const h=4.33*u,r=1.54+.34*cos(t*u*2),b=a+s*PI*u
          return [r*cos(b),.47+h,r*sin(b),.18+.82*sin(PI*u)]
        })
        const x=1.75*cos(a),z=1.75*sin(a)
        for(const s of sgn)line([x,2.95,z],[x+s*.2,2.45,z],.05,5,1)
        line([x-.14,2.62,z],[x+.14,2.62,z],.029,0,1)
      }
      break
    case 'knot':
      for(let i=0;i<3;i++)path(152,i===0?.139:.027,i===0?2:0,2,u=>{
        const a=t*u,b=2*a,rad=1.5+.66*cos(a*3)+.118*i
        return [rad*cos(b),2.61+rad*sin(b),.79*sin(a*3)]
      })
      break
    case 'erode':
      for(let i=0;i<42;i++){
        const a=random()*t,x=cos(a)*(.1+random()*2.49),y=2.6+sin(a)*(1+random()*1.5),z=random()*2-1
        const size=.09+random()*.21
        const p=[x,y,z],q=[x+size,y-.12,z+.14],v=[x-.12,y+size*1.91,z-.12]
        lance(p,v,size*.72,2,8);line(q,v,.027,0,8);line(p,q,.021,0,8)
      }
      break
    case 'well':
      flare(0,2.61,0,1.45,9)
      for(let i=0;i<13;i++)path(57,i%3===0?.145:.038,i%3===0?3:0,2,u=>{
        const a=t*i/13+u*3.4,rad=1.23+1.49*u*u
        return [cos(a)*rad,2.61+sin(a)*rad,-.66*u,.07+sin(PI*u)]
      })
      for(let j=0;j<4;j++)oval(0,2.61,0,2.77-j*.15,.35+j*.055,1.2,.04,0,0,.18,5.87,-.33)
      break
    case 'ray':
      for(let j=0;j<6;j++){
        const a=t*j/6
        path(58,j===0?.33:.039,j===0?3:0,6,u=>{
          const v=a+u*11,rad=j===0?0:.19
          return [6.8*u-3.4,3.8-2.27*u+rad*cos(v),4*u-2+rad*sin(v),.02+sqrt(sin(PI*u))]
        })
      }
      lance([-3.4,3.8,-2],[3.4,1.53,2],.109,0,6)
      flare(3.2,1.6,1.9,1.58,6)
      break
    case 'mirror':
      for(let i=0;i<5;i++){
        const a=t*i/5
        for(const rad of [.67,.76])oval(2*cos(a),2.59,2*sin(a),rad,1.34+.42*rad,0,.052,0,1)
        lance([2*cos(a),.89,2*sin(a)],[2*cos(a),4.31,2*sin(a)],.61,2,1)
      }
      break
    case 'dart':
      for(let i=-2;i<=2;i++){
        const x=i*1.33
        lance([x,3.62,-2.36],[x*.75,1.66,2.46],.091,0,6,x*.14,0,.027*(i+2))
        lance([x*.83,1.98,1.69],[x*.74,1.58,2.67],.161,5,6)
        flare(x*.75,1.66,2.46,.68,6)
      }
      break
    case 'tower':
      for(let i=0;i<8;i++){
        const a=t*i/8,x=cos(a),z=sin(a)
        line([x*1.32,.1,z*1.32],[x,4.16,z],.093,5,1)
        line([x,4.16,z],[0,5.69,0],.047,0,1)
        for(const s of sgn)lance([x*1.19,2.17,z*1.19],[x,4.16,z],.032,0,1,.26*s)
      }
      for(const y of [.36,.48,3.91,4.16])oval(0,y,0,1.48,0,1.48,.058,0,1)
      flare(0,5.69,0,.76)
      break
    case 'blossom':
      for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        const a=t*i/9+j*.35,x=cos(a),z=sin(a),r=2.89-j*.7
        path(26,.45-j*.063,2,7,u=>{
          const l=u*r
          return [x*l,1.25+.72*j*u+.89*sin(u*PI*.92)+u*u*.62*j,z*l,.015+sin(PI*u)]
        },.037*j)
      }
      flare(0,2.29,0,1.89)
      break
    case 'moths':
      for(let j=0;j<17;j++){
        const a=j*2.399,x=cos(a)*(1.55+random()),z=sin(a)*1.76,y=.51+random()*3.89
        for(const s of sgn){
          lance([x,y,z],[x+s*.29,y+.32,z+.1],.106,1,5,s*.06)
          lance([x,y,z],[x+s*.21,y-.18,z-.06],.059,2,5)
        }
        flare(x,y,z,.18,5)
      }
      break
    case 'blocks':
      for(let j=0;j<13;j++){
        const a=j*2.399,x=cos(a)*1.91,y=.5+j*.29,z=sin(a)*1.72,h=.16+random()*.32
        for(const s of sgn)for(const w of sgn){
          const p=[x+h*s,y+h*w,z-h],q=[p[0],p[1],z+h]
          line(p,q,.064,5,1);line(p,[x-h*s,p[1],p[2]],.036,0,1);line(q,[p[0],y-h*w,q[2]],.052,0,1)
        }
        line([x,y-h,z],[x,y+h,z],h,2,1)
      }
      break
    case 'flareline':
      flare(0,2.61,0,2.37)
      for(const s of sgn){
        lance([0,2.61,0],[s*4.38,2.61,0],.071,0,7)
        for(let i=0;i<6;i++)flare(s*(1.59+i*.42),2.61,0,.09+random()*.28,7)
      }
      break
    case 'chimes':
      for(let j=0;j<14;j++){
        const a=j*t/14,x=2.22*cos(a),z=1.54*sin(a),y=2.42+1.24*cos(3*a)
        line([x,y,z],[x,4.69,z],.027,0,1)
        line([x,y+.56,z],[x,y,z],.079,5,1)
        oval(x,y,z,.19,0,.19,.051,0,1)
        flare(x,y-.2,z,.49,1)
      }
      oval(0,4.69,0,2.22,0,1.54,.064,0,1)
      break
    default:return false
    }
    return true
  })
}
export {scoreContacts}
