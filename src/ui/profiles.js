// Look adjustments are independent of geometry, LOD and emission. Each look
// keeps its own values on the undo stack and in portable project files.
const optical={resolve:.94,lensBlur:.76,air:.72,fringe:0,softness:0,facets:0}
const cartoon={...optical,resolve:.78,lensBlur:.12,air:0,bloom:.04,heat:0,exposure:1,lightingPower:1,saturation:1.1,contrast:1.02,outline:1,levels:5,vignette:.2}
export const looks={
  cinematic:{...optical,fringe:.17,bloom:.75,heat:1,exposure:1,lightingPower:1,saturation:1,contrast:1,outline:0,levels:6,vignette:1},
  natural:{...optical,lensBlur:.48,air:.28,softness:.21,bloom:.12,heat:.28,exposure:1.07,lightingPower:1,saturation:.91,contrast:.97,outline:0,levels:8,vignette:.64},
  stylized:{...optical,lensBlur:.31,air:0,facets:.28,bloom:.24,heat:.45,exposure:1,lightingPower:1,saturation:1.16,contrast:1.06,outline:1,levels:7,vignette:.48},
  ink:{...optical,resolve:.89,lensBlur:.54,air:.52,fringe:.13,bloom:.62,heat:.31,exposure:1,lightingPower:1.04,saturation:1.1,contrast:1.04,outline:.9,levels:6,vignette:.73},
  cartoon:{...cartoon},
  toon:{...cartoon}
}
export const lookKeys=Object.keys(looks.cinematic)
export function applyLook(s,style){
  if(style===s.style)return {}
  const previous=Object.fromEntries(lookKeys.map(key=>[key,s[key]]))
  const cadence=['cartoon','toon'].includes(style)?'auto':s.cadence
  return {style,cadence,...looks[style],...s.looks?.[style],looks:{...s.looks,[s.style]:previous}}
}
export function normalizeLooks(data,ranges){
  const out={}
  for(const name of Object.keys(looks)){
    const record=data?.[name]
    if(!record)continue
    out[name]={}
    for(const key of lookKeys){
      const [,min,max]=ranges[key],value=record[key]
      if(Number.isFinite(value))out[name][key]=Math.max(min,Math.min(max,value))
    }
  }
  return out
}
export function styleOptions(s,{btn,icon,range,tr,modes,section,pic,cadence}){
  const profiles={
    cinematic:['Cinema','Bloom & depth'],
    natural:['Natural','Soft lighting'],
    stylized:['Stylized','Color blocks'],
    ink:['Ink & Glow','Outline & radiance'],
    cartoon:['Cartoon','Smooth'],
    toon:['Cartoon','Stepped · 15']
  }
  const keys={
    cinematic:['fringe'],natural:['softness'],stylized:['facets'],ink:['levels','fringe'],toon:['levels'],cartoon:['levels']
  }
  const cells=Object.entries(profiles).map(([k,[name,hint]])=>btn('set:style:'+k,
    pic(modes[k][1])+'<span><b>'+name+'</b><small>'+hint+'</small></span>',
    name+' · '+hint,'choice'+(s.style===k?' selected':''),'aria-pressed="'+(s.style===k)+'"')).join('')
  const rows=list=>list.map(key=>range(key)).join('')
  const optics=['resolve','lensBlur',...(['natural','cinematic','ink'].includes(s.style)?['air']:[]),'vignette','heat']
  return '<div class="profileTabs">'+cells+'</div>'+
    btn('compare',icon('grid')+'Compare 6 styles','Compare styles','action')+
    section('character','Look controls',rows(keys[s.style])+range('outline')+cadence+
    '<p class="cadenceNote">Camera sampling is independent. Adjust it in Camera.</p>')+
    section('light','Light',rows(['exposure','bloom','lightingPower']))+
    section('look','Color',rows(['saturation','contrast']))+
    section('optics','Optics',rows(optics)+
      '<small class="hint">Eco reduces optical processing.</small>',false)
}
