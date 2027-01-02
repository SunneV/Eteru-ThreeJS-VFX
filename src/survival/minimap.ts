import {worldName} from './words.js'
import {TRAIL_REPEAT,trailX} from './trail.js'
import {TAU} from './arena.js'

const span=21
const side=256,half=side/2
const units=half/span
const enemy='#fb775f',elite='#ff79ad',treasure='#ffd166',shrine='#52eadf'

// The radar uses the same fixed isometric heading as readMovement.
// Its backing buffer and draw rate are independent of the screen DPR.
export function createMap(panel){
  const canvas=panel.querySelector('canvas'),title=panel.querySelector('span')
  canvas.width=canvas.height=side
  const ctx=canvas.getContext('2d',{alpha:false})
  let lastRun,last=-1,previous
  function diamond(x,z,size,color){
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.moveTo(x-size,z)
    ctx.lineTo(x,z-size)
    ctx.lineTo(x+size,z)
    ctx.lineTo(x,z+size)
    ctx.closePath()
    ctx.fill()
  }

  function plot(run){
    ctx.setTransform(1,0,0,1,half,half)
    ctx.fillStyle='#061521'
    ctx.fillRect(-half,-half,side,side)
    ctx.strokeStyle='#314254'
    ctx.lineWidth=1.5
    ctx.beginPath()
    ctx.arc(0,0,half*.5,0,TAU)
    ctx.stroke()
    ctx.rotate(Math.PI*.25)
    ctx.scale(units,units)
    ctx.translate(-run.x,-run.z)
    const {x,z}=run
    const path=Math.round(x/TRAIL_REPEAT)*TRAIL_REPEAT
    if(Math.abs(x-path)<span+3){
      ctx.strokeStyle='#2d4745'
      ctx.lineWidth=1.86
      ctx.beginPath()
      for(let v=-span-2;v<=span+2;v+=2)ctx.lineTo(path+trailX(z+v),z+v)
      ctx.stroke()
    }
    ctx.fillStyle='#74879b'
    for(const w of run.walls){
      if(Math.abs(w.x-x)>span+2||Math.abs(w.z-z)>span+2)continue
      ctx.fillRect(w.x-w.hx,w.z-w.hz,w.hx*2,w.hz*2)
      if(w.site==='shrine'&&!run.spentShrines.has(w.id)){
        diamond(w.x,w.z,1.18,shrine)
        diamond(w.x,w.z,.63,'#052434')
      }
    }
    for(const e of run.enemies){
      if(e.hp<=0)continue
      if(e.isElite)diamond(e.x,e.z,e.isBoss?1.38:.97,elite)
      else{
        ctx.fillStyle=enemy
        ctx.fillRect(e.x-.34,e.z-.34,.68,.68)
      }
    }
    for(const c of run.chests){
      if(!c.opened)ctx.fillStyle=c.chestType==='elite'?'#ff9b67':treasure
      else continue
      ctx.fillRect(c.x-.76,c.z-.76,1.52,1.52)
    }
    for(const p of run.pickups)if(p.ultima)diamond(p.x,p.z,.98,'#64bfff')
    ctx.translate(x,z)
    ctx.rotate(-run.aimAngle)
    ctx.fillStyle='#fff9e2'
    ctx.beginPath()
    ctx.moveTo(0,1.43)
    ctx.lineTo(-.89,-.88)
    ctx.lineTo(0,-.52)
    ctx.lineTo(.89,-.88)
    ctx.closePath()
    ctx.fill()
  }

  return function update(run,enabled){
    const show=enabled&&!run.cast
    panel.hidden=!show
    if(!show){last=-1;return}
    if(run===lastRun&&run.elapsed-last<.108)return
    if(run.district!==previous){
      title.textContent=worldName(run.district)
      previous=run.district
    }
    plot(run)
    last=run.elapsed
    lastRun=run
  }
}
