import {chargeOf,percentOf,shieldColors} from './shieldStyle.js'
import {drawRacks,rackHit,rackLayout} from './rackPlan.js'
import {clamp,firingMount,sectorAngle,TAU} from './tactics.js'

const {cos,sin}=Math
const bow=-TAU/4
const dim=288,center=dim/2,extent=center-4
const gold='#ffd282',cyan='#80e1fa',graphite='#071420'

// The dock emits an unindexed triangle list. In top view the bow (+X)
// points up and starboard (+Z) goes right. Testing height at each pixel
// preserves openings between spars as well as overhanging armor plates.
function project(geometry,depth,paint){
  const {position,normal,color}=geometry.attributes
  const p=position.array,n=normal.array,c=color.array
  let longest=0
  for(let i=0;i<p.length;i+=3)longest=Math.max(longest,p[i]*p[i]+p[i+2]*p[i+2])
  const scale=extent/Math.sqrt(longest)
  for(let i=0;i<p.length;i+=9){
    const x=center+p[i+2]*scale,y=center-p[i]*scale
    const ux=(p[i+5]-p[i+2])*scale,uy=(p[i]-p[i+3])*scale
    const vx=(p[i+8]-p[i+2])*scale,vy=(p[i]-p[i+6])*scale
    const area=ux*vy-uy*vx
    if(area>=-.00001)continue
    const minX=Math.ceil(x+Math.min(0,ux,vx)),maxX=Math.floor(x+Math.max(0,ux,vx))
    const minY=Math.ceil(y+Math.min(0,uy,vy)),maxY=Math.floor(y+Math.max(0,uy,vy))
    const lum=Math.sqrt(.26*c[i]+.57*c[i+1]+.17*c[i+2])
    const key=.47*n[i]+.63*n[i+1]-.59*n[i+2]
    const metal=clamp(29+lum*72+key*57,22,157)
    for(let b=minY;b<=maxY;b++)for(let a=minX;a<=maxX;a++){
      const u=((a-x)*vy-(b-y)*vx)/area
      const v=((b-y)*ux-(a-x)*uy)/area
      if(u<0||v<0||u+v>1)continue
      const height=p[i+1]*(1-u-v)+p[i+4]*u+p[i+7]*v
      const j=b*dim+a
      if(height<=depth[j])continue
      depth[j]=height
      paint[j]=metal
    }
  }
  return scale
}

function capture(geometry,surface){
  const ctx=surface.getContext('2d')
  const image=ctx.createImageData(dim,dim)
  const depth=new Float32Array(dim*dim).fill(-Infinity)
  const paint=new Uint8Array(dim*dim)
  const scale=project(geometry,depth,paint)
  const rgba=image.data
  for(let i=0;i<depth.length;i++){
    const h=depth[i]
    if(h===-Infinity){
      // A one-texel fringe keeps thin antennae legible after reduction.
      if(depth[i-1]>h||depth[i+1]>h||depth[i-dim]>h||depth[i+dim]>h){
        rgba[i*4]=102
        rgba[i*4+1]=204
        rgba[i*4+2]=239
        rgba[i*4+3]=122
      }
      continue
    }
    const left=depth[i-2],right=depth[i+2],top=depth[i-2*dim],bottom=depth[i+2*dim]
    const edge=Math.min(left,right,top,bottom)===-Infinity
    const ridge=(h-Math.min(left,top))*scale>3
    const dark=(Math.max(left,top,right,bottom)-h)*scale>4
    const value=paint[i]*(dark?.46:1)+(ridge?53:0)
    rgba[i*4]=edge?135:value*.62
    rgba[i*4+1]=edge?221:value
    rgba[i*4+2]=edge?250:value*1.22
    rgba[i*4+3]=255
  }
  ctx.putImageData(image,0,0)
  return scale
}

function arc(ctx,Path,r,start,end,tint,width){
  const path=new Path()
  path.arc(0,0,r,start,end)
  ctx.strokeStyle=tint
  ctx.lineWidth=width
  ctx.stroke(path)
}

