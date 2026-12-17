import {onRoll} from '../engine/retime.js'
import {shotList} from '../engine/storyboard.js'
import {contacts,eventLabel} from '../engine/events/index.js'
import {tr,lang} from '../i18n/lang.js'
import {autoShot} from '../engine/director.js'
import {section} from './inspector.js'
export const shots={
  auto:'Automatic',fixed:'Fixed',push:'Push in',
  orbit:'Orbit',track:'Tracking',rise:'Crane up',impact:'Recoil'
}
export const rates=['auto','native','8','12','15','18','24','30','48','60','90','120','144','240']
export function cadencePicker(s,optionsList){
  const options=Object.fromEntries(rates.map(k=>[k,k==='auto'?'Style default':k==='native'?'Continuous':k+' fps']))
  return '<label class="picker">Effect frames<select id="cadence">'+optionsList(options,s.cadence)+'</select></label>'
}
export function cameraPanel(s,{range,optionsList,btn,icon,audio}){
  const takes=shotList(s)
  const cameraRates={native:'Smooth · display rate',effect:'Match effect',...Object.fromEntries(rates.slice(2).map(k=>[k,k+' fps']))}
  const cameraClock='<label class="picker">Camera frames<select id="cameraCadence">'+optionsList(cameraRates,s.cameraCadence||'native')+'</select></label>'
  const auto=['stage','story'].includes(autoShot({...s,viewMode:'cinema'}))?'Shot sequence':shots[autoShot({...s,viewMode:'cinema'})]
  const choice=Object.fromEntries(Object.entries(shots).map(([k,label])=>[k,k==='auto'?'Auto · '+auto:label]))
  const active=s.viewMode==='normal'?'fixed':s.shot==='auto'?autoShot(s):s.shot
  const events=contacts(s)
  const move=active==='fixed'?'':(active==='impact'?'':range('travel'))+range('smoothing')
  const recoil=active==='fixed'||!events.length?'':range('shake')
  const selector=['normal','cinema'].map((mode,i)=>{
    const label=i?'Cinematic':'Normal'
    return btn('view:'+mode,label,label,'seg'+(s.viewMode===mode?' active':''),'aria-pressed="'+(s.viewMode===mode)+'"')
  }).join('')
  return '<div class="cameraMode">'+selector+'</div>'+
    (s.viewMode==='normal'?'<p class="hint">Full view without camera motion. Drag the view or use the wheel.</p>':'')+
    '<label class="picker">Camera movement<select id="shot">'+optionsList(choice,s.viewMode==='normal'?'fixed':s.shot)+'</select></label>'+
    cameraClock+cadencePicker(s,optionsList)+
    '<p class="hint">Camera timing is independent. A stepped effect can keep a smooth camera.</p>'+
    (takes.length?section('story','Shots · '+takes.length,'<div class="hitList takes">'+
      takes.map(([p,label],i)=>btn('take:'+i,'<span>'+label+'</span><b>'+(onRoll(s,p)*s.duration/s.energy/s.rate).toFixed(2)+' s</b>',label,'flat')).join('')+'</div>'):'')+
    section('direction','Shot',move+recoil)+
    (events.length?section('cameraHits','Contacts · '+events.length,'<div class="hitList">'+events.map((e,i)=>btn('contact:'+i,'<span>'+eventLabel(e)+'</span><b>'+(onRoll(s,e.at)*s.duration/s.energy/s.rate).toFixed(2)+' s</b>',eventLabel(e),'flat')).join('')+'</div>'):
      '<p class="hint">No contacts in this animation. Camera shake is inactive.</p>')+
    (events.length?btn('sound',audio?'Mute preview':'Enable impact sounds','Preview sound (M)','action','aria-pressed="'+audio+'"'):'')+
    btn('restart',icon('restart')+'Replay shot','Replay shot','action green')+
    btn('set:shot:fixed','Disable motion and shake','Fixed camera','action')
}
