import {timecode} from '../i18n/lang.js'
import {icon} from './icons.js'

// Only presets can be baked into an engine atlas or an editable module.
// A scene and a fight both capture their own camera and playhead.
export function exportMenu({btn,esc,name,mode,time,selection,duration,canRecord,audio,flat}){
  const preset=mode==='preset',fight=mode==='combat'
  const range=selection&&selection[1]-selection[0]>.0001
    ?'A–B · '+timecode(duration*selection[0])+' – '+timecode(duration*selection[1]):'Full animation · '+timecode(duration)
  function option(action,glyph,title,detail){
    const settings=action==='save:gif'||action==='save:ports'
    const content='<span class="outIcon">'+icon(glyph)+'</span><span class="outText"><b>'+title+'</b><small>'+detail+'</small></span>'
    const mark=settings?'right':action==='import'?'upload':action==='copyFight'?'copy':'download'
    return btn(action,content+icon(mark),title,'outChoice','aria-description="'+esc(detail)+'"'+(settings?' aria-haspopup="dialog"':''))
  }
  function section(title,tone,...rows){
    return '<section class="outGroup '+tone+'" aria-label="'+title+'"><h3>'+title+'</h3>'+rows.join('')+'</section>'
  }
  const gif=option('save:gif','film','Animated GIF',range)
  const png=option('save:png','image','PNG still',timecode(time)+' · '+(fight?'1920 × 1080':'1920 px long edge'))
  const project=option('save:json','save',preset?'JSON project':'Document JSON',preset?'Preset, layers and settings':'Editable source document')
  const groups=preset?[
    section('Animation','motion',gif,canRecord?option('save:clip','video','WebM recording',audio?'Full cycle with sound effects':'Full cycle without audio'):''),
    section('Game engines','engine',option('save:js','code','Three.js module','3D effect · .mjs'),
      option('save:ports','cube','Engine shaders','Bevy, Godot, Unity or Unreal')),
    section('Images','images',png,option('save:alpha','alpha','Transparent PNG','Effect only · 1536 × 1536'),
      option('save:sheet','grid','Sprite sheet','16 frames · 4 × 4 PNG')),
    section('Project','project',project,option('save:offline','zip','Full generator ZIP','Editor, assets and source'),
      option('import','folder','Load JSON project','Open a saved file'))
  ]:[
    section('Capture','motion',gif,png),
    fight?section('Share','project',option('copyFight','link','Copy attack link','Recipe, seed and style')):
      section('Project','project',project)
  ]
  const hint=flat?'<p class="hint">Captures use the simplified Canvas preview.</p>':''
  return '<p class="outSource">'+esc(name)+'</p><div class="outGroups">'+groups.join('')+'</div>'+hint
}
