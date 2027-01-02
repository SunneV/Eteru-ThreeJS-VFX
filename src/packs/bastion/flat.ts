import {barrierTime,pulsePattern} from './pulse.js'
import {fractureOf} from './fracture.js'
import {splitPane,incision} from './flatFracture.js'
import {ravenLayer} from './flatRaven.js'
import {drawStrike} from './flatStrike.js'
import {nearSurface,projectSurface,silhouette,outline} from './flatSurface.js'

export {nearSurface}

const {sin,cos,exp,PI,min,max,hypot,floor}=Math,tau=2*PI
const smooth=(x,a,b)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
const hexX=Array.from({length:6},(_,i)=>cos((i+.5)*PI/3))
const hexY=Array.from({length:6},(_,i)=>sin((i+.5)*PI/3))
const spiral=Array.from({length:250},(_,i)=>{
  const radius=.1+(i%50)*.088
  return {radius,angle:floor(i/50)*tau/5+radius*.91,first:i%50===0}
})

export function drawBarrier(ctx,s,t,wx=0,wz=0){
  ctx.save()
  const hash=i=>{const f=sin(i*81.13+(s.seed??s.id??1)*.79)*5281.37;return f-floor(f)}
  const v=s.variant,mode=s.shieldMode||'still',steady=mode==='still',breaking=mode==='break'
  const raise=mode==='raise',duration=s.duration||6
  const {phase,hit,force,damage,build,fracture,shine}=barrierTime(s,t)
  const age=max(0,hit)
  t=phase*tau
  const energy=hit>=0?force*exp(-1.67*age):0
  if(shine<=.001){ctx.restore();return}
  const low=s.lod>=2
  const split=v===39&&(steady||mode==='powered')
  const grid=projectSurface(v,low,split,damage,s.seed??s.id??1,hash)
  const [ink,mid,tip]=s.colors,x0=(s.impactX??0)*2,y0=2.73+(s.impactY??0)*2
  const alpha=ctx.globalAlpha*shine*(s.style==='natural'?.76:1)
  const width=s.style==='toon'?1.68:s.style==='stylized'?1.28:1
  const stroke=(color,a,b)=>{ctx.globalAlpha=alpha*min(1,a);ctx.strokeStyle=color;ctx.lineWidth=b*width;ctx.stroke()}
  const ring=(x,y,r)=>{ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,tau)}
  ctx.lineJoin='round';ctx.lineCap='round'
  const frame={ctx,s,t,wx,grid,hash,steady,breaking,raise,duration,phase,hit,force,age,build,fracture,damage,energy,
    low,ink,mid,tip,x0,y0,alpha,stroke,ring,kind:fractureOf(s)}
  if(frame.kind==='cleave'){
    pane(frame,1)
    pane(frame,-1)
  }else pane(frame,0)
  ctx.globalCompositeOperation='lighter'
  drawStrike(frame)
  if(mode!=='absorb'&&frame.kind!=='implode')fragments(frame)
  ctx.restore()
}

function pane(frame,side){
  const {ctx,grid,steady}=frame
  ctx.save()
  splitPane(frame,side)
  clipCells(frame)
  silhouette(ctx,grid)
  ctx.save()
  ctx.clip()
  if(grid.variant===6)ravenLayer(frame)
  else{
    glassLayer(frame)
    if(!steady)movingLines(frame)
  }
  contact(frame)
  if(side)incision(frame)
  ctx.restore()
  ctx.globalCompositeOperation='lighter'
  outline(ctx,grid)
  highlights(frame)
  ctx.restore()
}

function clipCells({ctx,low,build,fracture,x0,y0,hash}){
  if(build<1||fracture>0){
    ctx.beginPath()
    const cell=low?.32:.227,dx=cell*.8661,dy=cell*.5
    for(let i=-13;i<=13;i++)for(let j=-4;j<24;j++){
      const x=(i+.5*(j&1))*2*dx,y=j*cell*1.5,q=hash(313*i+j)
      if(build<1&&.052+.69*max(0,min(1,(y+.21*x)/6.43))+.13*q>build)continue
      if(fracture>0&&.096+.46*min(1,hypot(x-x0,y-y0)*.26)+.37*q<fracture)continue
      ctx.moveTo(x,y-cell);ctx.lineTo(x+dx,y-dy);ctx.lineTo(x+dx,y+dy)
      ctx.lineTo(x,y+cell);ctx.lineTo(x-dx,y+dy);ctx.lineTo(x-dx,y-dy);ctx.closePath()
    }
    ctx.clip()
  }
}

