const baseCaptions={
  arc:'arc',arrow:'arrow',bars:'bars',bell:'bell',bolt:'thunderbolt',
  box:'cube',braid:'braid',brush:'ink stroke',chain:'chain',clock:'clock',
  comet:'comet',cross:'crosscut',crown:'crown',dart:'dart',dome:'dome',
  drain:'drain',droplet:'droplet',eye:'eye',fall:'fall',fan:'fan',
  flake:'snowflake',flame:'flame',flare:'flare',floor:'ground circle',
  foam:'foam',fork:'fork',gate:'gate',glint:'spark',gust:'gust',
  halo:'halo',helix:'helix',hole:'abyss',hook:'hook',hour:'hourglass',
  invert:'inversion',jet:'geyser',knot:'knot',lasso:'lasso',lift:'ascent',
  line:'horizontal cut',lock:'lock',lotus:'lotus',mirror:'reflection',mist:'mist',
  needles:'needles',orb:'sphere',pages:'sheets',palm:'thrust',plume:'plume',
  polygon:'polygon',pool:'pool',press:'pressure',quake:'quake',quill:'quill',
  rain:'rain',reed:'vertical cut',ribs:'ribs',roar:'roar',scar:'scar',
  scoop:'scoop',script:'script',seal:'seal',shards:'shards',sky:'stars',
  slice:'slice',spiral:'spiral',spires:'spires',spray:'spray',square:'square',
  sun:'sun',swarm:'swarm',thorn:'thorns',tri:'triangle',twin:'double strike',
  veil:'veil',wave:'wave',waves:'ripples',web:'web',wings:'wings',wisp:'wisp',
  wreath:'wreath',zig:'zigzag'
}
const scaleTags={S:'small',M:'medium',L:'epic'}

// A descriptor may be reused across multiple calls. Only the palette lookup
// is shared for the duration of a call. Every effect owns its editable arrays.
export function techniqueRows(rows,{palette,words,kind,category,firstId,inspiration}){
  const captions={...baseCaptions,...words}
  const swatches=new Map()
  const descriptor={kind,category,firstId,inspiration,captions}
  return rows.trim().split('\n').map((row,variant)=>{
    const [short,notes]=row.split('|')
    const [pal,duration,scale,...beats]=notes.split(' ')
    const key=palette[pal]
    if(!swatches.has(key)){
      const [element,...colors]=key.split(' ')
      swatches.set(key,{element,colors:colors.map(color=>'#'+color)})
    }
    return technique(descriptor,variant,{short,duration,scale,beats},swatches.get(key))
  })
}

// Expose the choreography in each locale, including the actual order of events.
function technique({kind,category,firstId,inspiration,captions},variant,{short,duration,scale,beats},{element,colors}){
  const name=beats.map(b=>captions[b.match(/[a-z]+/)[0]]).join(' → ')
  return {id:firstId+variant,cat:category,kind,short,name,colors:colors.slice(),
    mods:[],size:1,energy:1,duration:+duration,loop:false,variant,element,
    scaleTag:scaleTags[scale],inspiration,spiritScore:beats.join(' ')}
}
