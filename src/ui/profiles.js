import {looks,lookKeys,applyLook,normalizeLooks} from '../engine/looks.js'
export {looks,lookKeys,applyLook,normalizeLooks}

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