function glassLayer({ctx,s,t,grid,x0,y0,alpha,ink,mid,age,damage,low,hash,stroke,ring}){
  const glass=ctx.createRadialGradient(x0,y0,0,x0,y0,4)
  glass.addColorStop(0,mid);glass.addColorStop(.52,ink);glass.addColorStop(1,mid)
  ctx.globalAlpha=alpha*.35;ctx.fillStyle=glass;ctx.fillRect(-6,-2,12,10)
  ctx.globalCompositeOperation='lighter'
  ctx.beginPath()
  switch(s.finish){
  case 1:
    for(let j=1;j<=11;j++){
      const r=j*.36,spin=sin(t+j)*.31
      ring(x0,y0,r)
      for(let i=0;i<32;i++){
        const a=tau*i/32+spin,b=a+(i%2?.039:0)
        ctx.moveTo(x0+r*cos(a),y0+r*sin(a));ctx.lineTo(x0+(r+.14)*cos(b),y0+(r+.14)*sin(b))
      }
    }
    break
  case 2:
    for(let i=0;i<=36;i++)grid.crossWave[i]=.047*cos((i*.25-4.5)*4-t*3)
    for(let j=-4;j<=23;j++)for(let i=0;i<=36;i++){
      const x=i*.25-4.5,y=j*.31+.12*sin(2*x+t+j*.37)+grid.crossWave[i]
      if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
    }
    break
  case 3:
    for(let i=-21;i<=21;i++)for(const d of [-1,1]){
      const x=i*.62+.09*sin(t*2)
      ctx.moveTo(x,-1);ctx.lineTo(x+8*d,7)
    }
    break
  case 5:
    for(let j=0;j<28;j++)for(let i=0;i<=32;i++){
      const r=.11+.147*i,a=tau*j/28+r*.79+t/2+.11*sin(4*r+t)
      const x=x0+r*cos(a),y=y0+r*sin(a)
      if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
    }
    break
  default:{
    const size=low?.32:.227
    for(let j=-4;j<24;j++)for(let i=-13;i<=13;i++){
      const k=i+j*38,x=(i+.5*(j&1))*size*1.732,y=j*size*1.5
      if(age>.68&&damage>0&&hypot(x-x0,y-y0)<3.6*damage&&hash(k)>.94-.18*damage)continue
      const r=size*(s.finish===4?.98:.89+.07*sin(k))
      ctx.moveTo(x+r*hexX[0],y+r*hexY[0])
      for(let a=1;a<6;a++)ctx.lineTo(x+r*hexX[a],y+r*hexY[a])
      ctx.closePath()
    }
  }}
  stroke(mid,.51,s.finish===4?.013:.018)
}

function movingLines({ctx,s,t,grid,x0,y0,phase,mid,tip,raise,build,stroke}){
  // Scrolling gilding, currents, diamond rails, prismatic sweeps and
  // spiral etching use different local paths, clipped to the rigid glass.
  const [turns,offset]=pulsePattern(s),pass=phase*turns+offset
  const start=pass-floor(pass)
  ctx.beginPath()
  switch(s.finish){
    case 1:
      for(let i=1;i<=12;i++){
        const a=t*(i%2?1:-1)+i*.79,r=.36*i
        ctx.moveTo(x0+r*cos(a),y0+r*sin(a));ctx.arc(x0,y0,r,a,a+.93)
      }
      break
    case 2:
      for(let j=0;j<=60;j++){
        const x=j*.16-4.8
        grid.alongWave[j]=.14*sin(x*2.7+t)
        grid.crossWave[j]=.05*cos(3*x+t*2)
      }
      for(let i=-2;i<5;i++){
        for(let j=0;j<=60;j++){
          const x=j*.16-4.8,y=(i+start)*2+grid.alongWave[j]+grid.crossWave[j]
          if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y)
        }
      }
      break
    case 3:case 4:
      for(let j=-6;j<=6;j++){
        const x=(j+start)*2.71
        if(s.finish===3)for(const d of [-1,1]){ctx.moveTo(x,-1);ctx.lineTo(x+d*8,7)}
        else {ctx.moveTo(x,-1);ctx.lineTo(x+4.73,7)}
      }
      break
    case 5:
      for(const {radius,angle,first} of spiral){
        const a=angle-t,x=x0+radius*cos(a),y=y0+radius*sin(a)
        if(first)ctx.moveTo(x,y);else ctx.lineTo(x,y)
      }
      break
    default:
      for(let j=-1;j<4;j++)for(let i=-13;i<=13;i++){
        const x=i*.39,y=(j+start)*2.8-x*.23+.042*(i%2)
        if(i===-13)ctx.moveTo(x,y);else ctx.lineTo(x,y)
      }
  }
  stroke(mid,.17,.22);stroke(mid,.33,.079);stroke(tip,.64,.017)
  if(raise&&build<1){
    ctx.beginPath();ctx.moveTo(-5,9.3*(build-.12)+1.05);ctx.lineTo(5,9.3*(build-.12)-1.05)
    stroke(mid,.38,.84);stroke(tip,.71,.18)
  }
}

