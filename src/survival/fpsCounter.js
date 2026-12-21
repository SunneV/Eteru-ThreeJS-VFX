import {formatNumber,t} from '../i18n/runtime.js'
import {COLUMNS,createFramePacing} from './framePacing.js'

// The frame counter in the corner: off, one number, or the number with the
// frame time and a small graph. Text changes four times a second and the
// graph with every new column, so watching the pace does not change it.
const REFRESH=250,WIDTH=132,HEIGHT=32,CEILING=100/3,TARGET=1000/60

export function createFpsCounter(el){
  const pacing=createFramePacing(),rates={}
  let mode='off',next=0,number,time,context,fill
  function show(value){
    mode=value
    next=0
    number=time=context=null
    el.replaceChildren()
    el.classList.toggle('svPacing',mode==='advanced')
    pacing.clear()
    if(mode!=='advanced')return
    const canvas=document.createElement('canvas'),scale=Math.min(2,globalThis.devicePixelRatio||1)
    number=document.createElement('b')
    time=document.createElement('small')
    canvas.width=WIDTH*scale
    canvas.height=HEIGHT*scale
    el.append(number,time,canvas)
    context=canvas.getContext('2d')
    if(!context)return
    context.scale(scale,scale)
    fill=context.createLinearGradient(0,0,0,HEIGHT)
    fill.addColorStop(0,'#ff6b57')
    fill.addColorStop(.42,'#ffc46b')
    fill.addColorStop(.56,'#7dffc6')
    fill.addColorStop(1,'#5fe0ab8c')
  }
  function draw(){
    context.clearRect(0,0,WIDTH,HEIGHT)
    context.fillStyle='#b1fae038'
    context.fillRect(0,Math.round(HEIGHT*(1-TARGET/CEILING)),WIDTH,1)
    context.fillStyle=fill
    context.beginPath()
    const wide=WIDTH/COLUMNS
    for(let n=0;n<COLUMNS;n++){
      const gap=pacing.column(n)
      if(!gap)continue
      const tall=Math.max(1,Math.min(1,gap/CEILING)*HEIGHT)
      context.rect(n*wide,HEIGHT-tall,wide-.5,tall)
    }
    context.fill()
  }
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text}
  function frame(now){
    if(mode==='off')return
    const complete=pacing.push(now)
    if(complete&&context)draw()
    if(now<next)return
    const {fps,ms,time:known}=pacing.read(rates)
    if(known<REFRESH)return
    next=now+REFRESH
    const text=formatNumber(Math.round(fps))+' '+t('debug.fps')
    write(number||el,text)
    if(time)write(time,formatNumber(ms,1,1)+' '+t('common.unitMillisecond'))
  }
  return {show,frame,rest:pacing.rest}
}
