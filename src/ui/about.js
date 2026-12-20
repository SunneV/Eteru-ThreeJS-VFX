import {icon,socialBadge} from './icons.js'
import {version} from '../i18n/lang.js'
import {escapeHtml as esc} from './dom.js'

const profiles=[
  ['x','X','https://x.com/_SunneV_','@_SunneV_'],
  ['yt','YouTube','https://www.youtube.com/@SunneV','@sunnev'],
  ['github','GitHub','https://github.com/SunneV','SunneV']
]
const repository='https://github.com/SunneV/Eteru-ThreeJS-VFX'
function releaseLink(cls='releaseMark'){
  return '<a class="'+cls+'" href="'+repository+'" target="_blank" rel="noopener noreferrer" title="Open the Eteru-ThreeJS-VFX repository">v'+version+'</a>'
}
export function creatorLinks(showVersion=false){
  return (showVersion?releaseLink():'')+'<strong>SunneV</strong>'+profiles.map(([key,site,url,handle])=>{
    return '<a href="'+url+'" target="_blank" rel="noopener noreferrer" title="'+url+'" aria-label="'+site+' · '+handle+'">'+
      socialBadge(key)+'</a>'
  }).join('')
}

export function help(showModal,btn){
  const features=[
    ['Choose an effect','Search the library by name or #ID. Roll the dice for a random preset.'],
    ['Generate a variation','Use Tune to adjust scale and motion. Try a new palette, wind direction or render style.'],
    ['Export','Save a Three.js module, a shader atlas, an image or a video. Save a JSON project to reuse the settings.']
  ]
  const shortcutGroups=[
    ['Playback & Timeline',[['Space','Play / pause'],['R','Replay from start'],[', / .','Step frame'],['I / O','Set A–B points'],['P','Loop phase or range'],['T','Show / hide tracks'],['Drag divider','Retime effect phases']]],
    ['Library & Navigation',[['K','Effect library'],['J','JavaScript catalog'],['G','3D stills gallery'],['L','Random effect'],['←  →','Previous / next effect']]],
    ['Studio Pro & Camera',[['Shift+S','Scene Catalog'],['N','Node Graph Inspector'],['D','Live Debugger & Gizmos'],['Shift+L','Live MCP Sync'],['0 / C','Reset camera / View'],['M','Preview sound']]],
    ['Workspace',[['Ctrl Z / Y','Undo / Redo'],['H','Hide / show HUD'],['F','Fullscreen'],['?','About & shortcuts'],['Drag header','Move panel'],['Double-click header','Reset panel position']]]
  ]
  showModal('help','About & Shortcuts','book',
    '<div class="about">'+
      '<div class="aboutHero">'+
        '<div class="aboutBrand">'+
          '<h3>Eteru-ThreeJS-VFX '+releaseLink('aboutVer')+'</h3>'+
          '<p>Procedural VFX generator for Three.js r187 and WebGL 2. Open Combat Studio to build attacks or browse the effect library by use.</p>'+
        '</div>'+
        '<div class="creatorLinks">'+creatorLinks()+'</div>'+
      '</div>'+
      '<div class="aboutCards">'+features.map(([t,d])=>'<div class="aboutCard"><b>'+t+'</b><p>'+d+'</p></div>').join('')+'</div>'+
      '<div class="aboutSectionTitle">Keyboard Shortcuts</div>'+
      '<div class="shortcutGrid">'+shortcutGroups.map(([title,rows])=>
        '<div class="shortcutGroup"><h4>'+title+'</h4>'+
        rows.map(([k,label])=>'<div class="shortcutRow"><span>'+label+'</span><kbd>'+k+'</kbd></div>').join('')+
        '</div>').join('')+
      '</div>'+
      '<div class="aboutFoot">'+
        '<span class="aboutCredit">Apache-2.0 · <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX" target="_blank" rel="noopener noreferrer">Source code</a></span>'+
        btn('licenses',icon('file')+'Licenses & Notices','View Apache-2.0 and third-party licenses','action')+
      '</div>'+
    '</div>')
}
export async function licenses(showModal){
  let text=document.querySelector('#licenses')?.textContent
  if(!text)try{
    const r=await fetch('./licenses.txt')
    if(r.ok)text=await r.text()
  }catch{ /* Development server: read the individual license files below. */ }
  if(!text)try{
    text=(await Promise.all(['LICENSE','NOTICE','THIRD_PARTY.md',...['three','bree-serif','nunito'].map(k=>'vendor/'+k+'.LICENSE.txt')].map(async name=>(await fetch('./'+name)).text()))).join('\n\n')
  }catch{text='LICENSE · NOTICE · THIRD_PARTY.md'}
  showModal('license','Licenses','book','<pre>'+esc(text)+'</pre>')
}
