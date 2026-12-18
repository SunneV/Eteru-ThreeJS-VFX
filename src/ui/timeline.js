import {bindPhaseTiming} from './phaseTiming.js'
import {displayedCue,inSource,onRoll,sourceSeconds} from '../engine/retime.js'
import {phaseScore} from '../catalog/score.js'
import {cameraTime,cameraCue} from '../engine/cameraClock.js'
import {shotList} from '../engine/storyboard.js'
import {eventLabel,contacts} from '../engine/events/index.js'
import {poseRate} from '../engine/clock.js'
import {tr,lang,timecode} from '../i18n/lang.js'
import {icon} from './icons.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const pct=p=>(clamp(p)*100).toFixed(5)+'%'
const precision=(n,dec=2)=>n.toFixed(dec)
const indexAt=(events,t)=>Math.max(0,events.findLastIndex(e=>e.start<=t+1e-8))
export function visibleStart(s,p){
  const hz=poseRate(s)
  return displayedCue(s,inSource(s,p),hz)
}
export function timeWindow(from,to){
  const a=clamp(Math.min(from,to)),b=clamp(Math.max(from,to))
  return b-a<.0001?null:[a,b]
}
export function loopedPosition(p,limits){
  if(!limits)return p
  const [a,b]=limits
  return p<a?a:p>=b?a+((p-a)%(b-a)):p
}
// All clip positions and A/B boundaries are fractions of the edited take.
// Rate edits therefore preserve a selection. No DOM reads per particle.
export function createTimeline({hud,btn,esc,state,seek,play,notify,retime,sequencer=null}){
  let root,el,source,language,phases=[],shots=[],strikes=[],last=-1,view=1,compact=true,nle=false
  let a=null,b=null,region=null,follow=true,drag=false
  const find=q=>root.querySelector(q)
  const control=(name,glyph,title,id='',cls='')=>btn(name,icon(glyph),title,cls,id?'id="'+id+'"':'')
  function template(){
    return '<section id="score" class="paper" aria-label="Timeline and playback">'+
      '<div class="transport"><div class="shuttle">'+
      control('restart','restart','Restart (R)','restart')+
      control('frameBack','backFrame','Previous frame (,)')+
      control('toggle','pause','Pause (Space)','toggle','green')+
      control('frameNext','nextFrame','Next frame (.)')+
      control('repeat','repeat','Repeat','repeat')+
      btn('speed','1×'+icon('chevron'),'Playback speed','','id="speed"')+'</div>'+
      '<div class="readout"><b id="stampNow"></b><i>/</i><span id="stampEnd"></span></div>'+
      '<div class="live"><button type="button" id="phaseName" data-act="phases"></button><span id="liveDetail"></span></div>'+
      '<div class="rangeTools">'+
      btn('markIn','A','Set range start (I)','point','id="inPoint"')+
      btn('markOut','B','Set range end (O)','point','id="outPoint"')+
      btn('rangeLoop',icon('loopRange')+'<span>Phase</span>','Loop this phase or the A–B range (P)','','id="rangeLoop"')+
      control('rangeClear','close','Clear selection','clearRegion')+'</div>'+
      '<div class="scaleTools">'+control('zoomLess','minus','Zoom out','zoomLess')+
      btn('zoomAll','1×','Fit entire cycle','','id="zoomAll"')+control('zoomMore','plus','Zoom in','zoomMore')+
      btn('nleMode','<span>NLE</span>','Toggle Multi-Track NLE Sequencer','','id="nleToggle" aria-pressed="false"')+
      btn('foldTime','<span>Tracks</span>'+icon('chevron'),'Show or hide tracks (T)','','id="foldTime"')+'</div></div>'+
      '<div class="timelineBody"><div class="labels">'+
      '<button data-act="zoomAll" id="timeUnits">Seconds</button>'+
      '<button id="phaseReset" data-act="resetTiming" title="Drag boundaries in the Effect row to change timing">'+icon('layers')+'Effect</button><span>'+icon('film')+'Camera</span>'+
      '<span>'+icon('pulse')+'Contact</span></div>'+
      '<div id="lanes"><div id="roll"><div id="ruler"></div><input id="scrub" aria-label="Animation playhead" type="range" min="0" max="6" step=".001">'+
      '<div id="effectsLane" class="slotRow"></div><div id="cameraLane" class="slotRow"></div>'+
      '<div id="hitLane"><div id="marks"></div></div><div id="selection" hidden></div><i id="cursor"></i></div></div></div>'+
      '<div id="nleHost" hidden></div></section>'
  }
  function connect(){
    root=hud.querySelector('#score');source=null
    el=Object.fromEntries(['scrub','repeat','roll','lanes','ruler','selection','phaseName','liveDetail','cameraLane','effectsLane','marks','stampEnd','stampNow','rangeLoop','inPoint','outPoint','zoomAll','zoomLess','zoomMore','clearRegion','foldTime','nleToggle','nleHost'].map(key=>[key,find('#'+key)]))
    if(sequencer&&el.nleHost)sequencer.mount(el.nleHost)
    el.scrub.oninput=e=>{drag=true;seek(Number(e.target.value))}
    el.scrub.onchange=()=>{drag=false}
    el.lanes.onwheel=e=>{
      if(!e.ctrlKey&&!e.metaKey&&view===1)return
      e.preventDefault()
      if(e.ctrlKey||e.metaKey)zoom(e.deltaY<0?view*2:view/2)
      else{follow=false;el.lanes.scrollLeft+=e.deltaY||e.deltaX}
    }
    el.lanes.onpointerdown=e=>{if(e.target!==el.scrub)follow=false}
    layout()
  }
  function layout(){
    root.classList.toggle('collapsed',compact)
    root.classList.toggle('nleActive',!compact&&nle)
    document.body.classList.toggle('compactTime',compact)
    document.body.classList.toggle('nleTime',!compact&&nle)
    el.foldTime.setAttribute('aria-expanded',String(!compact))
    el.nleToggle?.setAttribute('aria-pressed',String(nle))
    if(el.nleHost)el.nleHost.hidden=compact||!nle
  }
  function ticks(){
    const total=Number(el.scrub.max)
    const approx=(el.lanes.clientWidth||830)*view
    const unit=total/Math.max(2,Math.floor(approx/72))
    const base=10**Math.floor(Math.log10(unit))
    const step=[1,2,2.5,5,10].find(d=>d*base>=unit)*base
    const count=Math.floor(total/step)
    let html=''
    for(let i=0;i<=count;i++){
      const left=i*step/total
      if(left>.975)break
      html+='<span style="left:'+pct(left)+'">'+precision(i*step,step>=1&&Number.isInteger(step)?0:step>=.1&&Number.isInteger(step*10)?1:2)+'</span>'
    }
    el.ruler.innerHTML=html
    el.roll.style.setProperty('--step',(100*step/total)+'%')
  }
  function zoom(x){
    view=Math.max(1,Math.min(8,x))
    el.roll.style.width=view*100+'%'
    el.zoomAll.textContent=view+'×'
    el.zoomLess.disabled=view===1;el.zoomMore.disabled=view===8
    ticks()
    follow=true
    el.lanes.scrollLeft=Math.max(0,(view*Number(el.scrub.value)/Number(el.scrub.max)-.36)*el.lanes.clientWidth)
  }
  function selection(){
    const total=+el.scrub.max,has=a!=null||b!=null
    el.selection.hidden=!has
    const start=Math.min(a??0,b??1),end=Math.max(a??0,b??1)
    el.selection.style.left=pct(start);el.selection.style.width=pct(end-start)
    el.clearRegion.hidden=!has
    el.rangeLoop.setAttribute('aria-pressed',String(!!region))
    el.rangeLoop.querySelector('span').textContent=has?'A–B':'Phase'
    for(const [button,p,letter] of [[el.inPoint,a,'A'],[el.outPoint,b,'B']]){
      button.setAttribute('aria-pressed',String(p!=null))
      button.textContent=letter
      if(p!=null)button.title=letter+' · '+timecode(total*p)
      else button.title=letter==='A'?'Set range start':'Set range end'
    }
    el.selection.classList.toggle('playing',!!region)
  }
  function clear(){
    a=b=region=null;selection()
  }
  function rebuild(s,total){
    const same=source===s&&language===lang
    if(!same){
      if(source&&source.id!==s.id){clear();view=1;follow=true}
      source=s;language=lang;last=-1
      phases=phaseScore(s,'en')
      const list=shotList(s)
      shots=list.map(([start,label],i)=>({start:onRoll(s,cameraCue(s,start)),end:onRoll(s,cameraCue(s,list[i+1]?.[0]??1)),title:label}))
      if(!shots.length)shots=[{start:0,end:1,title:s.viewMode==='normal'||s.shot==='fixed'||s.shieldMode==='still'?'Fixed camera':'Manual shot'}]
      strikes=contacts(s).map(hit=>{
        const at=onRoll(s,hit.at)
        return {...hit,at,span:(onRoll(s,Math.min(1,hit.at+hit.span/s.duration))-at)*s.duration}
      })
      const lane=(array,action)=>array.map(({start,end,title,detail},i)=>{
        const tip=timecode(start*total)+' – '+timecode(end*total)+' · '+title+(detail?' · '+detail:'')
        return btn(action+':'+i,'<span>'+esc(title)+'</span>',tip,'slot','style="left:'+pct(start)+';width:'+pct(end-start)+'"')
      }).join('')
      el.effectsLane.innerHTML=lane(phases,'jump')
      el.cameraLane.innerHTML=lane(shots,list.length?'take':'jump')
      el.marks.innerHTML=strikes.map((hit,i)=>{
        const width=Math.min(1-hit.at,hit.span/s.duration)
        return btn('contact:'+i,'<i></i><b>'+esc(eventLabel(hit))+'</b>',eventLabel(hit)+' · '+timecode(hit.at*total),'markButton contactMark','style="left:'+pct(hit.at)+';--power:'+Math.min(1,hit.power)+';--tail:'+pct(width)+'"')
      }).join('')||'<span class="noHits">No contacts</span>'
      el.scrub.max=String(total);el.stampEnd.textContent=timecode(total)
      el.repeat.setAttribute('aria-pressed',String(s.repeat))
      el.repeat.title=s.repeat?'Loop enabled':'Play once'
      el.repeat.setAttribute('aria-label',el.repeat.title)
      el.phaseButtons=Array.from(el.effectsLane.children)
      const reset=find('#phaseReset')
      reset.disabled=!s.phaseTiming
      reset.title=s.phaseTiming?'Restore original phase timing':'Drag the dividers between phases to change timing'
      reset.innerHTML=s.phaseTiming?icon('restart')+'Reset':icon('layers')+'Effect'
      bindPhaseTiming(el.effectsLane,phases,s,total,retime)
      el.shotButtons=Array.from(el.cameraLane.children)
      el.hits=Array.from(el.marks.querySelectorAll('button'))
      const scroll=el.lanes.scrollLeft
      zoom(view)
      if(view>1)el.lanes.scrollLeft=scroll
      selection()
    }
    return phases.map(p=>[p.start,p.title])
  }
  function sync(s,seconds,total,running){
    const p=clamp(seconds/total)
    const hz=poseRate(s)
    const local=hz?onRoll(s,Math.floor(inSource(s,p)*s.duration*hz+1e-6)/(s.duration*hz)):p
    const cp=onRoll(s,cameraTime(s,sourceSeconds(s,seconds))/s.duration)
    const n=indexAt(phases,local),shot=indexAt(shots,cp)
    const cur=phases[n]
    if(!cur)return
    if(last!==n){
      last=n
      el.phaseName.textContent=String(n+1).padStart(2,'0')+' / '+phases.length+'   '+cur.title
      el.liveDetail.textContent=cur.detail
      el.liveDetail.title=cur.detail
      el.liveDetail.animate?.([{opacity:.42,transform:'translateY(2px)'},{opacity:1,transform:'translateY(0)'}],{duration:136})
    }
    el.stampNow.textContent=precision(seconds)
    el.roll.style.setProperty('--position',pct(p))
    el.scrub.value=String(seconds)
    for(const [arr,i,clips,progress] of [[el.phaseButtons,n,phases,local],[el.shotButtons,shot,shots,cp]]){
      const old=arr.current
      if(i!==old){
        if(arr[old])arr[old].removeAttribute('aria-current')
        arr[i]?.setAttribute('aria-current','step')
        arr.current=i
      }
      const box=clips[i]
      arr[i]?.style.setProperty('--played',pct((progress-box.start)/(box.end-box.start)))
    }
    for(let j=0;j<strikes.length;j++){
      const age=(local-strikes[j].at)*s.duration
      el.hits[j].classList.toggle('firing',age>=0&&age<strikes[j].span)
    }
    if(view>1&&running&&!drag&&follow){
      const width=el.lanes.clientWidth,left=el.lanes.scrollLeft,x=width*view*p
      if(x>left+.9*width||x<left)el.lanes.scrollLeft=Math.max(0,x-.1*width)
    }
    sequencer?.sync(seconds,total,view,el.lanes.scrollLeft)
  }
  function action(cmd){
    const s=state(),total=+el.scrub.max,p=+el.scrub.value/total
    if(cmd==='foldTime'){
      compact=!compact
      layout()
      zoom(view)
    }else if(cmd==='nleMode'){
      nle=!nle
      if(nle&&compact)compact=false
      layout()
      zoom(view)
    }else if(cmd==='zoomAll'||cmd==='zoomLess'||cmd==='zoomMore')zoom(cmd==='zoomAll'?1:view*(cmd==='zoomLess'?.5:2))
    else if(cmd==='rangeClear')clear()
    else if(cmd==='markIn'||cmd==='markOut'){
      region=null
      if(cmd==='markIn'){a=p;if(b!=null&&b<=a)b=null}
      else{b=p;if(a!=null&&a>=b)a=null}
      selection()
      notify((cmd==='markIn'?'A':'B')+' · '+timecode(total*p))
    }else if(cmd==='rangeLoop'){
      if(s.shieldMode==='still'){notify('Activate shield motion first.');return}
      if(region){clear();return}
      const ph=phases[Math.max(last,0)]
      if(a==null&&b==null){a=visibleStart(s,ph.start);b=visibleStart(s,ph.end)}
      region=timeWindow(a??0,b??1)
      if(!region){clear();notify('Choose a longer range.');return}
      a=region[0];b=region[1];selection();follow=true
      play(total*a)
    }
  }
  return {template,connect,rebuild,sync,action,clear,follow(){follow=true},
    setNle(enabled,{expand=false}={}){nle=Boolean(enabled);if(expand&&compact)compact=false;if(root){layout();zoom(view)}},
    get nle(){return nle},
    get compact(){return compact},
    at:n=>phases[n],get range(){return region},get selection(){return a==null&&b==null?null:timeWindow(a??0,b??1)},resize(){if(el)ticks()}}
}
