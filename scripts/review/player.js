import {variants} from './model.js'

const $=q=>document.querySelector(q)
const videos=()=>[...document.querySelectorAll('#pair video')]

export function player(){
  let playing=true,rate=1,token='',hidden=false,sound=false
  const speaker=$('#speaker')
  function volume(){
    speaker.setAttribute('aria-pressed',String(sound))
    speaker.title=sound?'Wycisz dźwięk':'Włącz dźwięk'
    speaker.setAttribute('aria-label',speaker.title)
    speaker.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+
      (sound?'<path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg>'
    for(const video of videos())video.muted=!sound||speaker.hidden
  }
  speaker.onclick=()=>{sound=!sound;volume();apply()}
  $('#expand').onclick=()=>videos().at(-1)?.requestFullscreen?.().catch(()=>{})
  function apply(){
    $('#pause').textContent=playing?'Pauza':'Odtwórz'
    for(const video of videos()){
      video.playbackRate=rate
      if(playing&&!hidden)video.play().catch(()=>{})
      else video.pause()
    }
  }
  $('#pause').onclick=()=>{playing=!playing;apply()}
  $('#slow').onclick=()=>{
    rate=rate===1?.5:1
    $('#slow').textContent=rate+'×'
    apply()
  }
  $('#seek').oninput=e=>{
    playing=false
    apply()
    for(const v of videos())if(v.duration)v.currentTime=e.target.value/1000*v.duration
  }
  setInterval(()=>{
    if(hidden)return
    const [a,b]=videos(),v=b||a
    if(!v?.duration)return
    const progress=v.currentTime/v.duration
    if(b&&a.duration&&playing&&Math.abs(a.currentTime-a.duration*progress)>.085)a.currentTime=a.duration*progress
    $('#seek').value=1000*progress
    $('#time').textContent=v.currentTime.toFixed(2)+' s'
  },60)
  function show(row,mode,media){
    const {id,old,query,element,defaultMode}=row
    const keys=[old==='space'||query?null:id+'-before',id+'-'+mode]
    const key=keys.map(k=>k+media[k]).join()+(query?media.reel??'':'')
    if(token===key)return
    token=key
    const pair=$('#pair')
    for(const v of videos()){v.pause();v.muted=true}
    pair.replaceChildren()
    const fleet=element==='Space Combat'&&!!query
    speaker.hidden=!fleet
    volume()
    pair.classList.toggle('single',!keys[0])
    $('#seek').value=0
    $('#time').textContent=''
    keys.forEach((clip,i)=>{
      if(!clip)return
      const fig=document.createElement('figure'),caption=document.createElement('figcaption')
      if(!i)caption.textContent='Przed'+(old==='still'?' · 1 klatka':'')
      else if(query)caption.textContent=element+' · seed '+new URLSearchParams(query).get('seed')
      else caption.textContent=(old==='space'?'Space Game · ':'Po · ')+
        (mode==='default'?(variants[defaultMode]||variants[mode]):variants[mode])
      fig.append(caption)
      if(row.seed!=null)caption.textContent+=' · seed '+row.seed
      if(media[clip]){
        const src='/media/'+clip,v=document.createElement('video'),a=document.createElement('a')
        a.href=src+'.gif'
        a.download=clip+'.gif'
        a.textContent='GIF ↓'
        caption.append(a)
        if(fleet){
          const mp4=document.createElement('a')
          mp4.href=src+'.mp4'
          mp4.download=clip+'.mp4'
          mp4.textContent='MP4 ↓'
          caption.append(mp4)
          if(media.reel){
            const reel=document.createElement('a')
            reel.href='/media/90000-reel.mp4?v='+media.reel
            reel.target='_blank'
            reel.rel='noopener'
            reel.className='reel'
            reel.textContent='▶ Pokaz 1080p'
            reel.title='Otwórz pokaz bitew w 60 kl./s ze stereo'
            reel.onclick=()=>{playing=false;apply()}
            caption.append(reel)
          }
        }
        v.muted=!fleet||!sound
        v.playsInline=true
        v.loop=true
        v.autoplay=playing&&!hidden
        v.poster=src+'.jpg?v='+media[clip]
        v.src=src+'.mp4?v='+media[clip]
        v.playbackRate=rate
        v.ondblclick=()=>v.requestFullscreen?.().catch(()=>{})
        fig.append(v)
        if(playing&&!hidden)v.play().catch(()=>{if(fleet&&v.isConnected&&sound){sound=false;volume();apply()}})
      }else{
        const pending=document.createElement('div')
        pending.className='pending'
        pending.textContent='W przygotowaniu'
        fig.append(pending)
      }
      pair.append(fig)
    })
  }
  return {show,hide(value){hidden=value;apply()},frame:()=>playing?null:$('#seek').value/1000}
}
