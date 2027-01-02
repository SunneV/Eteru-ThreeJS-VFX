import {referenceTime,variants} from './model.js'

const $=q=>document.querySelector(q)
const videos=()=>[...document.querySelectorAll('#pair video')]

export function player(){
  let playing=true,rate=1,token='',hidden=false,sound=false
  const speaker=$('#speaker'),compare=$('#compare')
  let comparing=false
  function volume(){
    speaker.setAttribute('aria-pressed',String(sound))
    speaker.title=sound?'Wycisz dźwięk':'Włącz dźwięk'
    speaker.setAttribute('aria-label',speaker.title)
    speaker.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+
      (sound?'<path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg>'
    const tracks=videos()
    for(const video of tracks)(video as HTMLVideoElement).muted=!sound||speaker.hidden||video!==tracks.at(-1)
  }
  speaker.onclick=()=>{sound=!sound;volume();apply()}
  $('#expand').onclick=()=>videos().at(-1)?.requestFullscreen?.().catch(()=>{})
  function play(video){
    video.play().catch(error=>{
      if(error.name!=='NotAllowedError'||video.muted||!video.isConnected||!playing||hidden)return
      sound=false
      volume()
      video.play().catch(()=>{})
    })
  }
  function align(reference,current,force=false){
    if(!reference?.duration||!current?.duration)return
    const figure=reference.parentElement
    const battle=figure.hasAttribute('data-battle')
    const time=referenceTime(current.currentTime,current.duration,reference.duration,battle)
    const hold=battle&&time>=reference.duration
    const changed=hold!==figure.hasAttribute('data-held')
    if(changed)figure.toggleAttribute('data-held',hold)
    if(hold&&!reference.paused)reference.pause()
    if(force||changed||Math.abs(reference.currentTime-time)>(battle?.04:.085))reference.currentTime=time
    if(changed&&!hold&&playing&&!hidden)play(reference)
  }
  function apply(){
    $('#pause').textContent=playing?'Pauza':'Odtwórz'
    for(const video of videos()){
      ;(video as HTMLVideoElement).playbackRate=rate
      if(playing&&!hidden&&!video.parentElement.hasAttribute('data-held'))play(video)
      else (video as HTMLVideoElement).pause()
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
    const [a,b]=videos(),current=b||a as HTMLVideoElement
    if(current?.duration)current.currentTime=e.target.value/1000*current.duration
    align(a,b,true)
  }
  setInterval(()=>{
    if(hidden)return
    const [a,b]=videos(),v=b||a as HTMLVideoElement
    if(!v?.duration)return
    const progress=v.currentTime/v.duration
    if(playing)align(a,b)
    $('#seek').value=1000*progress
    $('#time').textContent=v.currentTime.toFixed(2)+' s'
  },60)
  function show(row,mode,media){
    const {id,old,query,element,defaultMode}=row
    const before=id+'-before',fleet=element==='Space Combat'&&!!query
    const keys=[old==='space'||query?null:before,id+'-'+mode]
    const key=[id,mode,media[keys[1]],media[before],query&&media.reel].join(':')
    if(token===key)return
    token=key
    const pair=$('#pair')
    for(const v of videos()){(v as HTMLVideoElement).pause();(v as HTMLVideoElement).muted=true}
    pair.replaceChildren()
    speaker.hidden=!fleet
    compare.hidden=!fleet||!media[before]||!media[keys[1]]
    volume()
    $('#seek').value=0
    $('#time').textContent=''
    function mount(clip,i){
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
        if(fleet&&i){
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
            reel.innerHTML='▶ <span>Pokaz</span> 1080p'
            reel.title='Otwórz pokaz bitew w 60 kl./s ze stereo'
            reel.onclick=()=>{playing=false;apply()}
            caption.append(reel)
          }
        }
        v.muted=!i||!fleet||!sound
        if(!i){
          fig.toggleAttribute('data-battle',fleet)
          v.onloadedmetadata=()=>{if(v.isConnected)align(v,videos()[1],true)}
        }
        v.playsInline=true
        v.loop=!fleet||!!i
        v.autoplay=playing&&!hidden
        v.poster=src+'.jpg?v='+media[clip]
        v.src=src+'.mp4?v='+media[clip]
        v.playbackRate=rate
        v.ondblclick=()=>v.requestFullscreen?.().catch(()=>{})
        fig.append(v)
        if(playing&&!hidden)play(v)
      }else{
        const pending=document.createElement('div')
        pending.className='pending'
        pending.textContent='W przygotowaniu'
        fig.append(pending)
      }
      if(i)pair.append(fig)
      else pair.prepend(fig)
    }
    function layout(){
      const split=!compare.hidden&&comparing
      compare.setAttribute('aria-pressed',String(split))
      pair.classList.toggle('single',!keys[0]&&!split)
      if(split)mount(before,0)
      else if(fleet&&pair.childElementCount>1){
        pair.querySelector('video').pause()
        pair.firstElementChild.remove()
      }
    }
    keys.forEach(mount)
    layout()
    compare.onclick=()=>{comparing=!comparing;layout()}
  }
  return {show,hide(value){hidden=value;apply()},frame:()=>playing?null:$('#seek').value/1000}
}