function shields(ctx,Path,unit,r,blind){
  const width=r*(blind?.126:.088),track=r*(blind?.837:.741)
  const {hue,pearl}=shieldColors(unit)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  // The cockpit fits the same backing store into both a HUD and a phone.
  // Reserve the corners of the square for the larger flank percentages.
  const side=Math.min(ctx.canvas?.clientWidth,ctx.canvas?.clientHeight||Infinity)
  const compact=side>0&&side<175
  const labelWidth=r*(compact?.51:.312)
  const fontSize=compact?.205*r:clamp(.115*r,9,12)
  ctx.font='600 '+fontSize+'px "Segoe UI",sans-serif'
  for(let i=0;i<6;i++){
    const angle=bow+i*sectorAngle
    const start=angle-.467,span=.934
    const fraction=chargeOf(unit,i)
    const active=unit.shields&&fraction>0
    const tint=unit.shields?hue:'#74818e'
    arc(ctx,Path,track,start,start+span,unit.shields?hue+'48':'#223143',width)
    if(active)arc(ctx,Path,track,start,start+span*Math.min(1,fraction),tint,width)
    if(active&&fraction>1)arc(ctx,Path,track-width*.83,start,start+span*Math.min(1,(fraction-1)*2),gold,1.8)
    if(blind)continue
    ctx.fillStyle=active?(fraction>1?gold:pearl):'#a6b0bd'
    const flank=i%3!==0
    const x=cos(angle)*r*(compact?1.06:.97)
    const y=sin(angle)*r*(compact?(flank?1.17:.975):(flank?.952:.905))
    ctx.fillText(percentOf(fraction)+'%',x,y,labelWidth)
  }
}

// Equal-scale bridge scopes. Keep the annulus inside the rack readouts.
// Put percent labels in their own lanes, outside the battery leaders.
function scopeField(ctx,Path,unit,r,relative){
  const {hue,pearl}=shieldColors(unit)
  const small=ctx.canvas?.clientWidth<146
  const charge=r*.067,track=r*.926
  const tint=unit.shields?hue:'#84919e'
  ctx.font='600 '+r*(small?.178:.117)+'px "Segoe UI",sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(let i=0;i<6;i++){
    const angle=bow+i*sectorAngle,start=angle-.467,span=.934
    const ratio=chargeOf(unit,i)
    arc(ctx,Path,track,start,start+span,tint+'48',charge)
    if(ratio>0)arc(ctx,Path,track,start,start+span*Math.min(1,ratio),tint,charge)
    if(ratio>1)arc(ctx,Path,track-charge*.8,start,start+span*Math.min(1,(ratio-1)*2),gold,charge*.33)
    const flank=i%3!==0
    const x=flank?Math.sign(cos(angle))*(small?.523:.58)*r:0
    const y=Math.sign(sin(angle))*(flank?.96:1.101)*r
    ctx.fillStyle=ratio>1?gold:ratio>0?pearl:'#ff927d'
    ctx.fillText(percentOf(ratio)+'%',x,y,r*(small?.457:.36))
  }
  if(Number.isFinite(relative))heading(ctx,Path,relative,r*1.41,!!unit.id,false)
}

function aim(ctx,Path,gun,r){
  const reach=r*.611
  for(const mount of gun.mounts){
    const mid=bow+mount.center,half=mount.half
    const sector=new Path()
    sector.moveTo(0,0)
    sector.arc(0,0,reach,mid-half,mid+half)
    sector.closePath()
    ctx.fillStyle='rgba(242,176,77,.105)'
    ctx.fill(sector)
    ctx.strokeStyle='#e3b5648c'
    ctx.lineWidth=1
    ctx.stroke(sector)
    arc(ctx,Path,reach,mid-half,mid+half,gold,2)
  }
}

function heading(ctx,Path,relative,r,enemy,blind){
  const direction=relative+bow,x=cos(direction),y=sin(direction)
  const arrow=new Path(),tip=r*(blind?1.184:.709),tail=r*(blind?.937:.509)
  const w=r*(blind?.109:.089)
  arrow.moveTo(x*tip,y*tip)
  arrow.lineTo(x*tail-y*w,y*tail+x*w)
  arrow.lineTo(x*tail+y*w,y*tail-x*w)
  arrow.closePath()
  ctx.strokeStyle=graphite
  ctx.lineWidth=blind?4:3.1
  ctx.stroke(arrow)
  ctx.fillStyle=enemy?'#78edff':'#ffde9e'
  ctx.fill(arrow)
  if(blind){
    ctx.strokeStyle='#e3fdff'
    ctx.lineWidth=1.5
    ctx.stroke(arrow)
  }
}

