const {cos,sin,PI,min,max}=Math
const TAU=PI*2
const clamp=(v,a,b)=>max(a,min(b,v))

// Simplified 2D Canvas fallback used only when WebGL 2 is unavailable.
export function drawAtelier(ctx,r,t){
  const dur=max(0.1,r.duration||4)
  const p=r.loop?(t/dur)%1:clamp(t/dur,0,1)
  const [shadow,mid,high]=r.colors
  const span=r.weaveSpan??1
  const baseAlpha=ctx.globalAlpha
  ctx.save()
  ctx.globalCompositeOperation='lighter'

  const glow=(x,y,rad,alpha)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,rad)
    g.addColorStop(0,high)
    g.addColorStop(0.35,mid+'cc')
    g.addColorStop(1,shadow+'00')
    ctx.globalAlpha=clamp(alpha*baseAlpha,0,1)
    ctx.fillStyle=g
    ctx.fillRect(x-rad,y-rad,rad*2,rad*2)
  }

  if(r.variant===0){
    // Golden Loom: crossed taut threads & snap flare
    const snap=p<0.74?1:max(0.1,1-(p-0.74)*3.5)
    const rad=1.4*span*snap
    glow(0,1.3,rad*1.2,0.55)
    ctx.strokeStyle=high
    ctx.lineWidth=0.045
    for(let i=0;i<6;i++){
      const a=(i/6)*TAU+p*1.2
      ctx.globalAlpha=clamp(0.8*baseAlpha,0,1)
      ctx.beginPath()
      ctx.moveTo(cos(a)*rad,0.25)
      ctx.lineTo(cos(a+2.1)*rad,2.35)
      ctx.stroke()
    }
  }else if(r.variant===1){
    // Chronoshatter Astrolabe: concentric rings & frozen shards
    const tau=p<0.26?p/0.26:p<0.70?1:max(0,1-(p-0.70)/0.30)
    glow(0,1.4,1.8*span,0.5)
    for(let i=0;i<3;i++){
      ctx.strokeStyle=i===2?high:mid
      ctx.lineWidth=0.04
      ctx.globalAlpha=clamp(0.75*baseAlpha,0,1)
      ctx.beginPath()
      ctx.ellipse(0,1.4,(1.8-i*0.35)*span,(0.7+i*0.35)*span,tau*(i+1)*0.6,0,TAU)
      ctx.stroke()
    }
  }else if(r.variant===2){
    // Mycelial Nocturne Bloom: glowing ground roots & rising medusa spores
    const breath=0.6+0.4*sin(p*TAU*2)
    glow(0,0.25,2.0*span,0.45*breath)
    for(let i=0;i<8;i++){
      const a=(i/8)*TAU
      const sy=0.3+((p+i*0.13)%1)*1.8
      glow(cos(a)*0.9*span,sy,0.22,0.7)
    }
  }else{
    // Ferrofluid Crucible: spiked dark core & molten burst
    const erupt=p<0.56?0:(p-0.56)/0.44
    glow(0,1.4,1.5*span*(1+erupt),0.75)
    ctx.fillStyle=shadow
    ctx.globalAlpha=clamp(0.9*baseAlpha,0,1)
    ctx.beginPath()
    for(let i=0;i<=16;i++){
      const a=(i/16)*TAU
      const rr=(0.75+(i%2)*0.45*(1-erupt*0.5))*span
      const x=cos(a)*rr,y=1.4+sin(a)*rr
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
    }
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}
