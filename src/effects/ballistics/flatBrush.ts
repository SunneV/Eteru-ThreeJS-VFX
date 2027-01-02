const {sin,cos,PI,max,min,sqrt,abs,hypot,floor}=Math,tau=PI*2
const ribbons=new WeakMap()
let recent

export const clamp=x=>max(0,min(1,x))
export function smooth(x){
  const u=clamp(x)
  return u**2*(3-2*u)
}
export const fade=(a,b,x)=>smooth((x-a)/(b-a))

// This indexed sequence is part of the authored screen-space motion.
// Reset the cursor for each frame. Keep a bounded prefix for repeated
// particle and lightning samples, never a clock-dependent stream.
function samples(variant,seed){
  if(recent&&recent.variant===variant&&recent.seed===seed)return recent.at
  const values=[]
  const at=index=>{
    const fixed=Number.isInteger(index)&&index>=0&&index<1024
    if(fixed&&values[index]!==undefined)return values[index]
    const h=sin(17.23*index+variant*1.41+seed)*5513.41
    const value=h-floor(h)
    if(fixed)values[index]=value
    return value
  }
  recent={variant,seed,at}
  return at
}

export function combatBrush(ctx,s,t,wx,wz,clock){
  const v=s.variant??0,wind=wx+.17*wz,chaos=s.turbulence??1
  const [dark,tint,hot]=s.colors
  const toon=s.style==='toon',real=s.style==='natural'
  const detail=s.quality==='eco'||s.lod>=2?0:1,steps=detail?32:17
  const sample=samples(v,s.seed||0)
  const base=ctx.globalAlpha*(real?.82:1)*(1-fade(.89,1,clock))
  function ink(color,a=1){ctx.globalAlpha=clamp(base*a);ctx.fillStyle=color}
  function stroke(color,w,a=1){
    ctx.globalAlpha=clamp(base*a);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
  }
  function poly(color,p,a=1,length=p.length){
    ctx.beginPath();ctx.moveTo(p[0],p[1])
    for(let i=2;i<length;i+=2)ctx.lineTo(p[i],p[i+1])
    ink(color,a);ctx.fill()
  }
  function ring(centerX,centerY,radius,{width,strength,color=tint,aspect=1}){
    if(radius<=0||strength<=0)return
    ctx.beginPath();ctx.ellipse(centerX,centerY,radius,radius*aspect,0,0,tau)
    stroke(color,width,strength)
  }
  function glow(centerX,centerY,radius,strength=1,color=hot){
    if(radius<=0||strength<=.001)return
    const light=ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,radius)
    light.addColorStop(0,color);light.addColorStop(.19,tint);light.addColorStop(1,'transparent')
    ink(light,strength);ctx.fillRect(centerX-radius,centerY-radius,2*radius,2*radius)
  }

  // Write the two strip edges from opposite ends. Scalar point samples
  // keep the previous tangent stable even when the path returns a scratch array.
  function ribbon(point,width,strength,{blade=false,crackle=false,count=steps}={}){
    if(strength<=.005)return
    const length=4*(count+1)
    let strip=ribbons.get(ctx)
    if(!strip||strip.length<length){
      strip=new Float64Array(length)
      ribbons.set(ctx,strip)
    }
    ctx.beginPath()
    const first=point(0,0)
    let px=first[0],py=first[1],lastX=px,lastY=py
    ctx.moveTo(px,py)
    const jitter=floor(t*14),scale=toon?1.24:real?.69:1
    for(let i=0;i<=count;i++){
      let qx=px,qy=py
      if(i<count){
        const next=point((i+1)/count,i+1)
        qx=next[0];qy=next[1]
        if(crackle&&i<count-1)qy+=.22*(sample(i+jitter)-.5)
      }
      const dx=qx-lastX,dy=qy-lastY,u=i/count
      const f=blade?.08+.92*sin(PI*u):.035+.965*u
      const k=width*f*scale/max(.001,hypot(dx,dy))
      if(i)ctx.lineTo(px,py)
      const left=i*2,right=length-left-2
      strip[left]=px-dy*k;strip[left+1]=py+dx*k
      strip[right]=px+dy*k;strip[right+1]=py-dx*k
      lastX=px;lastY=py;px=qx;py=qy
    }
    if(!toon)stroke(tint,width*2.7,strength*.13)
    stroke(hot,max(.012,width*.26),strength)
    poly(tint,strip,strength*(toon?.79:.51),length)
    if(detail&&width>.095){
      ctx.beginPath();ctx.moveTo(strip[0],strip[1])
      for(let j=2;j<length/2;j+=2)ctx.lineTo(strip[j],strip[j+1])
      stroke(hot,.018,strength*.73)
    }
  }

  function impact(x,y,age,size,{seed=0,dx=0,dy=0}={}){
    if(age<0||age>=1)return
    const strength=1-smooth(age),ground=y<.65,radius=size*sqrt(age)
    glow(x,y,size*(.85+1.6*age),strength*strength)
    ring(x,y,radius*1.8,{width:.042,strength,aspect:ground?.18:.96})
    ring(x,y,radius*1.62,{width:.015,strength:strength*.84,color:hot,aspect:ground?.2:1})
    ctx.beginPath()
    const n=max(6,min(53,Math.round((detail?30:14)*(s.density??1)*size)))
    const drift=age*age*.065*wind,drop=age*age*1.76
    for(let i=0;i<n;i++){
      const b=sample(i+seed)*tau,speed=(.51+sample(i+31)*2.39)*size
      const ox=cos(b)*speed+dx,oy=(ground?abs(sin(b)):sin(b))*speed+dy+.59
      const X=x+age*ox+drift,Y=y+age*oy-drop
      const k=.029+.053*sample(i+7)
      ctx.moveTo(X,max(.012,Y));ctx.lineTo(X-ox*k,max(.02,Y-(oy-age*3.5)*k))
    }
    stroke(tint,.042,strength*.66);stroke(hot,.014,strength)
  }
  return {ctx,s,t,wx,wz,clock,v,wind,chaos,dark,tint,hot,toon,real,detail,steps,
    sample,ink,stroke,poly,ring,glow,ribbon,impact}
}
