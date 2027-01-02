import {cueText} from '../i18n/catalogText.js'
import {timecode} from '../i18n/lang.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {t,label as term} from '../i18n/runtime.js'
import {onRoll} from '../engine/retime.js'
import {shotList} from '../engine/storyboard.js'
import {contacts,eventLabel} from '../engine/events/index.js'
import {autoShot} from '../engine/director.js'
import {section} from './inspector.js'
import {shots,rates} from '../engine/shots.js'
export {shots,rates}
export function cadencePicker(s,optionsList){
  const options=Object.fromEntries(rates.map(k=>[k,k==='auto'?t('controls.styleDefault'):k==='native'?t('controls.continuous'):k+' fps']))
  return `<label class="picker">${th('controls.effectFrames')}<select id="cadence">`+optionsList(options,s.cadence)+'</select></label>'
}
export function cameraPanel(s,{range,optionsList,btn,icon,audio}){
  const takes=shotList(s).map(([v,name])=>[v,cueText(name)])
  const cameraRates={native:t('controls.smoothDisplayRate'),effect:t('controls.matchEffect'),...Object.fromEntries(rates.slice(2).map(k=>[k,k+' fps']))}
  const cameraClock=`<label class="picker">${th('controls.cameraFrames')}<select id="cameraCadence">`+optionsList(cameraRates,s.cameraCadence||'native')+'</select></label>'
  const auto=['stage','story'].includes(autoShot({...s,viewMode:'cinema'}))?t('controls.shotSequence'):term('editorTerms',shots[autoShot({...s,viewMode:'cinema'})])
  const choice=Object.fromEntries(Object.entries(shots).map(([k,label])=>[k,k==='auto'?`${t('controls.auto')} `+auto:term('editorTerms',label)]))
  const active=s.viewMode==='normal'?'fixed':s.shot==='auto'?autoShot(s):s.shot
  const events=contacts(s)
  const move=active==='fixed'?'':(active==='impact'?'':range('travel'))+range('smoothing')
  const recoil=active==='fixed'||!events.length?'':range('shake')
  const selector=['normal','cinema'].map((mode,i)=>{
    const label=i?t('controls.cinematic'):t('controls.normal')
    return btn('view:'+mode,label,label,'seg'+(s.viewMode===mode?' active':''),'aria-pressed="'+(s.viewMode===mode)+'"')
  }).join('')
  return '<div class="cameraMode">'+selector+'</div>'+
    (s.viewMode==='normal'?`<p class="hint">${th('controls.fullViewWithoutCameraMotionDragThe')}</p>`:'')+
    `<label class="picker">${th('controls.cameraMovement')}<select id="shot">`+optionsList(choice,s.viewMode==='normal'?'fixed':s.shot)+'</select></label>'+
    cameraClock+cadencePicker(s,optionsList)+
    `<p class="hint">${th('controls.cameraTimingIsIndependentASteppedEffect')}</p>`+
    (takes.length?section('story',`${t('controls.shots')} `+takes.length,'<div class="hitList takes">'+
      takes.map(([p,label],i)=>btn('take:'+i,'<span>'+esc(label)+'</span><b>'+timecode(onRoll(s,p)*s.duration/s.energy/s.rate)+'</b>',label,'flat')).join('')+'</div>'):'')+
    section('direction',t('controls.shot'),move+recoil)+
    (events.length?section('cameraHits',`${t('controls.contacts')} `+events.length,'<div class="hitList">'+events.map((e,i)=>btn('contact:'+i,'<span>'+esc(cueText(eventLabel(e)))+'</span><b>'+timecode(onRoll(s,e.at)*s.duration/s.energy/s.rate)+'</b>',cueText(eventLabel(e)),'flat')).join('')+'</div>'):
      `<p class="hint">${th('controls.noContactsInThisAnimationCameraShake')}</p>`)+
    (events.length?btn('sound',audio?t('controls.mutePreview'):t('controls.enableImpactSounds'),t('controls.previewSoundM'),'action','aria-pressed="'+audio+'"'):'')+
    btn('restart',icon('restart')+t('controls.replayShot'),t('controls.replayShot'),'action green')+
    btn('set:shot:fixed',t('controls.disableMotionAndShake'),t('controls.fixedCamera'),'action')
}
