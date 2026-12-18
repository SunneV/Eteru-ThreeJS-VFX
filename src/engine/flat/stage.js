import {sourceSeconds} from '../retime.js'
import {drawElectric} from '../../packs/electric/index.js'
import {geometryStyle} from '../look.js'
import {drawStudy} from './studies.js'
import {frameAt,lightAt} from '../storyboard.js'
import {drawFracture} from '../../packs/fracture/flat.js'
import {drawConflux} from '../../packs/conflux/flat.js'
import {drawSiege} from '../../packs/siege/flat.js'
import {drawBolide} from '../../packs/bolide/flat.js'
import {drawJudgment} from '../../packs/judgment/flat.js'
import {vaultProjection} from '../../packs/vault/projection.js'
import {drawRoyalPrism} from './royalPrism.js'
// Orthographic fallback only. The project keeps all WebGL settings so that
// the same JSON can be reopened on a GPU-equipped device without data loss.
import {windAt,lodForDistance} from '../engine.js'
import {sampleTime} from '../clock.js'
import {motionAt} from '../director.js'
import {hueOf} from '../../ui/color.js'
import {flatTarget} from '../picking.js'
import {drawBarrier,nearSurface} from './barrier.js'
import {drawCombat} from './combat.js'
import {drawNature} from './nature.js'
import {drawSpell} from './spell.js'
import {plates} from './plates.js'

