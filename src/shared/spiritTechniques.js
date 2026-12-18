// Spirit technique rows to records (spirit calligraphy, curse, breath).
// Expose the choreography in each locale, including the actual order of events.
export function spiritTechniques(rows,palette,words,kind,cat,base,inspiration){
  const captions={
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
    wreath:'wreath',zig:'zigzag',...words
  }
  return rows.trim().split('\n').map((row,variant)=>{
    const [short,notes]=row.split('|')
    const [pal,duration,scale,...beats]=notes.split(' ')
    const [element,...swatches]=palette[pal].split(' ')
    const name=beats.map(b=>captions[b.match(/[a-z]+/)[0]]).join(' → ')
    return {id:base+variant,cat,kind,short,name,colors:swatches.map(s=>'#'+s),
      mods:[],size:1,energy:1,duration:+duration,loop:false,variant,element,
      scaleTag:{S:'small',M:'medium',L:'epic'}[scale],inspiration,spiritScore:beats.join(' ')}
  })
}

export function gestureWindows(r,fallback){
  const score=(r.spiritScore||(fallback?fallback()[r.variant%100].spiritScore:'')).split(' ').filter(Boolean)
  return score.map((token,i)=>{
    const [,onset,shape,rotation]=token.match(/^(\d+)([a-z]+)([-+]\d+)?$/)
    const start=+onset*.01
    const next=i===score.length-1?1:+score[i+1].slice(0,2)*.01
    return {start,shape,rotation:Number(rotation)||0,span:Math.min(1-start,Math.max(.33,next-start+.2))}
  })
}