function contact({ctx,s,kind,x0,y0,mid,tip,age,energy,damage,alpha,hash,stroke,ring}){
  if(energy>.01){
    const glow=ctx.createRadialGradient(x0,y0,0,x0,y0,1.52)
    glow.addColorStop(0,tip);glow.addColorStop(.29,mid);glow.addColorStop(1,mid+'00')
    ctx.fillStyle=glow;ctx.globalAlpha=alpha*min(1,energy);ctx.fillRect(x0-2,y0-2,4,4)
    ctx.beginPath()
    if(s.shieldMode==='absorb'||kind==='implode')ring(x0,y0,2.9*(1-smooth(age,0,1.1))*(s.shockRadius??1))
    else{ring(x0,y0,age*6.4);ring(x0,y0,age*4)}
    stroke(mid,energy*.52,.158);stroke(tip,energy,.033)
  }
  if(damage>.001){
    ctx.beginPath()
    for(let i=0;i<13;i++){
      const a=i*tau/13+hash(i)*.24,l=min(age*8,.72+hash(i+92)*3.11)
      ctx.moveTo(x0,y0)
      for(let j=1;j<=11;j++){
        const b=a+(hash(81*i+j)-.5)*.24
        ctx.lineTo(x0+cos(b)*l*j/11,y0+sin(b)*l*j/11)
      }
    }
    stroke(mid,.67*damage,.083);stroke(tip,damage,.027)
  }
}

function highlights({ctx,s,t,grid:{X,Y,variant},mid,tip,steady,fracture,low,hash,stroke,ring}){
  if(variant!==6){stroke(mid,.29,.098);stroke(mid,.76,.045);stroke(tip,.9,.012)}
  if(!steady&&fracture<.82){
    const count=Math.floor((low?24:61)*min(1.7,s.density??1))
    for(let i=0;i<count;i++){
      const k=floor(hash(i+457)*X.length),x=X[k],y=Y[k]
      const f=(.5+.5*cos(t*3+tau*hash(i)+y*2.7))**9
      if(f<.09)continue
      const r=.052+.097*f
      ctx.beginPath();ring(x,y,r*.18);ctx.moveTo(x-r,y);ctx.lineTo(x+r,y)
      ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);stroke(mid,.42*f,.063);stroke(tip,f,.018)
    }
  }
}

function fragments({ctx,s,wx,grid:{X,Y},x0,y0,energy,breaking,hit,tip,low,hash,force,duration,alpha}){
  if(energy>.016||breaking&&hit>0){
    ctx.fillStyle=tip
    const count=Math.floor((low?29:76)*min(1.7,s.density??1)*(s.spall??1)),drift=max(-7,min(7,wx))*.09
    for(let i=0;i<count;i++){
      const k=floor(hash(i+457)*X.length),sx=breaking?X[k]:x0,sy=breaking?Y[k]:y0
      const q=hash(i),v=hash(i+319),a=v*tau
      const b=hit-(breaking?duration*(.079+.029*hypot(sx-x0,sy-y0)+.111*q):.21*q)
      if(b<=0||b>1+v)continue
      const u=b*(1+5*q)*force*(breaking?.63:1)
      const x=sx+sin(a)*u+drift*b*b,y=sy+cos(a)*u-3.57*b*b+(breaking?.74*b:0)
      if(y<.03)continue
      const f=1-smooth(b,.19,1+v),r=breaking?.213:.087,dx=cos(a+b*5)*f*r,dy=sin(a+b*5)*f*r
      ctx.globalAlpha=alpha*f;ctx.beginPath()
      ctx.moveTo(x+dx,y+dy);ctx.lineTo(x-dx+.33*dy,y-dy-.33*dx);ctx.lineTo(x-dx-.33*dy,y-dy+.33*dx);ctx.fill()
    }
  }
}

// Clicks on the barrier set the impact point; a struck barrier breaks or rings.
export const bastionPick={active:()=>true,limit:1.65,flat:nearSurface,
  aim:(s,x,y,uv)=>{
    const breakApart=s.shieldMode==='break'
    return [{impactX:x,impactY:y,impactZ:uv[2],shieldMode:breakApart?'break':s.shieldMode==='absorb'?'absorb':'impact',force:s.force||1,loop:!breakApart,repeat:breakApart?s.repeat:true},.36] as const
  }}
