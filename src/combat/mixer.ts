import {stream} from './math.js'

// The stage both arenas are mixed on. A cue names a recording, the moment it
// lands and how it lies in the picture. Everything else is common: the room,
// the bed that steps back when something hits, and a limiter that looks ahead
// so stacked explosions keep their attack instead of tearing.
export const sampleRate=44100
export const nearest=(x,low,high)=>Math.max(low,Math.min(x,high))

// Coincident voices of one family share one, and the heaviest hit survives.
export function thin(events,gap,spare=.05){
  const last=new Map(),sheet=[]
  for(const e of events.sort((a,b)=>a.at-b.at)){
    const index=last.get(e.id),previous=sheet[index]
    if(previous&&e.at-previous.at<(gap[e.id]??spare)){
      if(e.gain>previous.gain)sheet[index]=e
    }else{
      last.set(e.id,sheet.length)
      sheet.push(e)
    }
  }
  return sheet.sort((a,b)=>a.at-b.at)
}

// What sounds beside something louder steps back, so a hit in the middle of a
// salvo stays readable. The loudest voice of each moment keeps its level.
export function clear(sheet,span=.16){
  const level=sheet.map(cue=>cue.gain)
  sheet.forEach((cue,i)=>{
    if(cue.bed||cue.lead)return
    let above=0
    for(const way of [-1,1]){
      for(let k=i+way;sheet[k]&&Math.abs(sheet[k].at-cue.at)<span;k+=way){
        if(sheet[k].id!==cue.id&&!sheet[k].bed&&level[k]>level[i])above+=level[k]
      }
    }
    cue.gain/=Math.sqrt(1+above)
  })
  return sheet
}

// Every recording exists in one to four takes. A battle starts somewhere in
// that row and walks along it, so no two neighbouring hits are the same file.
export function castTakes(sheet,takes,seed){
  const random=stream(seed,877),turn=new Map()
  for(const cue of sheet){
    const n=takes[cue.id]
    if(!turn.has(cue.id))turn.set(cue.id,Math.floor(random()*n))
    const k=turn.get(cue.id)
    turn.set(cue.id,k+1)
    cue.clip=cue.id+'-'+(k%n+1)
  }
  return sheet
}

// Four echo lines that feed each other. They stand for the hall of a hull or
// the slopes around a clearing, depending on how long and how dark they ring.
function room(send,left,right,{wet,seconds,dark}){
  const lines=[1433,1933,2539,3251].map(n=>new Float32Array(n))
  const at=[0,0,0,0],low=[0,0,0,0],out=[0,0,0,0]
  const keep=lines.map(line=>10**(-3*line.length/(seconds*sampleRate)))
  for(let i=0;i<send.length;i++){
    let sum=0
    for(let k=0;k<4;k++){
      low[k]+=(lines[k][at[k]]-low[k])*dark
      out[k]=low[k]*keep[k]
      sum+=out[k]
    }
    for(let k=0;k<4;k++){
      lines[k][at[k]]=send[i]+out[k]-sum*.5
      if(++at[k]===lines[k].length)at[k]=0
    }
    left[i]+=wet*(out[0]+out[2])
    right[i]+=wet*(out[1]+out[3])
  }
}

const step=64,ceiling=.94
// The gain of a block already knows the next few milliseconds. It falls before
// the peak arrives and comes back slowly.
function limit(left,right){
  const blocks=Math.ceil(left.length/step)+1
  const need=new Float32Array(blocks+1).fill(1)
  for(let i=0;i<left.length;i++){
    const peak=Math.max(Math.abs(left[i]),Math.abs(right[i]))
    const b=Math.floor(i/step)
    if(peak*need[b]>ceiling)need[b]=ceiling/peak
  }
  const gain=new Float32Array(blocks+1)
  let open=1
  for(let b=0;b<=blocks;b++){
    let least=1
    for(let k=Math.max(0,b-1);k<=Math.min(blocks,b+3);k++)least=Math.min(least,need[k])
    open=Math.min(least,open+(1-open)*.012)
    gain[b]=open
  }
  for(let i=0;i<left.length;i++){
    const b=Math.floor(i/step),u=i/step-b
    const g=gain[b]+(gain[b+1]-gain[b])*u
    left[i]*=g
    right[i]*=g
  }
}

export const places={
  space:{wet:.2,seconds:2.3,dark:.3,level:.24},
  field:{wet:.13,seconds:1.15,dark:.45,level:.24}
}

