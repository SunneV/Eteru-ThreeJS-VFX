// Creative Studio's Blocks mode uses editable analogues. Exact mode keeps
// the original draw batches, including the integrated volume.
const parts={
  orb:['charge-orb','Core','Charged core'],
  trail:['motion-trail','Trail','Swept trail'],
  beam:['beam-tube','Beam','Energy column'],
  runes:['runic-ring','Seal','Glyph circle'],
  lightning:['arc-lightning','Arc','Branching discharge'],
  crystals:['crystal-vein','Debris','Faceted fragments'],
  smoke:['volume-plume','Fluid','Suspended vapour'],
  sparks:['spark-burst','Sparks','Secondary particles'],
  wave:['shockwave-ring','Wave','Pressure front'],
  impact:['impact-flash','Impact','Contact flash'],
  vortex:['twin-vortex','Core','Spiral flow'],
  flower:['butterfly-flower','Core','Petal layers'],
  shield:['hex-barrier','Shield','Protective shell'],
  portal:['portal-gate','Seal','Threshold'],
  cracks:['ground-crack','Impact','Surface fissures'],
  blades:['ribbon-slash','Trail','Blade arc'],
  warning:['ground-wave','Seal','Warning perimeter'],
  chains:['aether-loom','Trail','Binding strands'],
  rain:['ice-ribbons','Trail','Falling streaks']
}
export function anatomy(study){
  return study.parts.split(' ').map(key=>{
    const [block,role,label]=parts[key]
    const after=key==='impact'||key==='wave'||key==='cracks'
    return {partId:'stage:'+key,label,role,blockId:'blk-'+block,
      timing:[after?study.hit??0:0,1],descriptionKey:'graphParts.atlasPart',description:label+' in '+study.title+'. '+study.note}
  })
}