const nature=new Set('plumes smoke vortex flame burst mist dust rain snow wind leaves tracks steps fountain waterfall splash ripple wave'.split(' '))
const {sin,cos,PI,max,min}=Math,tau=2*PI
function disc(ctx,x,y,r,color,alpha){
  ctx.save()
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  ctx.globalAlpha*=min(1,alpha);ctx.fillStyle=g
  ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function flatPortal(ctx,s,t,wx,image){
  const slit=s.kind==='rift',pic=image('cut_'+(slit?2501:859)+'_'+s.realm)
  const p=t/s.duration,open=s.loop?1:min(1,p/.25,(1-p)/.25),h=8.98/s.size
  ctx.save()
  ctx.translate(0,2.68/s.size);ctx.scale(max(.002,open)*s.aperture,1)
  if(pic){
    const shift=hueOf(s.colors[1])-hueOf(slit?'#7855fc':'#3886ff')
    ctx.save();ctx.scale(1,-1)
    if(Math.abs(shift)>1)ctx.filter='hue-rotate('+shift+'deg)'
    ctx.drawImage(pic,-h*390/920,-h*.5,h*780/920,h)
    ctx.restore()
  }else disc(ctx,0,0,2.9,s.colors[1],.7)
  const density=(s.lod>1?68:168)*s.density
  ctx.globalCompositeOperation='lighter'
  // Six batched paths avoid a separate blur surface for every mote.
  for(let bucket=0;bucket<6;bucket++){
    ctx.strokeStyle=bucket%3?s.colors[1]:s.colors[2]
    ctx.globalAlpha=(.28+.078*bucket)*open
    ctx.lineWidth=bucket===0?.018:.011
    ctx.beginPath()
    for(let i=bucket;i<density;i+=6){
      const a=2.4*i+t*(.45+.03*(i%9)),u=(i*.373+t*.48)%1
      const radius=slit?1.12:1.75,r=radius+u*u*(.5+s.turbulence*.83)
      const x=cos(a)*r*(slit?.84:.99)+.047*wx*u*u,y=sin(a)*r*(slit?1.75:1.34)-.47
      const l=.091*(1-u)
      ctx.moveTo(x,y);ctx.lineTo(x+l*sin(a),y-l*cos(a))
    }
    ctx.stroke()
  }
  ctx.globalAlpha=.13*open
  ctx.fillStyle=s.colors[2]
  for(let i=0;i<80;i++){
    const a=i*2.39+t*.19,r=.08+((i*.35+t*.16)%1)*1.12*(s.depth??1)
    ctx.fillRect(sin(a)*r,cos(a)*r-.31,.018,.018)
  }
  ctx.restore()
}
function flatOcean(ctx,s,t,wx,image){
  const pic=image('sea_'+s.id),k=s.variant,f=t/s.duration
  const spray=[3,1.3,1.6,2.4,1.9,1.93,2.4,2.53][k]
  const height=[3.35,5.42,4.21,3.54,2.57,3.46,3.94,4.48][k]
  ctx.save()
  const extent=s.loop?1:min(1,Math.sqrt(max(0,f*3.1)),Math.sqrt(max(0,(1-f)*3)))
  if(pic){
    const shift=hueOf(s.colors[1])-hueOf('#189cca')
    ctx.save();ctx.translate(0,2.68);ctx.scale(1,-1)
    ctx.filter='hue-rotate('+shift+'deg)'
    ctx.globalAlpha*=extent
    ctx.drawImage(pic,-6.406,-4.49,12.812,8.98)
    ctx.restore()
  }
  ctx.globalCompositeOperation='lighter'
  const amount=s.density*(s.lod>1?68:195),a0=ctx.globalAlpha
  ctx.lineWidth=.014
  for(let i=0;i<amount;i++){
    const u=(i*.382111+t*(.52+.19*(i%4)))%1
    const a=2.397*i+t*(k<2?2.36:.38)
    const r=(.36+.63*extent)*spray*(k===0?.89+.14*cos(i):.21+.92*u)
    const x=r*cos(a)+wx*.052*u*u
    const y=k===0?2.55+sin(a)*1.45+cos(i)*.56*u:.2+height*(k===7?1-u:4*u*(1-u))*(.34+.66*(i%17)/17)
    ctx.globalAlpha=.57*a0*sin(PI*u)
    ctx.strokeStyle=i%4?s.colors[2]:s.colors[1]
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.lineTo(x+.093*sin(a),y+(k===0?-.067*cos(a):.026+.11*(u-.5)));ctx.stroke()
  }
  ctx.restore()
}
export function createFlatStage(canvas,initial){
  const projectVault=vaultProjection()
  const context=canvas.getContext('2d')
  if(!context)throw Error('Canvas 2D unavailable')
  const images=new Map()
  let s=initial,scale=1,pan=0,lift=0,grab,dirty=true,lastLOD=0
  function picture(key){
    if(!plates[key])return null
    if(!images.has(key)){
      const img=new Image()
      img.onload=()=>dirty=true;img.src=plates[key];images.set(key,img)
    }
    const pic=images.get(key)
    return pic.complete&&pic.naturalWidth?pic:null
  }
  function resize(){
    const ratio=s.quality==='eco'?.72:Math.min(devicePixelRatio||1,s.quality==='ultra'?2:1.14)
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));dirty=true
  }
  function render(ctx,seconds,alpha){
    seconds=sourceSeconds(s,seconds)
    const w=ctx.canvas.width,h=ctx.canvas.height,unit=min(h/8.98,w/8.78)*scale
    const elapsed=max(0,seconds*s.energy*s.rate),live=s.repeat?elapsed%s.duration:min(s.duration,elapsed)
    const rigid=s.shieldMode==='still'
    const t=rigid?s.duration*.42:sampleTime(s,live),[wx,wz]=rigid?[0,0]:windAt(s,seconds)
    const frame=frameAt(s,seconds)
    const unitView=frame?min(h/(2*frame.half),w/(frame.half*(s.cine?.height?2.16:2.86)))*scale/(s.size*s.scale):unit
    const movement=motionAt(s,seconds),center=w*.5+(pan+movement.sway+.45*movement.yaw)*unit
    const cy=h*.5+(lift+movement.heave+movement.lift*.09)*unit
    const params={...s,style:geometryStyle(s.style),lod:s.lod==='auto'?lodForDistance(13.3/scale):+s.lod}
    lastLOD=params.lod
    ctx.clearRect(0,0,w,h)
    ctx.save()
    if(!alpha&&s.mood!=='none'){
      const bg=picture('plate_'+s.mood)
      ctx.fillStyle=s.mood==='day'?'#86acbe':'#0e1621';ctx.fillRect(0,0,w,h)
      if(s.mood==='slate'){
        ctx.fillStyle='#0c1319';ctx.fillRect(0,0,w,h)
        ctx.save();ctx.translate(w*.5,h*.77);ctx.scale(1,.39)
        disc(ctx,0,0,Math.min(w,h)*.69,'#8baebb',.22)
        ctx.rotate(.54);ctx.lineWidth=1;ctx.strokeStyle='#13202a81';ctx.beginPath()
        for(let i=-16;i<=16;i++){
          ctx.moveTo(i*unit,-16*unit);ctx.lineTo(i*unit,16*unit)
          ctx.moveTo(-16*unit,i*unit);ctx.lineTo(16*unit,i*unit)
        }
        ctx.stroke();ctx.restore()
      }else if(bg){
        const bw=max(w,h*1.6)*1.025,bh=bw/1.6
        if(frame){
          const high=max(0,min(1,(frame.aim[1]-3)/8))
          const zoom=max(1,5.4/frame.half)
          const skyH=h*.19*high
          const sky=ctx.createLinearGradient(0,0,0,h)
          sky.addColorStop(0,s.mood==='day'?'#6da4c9':s.mood==='dusk'?'#1f1830':'#070a19')
          sky.addColorStop(1,s.mood==='day'?'#bfdce4':s.mood==='dusk'?'#db8474':'#253953')
          ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
          if(high>.04&&s.mood==='night'){
            ctx.fillStyle='#bad8f7'
            for(let i=0;i<176;i++){
              ctx.globalAlpha=high*(.39+.22*sin(t*1.29+i*12.01))
              const a=(i*.4788314+1+movement.roll*.031)%1,b=(i*i*.21913685+3-high*.16)%1
              ctx.fillRect(a*w,b*h,i%6===0?1.8:1,i%6===0?1.8:1)
            }
          }
          ctx.globalAlpha=1-high
          const sz=zoom+high*.5
          ctx.drawImage(bg,(w-bw*sz)*.5-frame.aim[0]*unitView*.14+movement.sway*unitView*.6,(h-bh*sz)*.5+skyH+movement.heave*unitView*.6,bw*sz,bh*sz)
          ctx.globalAlpha=1
        }else ctx.drawImage(bg,(w-bw)*.5+(center-w*.5)*.02,(h-bh)*.5,bw,bh)
      }
    }
    if(!s.repeat&&live>=s.duration){ctx.restore();return}
    ctx.translate(center,cy);ctx.rotate(movement.roll+(frame?.bank||0))
    ctx.scale(unitView*movement.zoom,-unitView*movement.zoom)
    if(frame)ctx.translate(-frame.aim[0]*s.size*s.scale,-s.height-frame.aim[1]*s.size*s.scale)
    else ctx.translate(0,-2.68)
    const p=t/s.duration,opacity=s.loop||(s.id===4767&&s.repeat)?1:max(0,min(1,p*22,(1-p)*9))
    ctx.globalAlpha=opacity
    if(!alpha&&s.mood!=='none'){
      ctx.save();ctx.scale(1,.27);ctx.globalCompositeOperation='lighter'
      const source=lightAt(s,seconds)
      if(source)disc(ctx,source.point[0],.49,4.8,s.colors[1],min(.95,source.power*.016)*s.lightingPower/(1+source.point[1]*.16))
      else disc(ctx,0,.49,3.8,s.colors[1],.27*s.lightingPower)
      ctx.restore()
      if(s.platform){
        ctx.fillStyle='#28313c';ctx.strokeStyle='#b88a55';ctx.lineWidth=.024
        ctx.beginPath();ctx.ellipse(0,0,3.7,.61,0,0,tau);ctx.fill();ctx.stroke()
      }
    }
    ctx.translate(0,s.height);ctx.scale(s.size*s.scale*(s.girth??1),s.size*s.scale*(s.stretch??1))
    ctx.lineCap=ctx.lineJoin='round'
    if(s.bloom>.05&&params.lod<2){
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      disc(ctx,0,2.4,3.8,s.colors[1],s.bloom*.105)
      ctx.restore()
    }
    const layer=kind=>{
      const r=kind===s.kind?params:{...params,kind,density:params.density*.45}
      ctx.save()
      if(kind==='aureole'||kind==='current'||kind==='kiln')drawStudy(ctx,r,t,wx,wz)
      else if(kind==='breaker')drawStudy(ctx,{...r,kind:'current'},t,wx,wz)
      else if(kind==='electric')drawElectric(ctx,r,t,wx,wz)
      else if(kind==='judgment')drawJudgment(ctx,r,t,wx,wz)
      else if(kind==='bolide')drawBolide(ctx,r,t,wx,wz,alpha)
      else if(kind==='siege')drawSiege(ctx,r,t,wx,wz)
      else if(kind==='conflux')drawConflux(ctx,r,t,wx,wz)
      else if(kind==='fracture')drawFracture(ctx,r,t,wx,wz)
      else if(s.id===2733&&kind==='vault')drawRoyalPrism(ctx,r,t,wx,wz)
      else if(kind==='vault')projectVault(ctx,r,t,wx,wz)
      else if(kind==='bastion')drawBarrier(ctx,r,t,wx,wz)
      else if(kind==='blade'||kind==='volley')drawCombat(ctx,r,t,wx,wz)
      else if(kind==='portal'||kind==='rift')flatPortal(ctx,r,t,wx,picture)
      else if(kind==='tide')flatOcean(ctx,r,t,wx,picture)
      else if(nature.has(kind))drawNature(ctx,r,t,wx,wz)
      else drawSpell(ctx,r,t,wx,wz)
      ctx.restore()
    }
    if(s.main)layer(s.kind)
    // The portal plate already contains the ground sigil.
    s.mods.forEach(kind=>{if(!(s.main&&s.kind==='portal'&&kind==='runes'))layer(kind)})
    ctx.restore()
  }
  function configure(next){
    const resizeNeeded=s.quality!==next.quality
    s=next;dirty=true
    canvas.style.filter=s.style==='ink'?'brightness('+s.exposure+') contrast('+(1.07*s.contrast)+') saturate('+(1.15*s.saturation)+')':s.exposure===1&&s.contrast===1&&s.saturation===1?'none':'brightness('+s.exposure+') contrast('+s.contrast+') saturate('+s.saturation+')'
    if(resizeNeeded)resize()
  }
  function magnify(ratio){scale=max(.48,min(2.5,scale/ratio));dirty=true}
  function reset(){scale=1;pan=0;lift=0;dirty=true}
  canvas.style.touchAction='none'
  canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(e.deltaY>0?1.08:.92)},{passive:false})
  canvas.addEventListener('pointerdown',e=>{grab=e.pointerId;canvas.setPointerCapture(grab)})
  canvas.addEventListener('pointermove',e=>{
    if(grab!==e.pointerId)return
    const u=min(canvas.clientHeight,canvas.clientWidth)*scale/9
    pan+=e.movementX/u;lift+=e.movementY/u;dirty=true
  })
  canvas.addEventListener('lostpointercapture',()=>grab=null)
  window.addEventListener('resize',resize)
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas)
  resize();configure(initial)
  function pickShield(u,v,seconds){
    seconds=sourceSeconds(s,seconds)
    const w=canvas.width,h=canvas.height,unit=min(h/8.98,w/8.78)*scale
    const m=motionAt(s,seconds),frame=frameAt(s,seconds)
    // Invert the same composed camera, view scale and bank used by render().
    const physical=s.size*s.scale
    const unitView=frame?min(h/(2*frame.half),w/(frame.half*(s.cine?.height?2.16:2.86)))*scale/physical:unit
    const angle=m.roll+(frame?.bank||0)
    const dx=(u-.5)*w-(pan+m.sway+.45*m.yaw)*unit,dy=(v-.5)*h-(lift+m.heave+m.lift*.09)*unit
    const x=(frame?.aim[0]??0)+(dx*cos(angle)+dy*sin(angle))/(unitView*m.zoom*physical)
    const y=(frame?.aim[1]??((2.68-s.height)/physical))+(dx*sin(angle)-dy*cos(angle))/(unitView*m.zoom*physical)
    return s.kind==='volley'?flatTarget(s,x,y):nearSurface(s,x,y)
  }
  return {flat:true,pickShield,configure,magnify,reset,invalidate(){dirty=true},azimuth:()=>0,
    draw(t,dt,running){if(!dirty&&!running)return;dirty=false;render(context,t,false)},
    capture(t,w,h,alpha=false){
      const out=document.createElement('canvas');out.width=w;out.height=h
      render(out.getContext('2d'),t,alpha);return out
    },
    stats:()=>({lod:lastLOD,instances:0,distance:13.3/scale})
  }
}