// Everything else makes room for a leading blow: a held breath before it, then
// a slow return while its tail rolls out.
function hush(cues,duration){
  const curve=new Float32Array(Math.ceil(duration*sampleRate/step)+2).fill(1)
  for(const {at,lead} of cues){
    if(!lead)continue
    for(let b=0;b<curve.length;b++){
      const age=b*step/sampleRate-at
      if(age<-.2||age>1.9)continue
      const depth=age<0?(age+.2)/.12:1-Math.max(0,age-.35)/1.55
      curve[b]=Math.min(curve[b],1-lead*nearest(depth,0,1))
    }
  }
  return curve
}

export function createMix(duration,place,cues=[]){
  const n=Math.ceil(duration*sampleRate),quiet=hush(cues,duration)
  const left=new Float32Array(n),right=new Float32Array(n),send=new Float32Array(n)
  let bed
  // `swell` ends just before its moment instead of starting there. `hold` closes
  // a sustained sound with the picture. A `bed` lies under everything, and a
  // `lead` (0 to 1) says how far the others step back for it.
  function add(cue,clip){
    if(!clip)return
    const {channels,hz}=clip,a=channels[0],b=channels[1]??a
    const rate=cue.pitch*hz/sampleRate,length=Math.floor((a.length-1)/rate)
    const start=Math.round((cue.at-(cue.swell?.05:0))*sampleRate)-(cue.swell?length:0)
    const hold=cue.hold?Math.min(length,Math.round((cue.hold+.16)*sampleRate)):length
    const finish=Math.min(n,start+hold),first=Math.max(0,start)
    const fadeIn=cue.bed?sampleRate*.5:start<0||cue.swell?sampleRate*.05:0
    const fadeOut=cue.bed?sampleRate*.9:cue.hold&&hold<length?sampleRate*.16:0
    const {pan,cross=0,gain}=cue
    const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan),narrow=Math.abs(pan)*.5
    if(cue.bed)bed??=[new Float32Array(n),new Float32Array(n)]
    const [toLeft,toRight]=cue.bed?bed:[left,right],echo=cue.bed?0:(cue.send??1)*gain*.5
    for(let i=first;i<finish;i++){
      const u=(i-start)*rate,j=Math.floor(u),f=u-j
      const x=a[j]+(a[j+1]-a[j])*f,y=b[j]+(b[j+1]-b[j])*f
      let envelope=1
      if(fadeIn)envelope=Math.min(1,(i-first)/fadeIn)
      if(fadeOut)envelope=Math.min(envelope,(start+hold-i)/fadeOut)
      if(!cue.lead)envelope*=quiet[Math.floor(i/step)]
      const mid=(x+y)*.5
      const sweep=cross&&cross*nearest((i-start)/(.46*sampleRate)-.72,-.72,.72)
      toLeft[i]+=(x+(mid-x)*narrow)*envelope*l*(1-sweep)
      toRight[i]+=(y+(mid-y)*narrow)*envelope*r*(1+sweep)
      if(echo)send[i]+=mid*envelope*echo
    }
  }
  // A lone duel and a fleet of forty voices should not need two volume knobs.
  // The loudest moment decides, and it is moved only part of the way.
  function level(){
    const span=Math.round(.4*sampleRate)
    let most=0
    for(let i=0;i<n;i+=span){
      let sum=0
      for(let k=i;k<Math.min(n,i+span);k+=3)sum+=left[k]*left[k]+right[k]*right[k]
      most=Math.max(most,sum*3/span/2)
    }
    return most?nearest((place.level/Math.sqrt(most))**.7,.7,2.2):1
  }
  // The last pass goes over the whole take. A page draws a frame at each pause.
  function* close(){
    room(send,left,right,place)
    yield
    const amount=level()
    let loud=0
    const fall=Math.exp(-1/(.22*sampleRate))
    for(let i=0;i<n;i++){
      if(bed){
        loud=Math.max(Math.abs(left[i]),Math.abs(right[i]),loud*fall)
        const back=1/(1+3.2*loud)
        left[i]+=bed[0][i]*back
        right[i]+=bed[1][i]*back
      }
      // The last moment closes to silence. A take repeats from there.
      const g=amount*Math.min(1,(n-i-1)/(.14*sampleRate))
      left[i]*=g
      right[i]*=g
    }
    yield
    limit(left,right)
  }
  return {add,close,channels:[left,right]}
}

export function mixCues(cues,bank,duration,place){
  const mix=createMix(duration,place,cues)
  for(const cue of cues)mix.add(cue,bank.get(cue.clip))
  Array.from(mix.close())
  return mix.channels
}
