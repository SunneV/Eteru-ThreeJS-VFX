import {timecode} from '../i18n/lang.js'
import {t} from '../i18n/runtime.js'
import {icon} from './icons.js'

export const exportRange=(duration,selection)=>t('delivery.range',{
  start:timecode(duration*selection[0]),end:timecode(duration*selection[1])
})

export function setExportTitle(dialog,title){
  const heading=dialog.querySelector('#modalName')
  if(heading)heading.textContent=title
}

export function setExportLabel(button,selector,text,tip=text){
  button.querySelector(selector).textContent=text
  button.title=tip
  button.setAttribute('aria-label',tip)
}

const option=(action,glyph,title,detail)=>({action,glyph,title,detail})
const section=(title,tone,...rows)=>({title,tone,rows:rows.filter(Boolean)})

// Only presets and Creative documents offer engine export. A scene and a
// fight both capture their own camera and playhead.
function menuGroups({mode,time,selection,duration,canRecord,audio}){
  const preset=mode==='preset',creative=mode==='creative'||mode==='composition',fight=mode==='combat'
  const fullAuthoring=preset||creative
  const range=selection&&selection[1]-selection[0]>.0001
    ?exportRange(duration,selection):t('delivery.full',{time:timecode(duration)})
  const gif=option('save:gif','film',t('delivery.gif'),range)
  const png=option('save:png','image',t('delivery.still'),timecode(time)+' · '+(fight?'1920 × 1080':t('delivery.longEdge')))
  const project=option('save:json','save',preset?t('delivery.projectFile'):t('delivery.creativeFile'),preset?t('delivery.projectHint'):t('delivery.creativeHint'))
  return fullAuthoring?[
    section(t('delivery.animation'),'motion',gif,canRecord?option('save:clip','video',t('delivery.clip'),audio?t('delivery.withSound'):t('delivery.silent')):''),
    section(t('delivery.engines'),'engine',option('save:js','code',t('delivery.module'),t('delivery.moduleHint')),
      option('save:atelier','layers',t('delivery.atelier'),t('delivery.atelierHint')),
      option('save:ports','cube',t('delivery.shaders'),t('delivery.shadersHint'))),
    section(t('delivery.images'),'images',png,option('save:alpha','alpha',t('delivery.alpha'),t('delivery.alphaHint')),
      option('save:sheet','grid',t('delivery.sheet'),t('delivery.sheetHint'))),
    section(t('delivery.project'),'project',project,
      creative?option('shareDoc','link',t('delivery.copy'),t('delivery.copyHint')):'',
      option('save:offline','zip',t('delivery.archive'),t('delivery.archiveHint')),
      option('import','folder',t('delivery.load'),t('delivery.loadHint')))
  ]:[
    section(t('delivery.capture'),'motion',gif,png),
    fight?section(t('delivery.share'),'project',option('copyFight','link',t('delivery.copyFight'),t('delivery.fightHint'))):
      section(t('delivery.project'),'project',project,option('save:js','code',t('delivery.module'),t('delivery.sceneHint')),option('import','folder',t('delivery.load'),t('delivery.fileHint')))
  ]
}

export function exportMenu(options){
  const {btn,esc,name,flat}=options
  function choice({action,glyph,title,detail}){
    const settings=action==='save:gif'||action==='save:ports'
    const content='<span class="outIcon">'+icon(glyph)+'</span><span class="outText"><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></span>'
    const mark=settings?'right':action==='import'?'upload':action==='copyFight'||action==='shareDoc'?'copy':'download'
    return btn(action,content+icon(mark),title,'outChoice','aria-description="'+esc(detail)+'"'+(settings?' aria-haspopup="dialog"':''))
  }
  const groups=menuGroups(options).map(({title,tone,rows})=>
    '<section class="outGroup '+tone+'" aria-label="'+esc(title)+'"><h3>'+esc(title)+'</h3>'+rows.map(choice).join('')+'</section>')
  const hint=flat?'<p class="hint">'+esc(t('delivery.flat'))+'</p>':''
  return '<p class="outSource" title="'+esc(name)+'">'+esc(name)+'</p><div class="outGroups">'+groups.join('')+'</div>'+hint
}

// Keep keyboard focus, scroll position and disabled actions during a recording.
export function localizeExportMenu(dialog,options){
  const source=dialog.querySelector('.outSource')
  source.textContent=source.title=options.name
  const groups=dialog.querySelectorAll('.outGroup')
  menuGroups(options).forEach(({title,rows},index)=>{
    const section=groups[index]
    section.setAttribute('aria-label',title)
    section.querySelector('h3').textContent=title
    for(const {action,title,detail} of rows){
      const button=section.querySelector('[data-act="'+action+'"]')
      setExportLabel(button,'.outText b',title)
      button.setAttribute('aria-description',detail)
      button.querySelector('small').textContent=detail
    }
  })
  if(options.flat)dialog.querySelector('.hint').textContent=t('delivery.flat')
}