function port(ctx,Path,mount,scale,r,selected,active){
  const {x,z}=mount.pivot
  const dot=new Path()
  dot.arc(z*scale,-x*scale,r*(active?.044:selected?.034:.024),0,TAU)
  ctx.lineWidth=selected?2.2:1.75
  ctx.strokeStyle=graphite
  ctx.stroke(dot)
  ctx.fillStyle=active?'#fff5cd':selected?gold:'#c6ecff'
  ctx.fill(dot)
}

function surface(){
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(dim,dim)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=dim
  return canvas
}

// One projection per actor. Replacing equipment updates the diagram
// without rerasterizing the hull or retaining a second scene.
export type DrawPath=new()=>Pick<Path2D,'moveTo'|'lineTo'|'arc'|'closePath'>
export function createDiagram({Path=globalThis.Path2D,makeSurface=surface}:{
  Path?:DrawPath
  makeSurface?:(dim:number)=>{getContext(type:'2d'):object}
}={}){
  const cache=new WeakMap()
  function draw(ctx,actor,gun,relative,x,y,radius,mode='battle',time=0,spec=actor.unit.spec){
    const {unit,armor}=actor
    let plan=cache.get(actor)
    if(!plan||plan.geometry!==armor.geometry){
      const canvas=makeSurface(dim)
      const scale=capture(armor.geometry,canvas)
      plan={canvas,scale,geometry:armor.geometry}
      cache.set(actor,plan)
    }
    const deck=mode==='deck'||mode==='scanned'
    const scope=deck||mode==='contact'
    const yard=mode==='yard'||deck,blind=mode==='blind'
    const half=radius*(scope?.815:yard?.756:blind?.678:.552)
    const scale=half*plan.scale/center
    plan.mode=mode
    plan.x=x
    plan.y=y
    plan.radius=radius
    ctx.save()
    try{
      ctx.translate(x,y)
      ctx.globalAlpha=1
      ctx.globalCompositeOperation='source-over'
      ctx.setLineDash([])
      ctx.shadowColor='transparent'
      ctx.filter='none'
      ctx.lineJoin='round'
      ctx.lineCap='butt'
      ctx.letterSpacing='0px'
      ctx.imageSmoothingEnabled=true
      ctx.imageSmoothingQuality='high'
      if(scope)scopeField(ctx,Path,unit,radius,relative)
      else if(!yard){
        shields(ctx,Path,unit,radius,blind)
        if(!blind&&gun)aim(ctx,Path,gun,radius)
      }
      ctx.drawImage(plan.canvas,-half,-half,2*half,2*half)
      if(mode==='contact')return
      if(yard){
        if(plan.spec!==spec||plan.layout.deck!==deck){
          plan.spec=spec
          plan.layout=rackLayout(spec,scale/radius,deck)
        }
        drawRacks(ctx,Path,plan.layout,gun?.slot??gun,radius,deck?unit:null,time)
        return
      }
      if(!blind){
        const selected=gun&&Number.isFinite(relative)?firingMount(gun,relative):null
        for(const entry of unit.spec.loadout)if(entry.slot!==gun?.slot){
          for(const m of entry.mounts)port(ctx,Path,m,scale,radius,false,false)
        }
        if(gun)for(const m of gun.mounts)port(ctx,Path,m,scale,radius,true,m===selected)
      }
      if(Number.isFinite(relative))heading(ctx,Path,relative,radius,blind||!!unit.id,blind)
    }finally{ctx.restore()}
  }
  function pick(actor,x,y){
    const plan=cache.get(actor)
    if(!plan?.layout||!['yard','deck','scanned'].includes(plan.mode))return -1
    return rackHit(plan.layout,(x-plan.x)/plan.radius,(y-plan.y)/plan.radius)
  }
  return {draw,pick}
}
