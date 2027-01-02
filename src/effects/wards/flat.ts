import {paintSand} from './sandFlat.js'
import {projectile,stroke} from './flatProjectile.js'
import {struck} from '../../core/wardModes.js'
import {classicHash} from '../classic/period.js'
import {wardTraits} from './catalog.js'
import {surface,finish,tau} from './surface.js'
import {lotus as lotusWard} from './living.js'
import {buildWardSurface,wardSite,wardOf} from './ward.js'

interface InkLayer {
  x?:number
  y?:number
  alpha?:number
  ink?:string
  tint?:string
  flare?:number
  density?:number
}


const {sin,cos,abs,min,max,floor,exp,PI}=Math
const fract=x=>x-floor(x)
const clamp=x=>min(1,max(0,x))
function smooth(x,a,b){
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}

// Two volume shaders have no CPU mesh. Sample the petal profile from
// Aureole and span the turbulent funnel with helical strips instead.
function volume(recipe,lotus){
  const g=surface(recipe)
  if(lotus){
    for(let i=0;i<16;i++)g.panel('silk',10,26,(u,v)=>{
      const inner=+(i>=8),s=2*u-1,w=sin(PI*v)**.72
      const a=i*tau/8+inner*.393+s*(.016+.72*w)+v*.31
      const d=.93+inner*.49+(.55+.97*inner)*v+(1.77-.78*inner)*sin(v*PI*.92)-.33*s*s*w
      const y=.105+(4.64-1.42*inner)*(.97+.05*cos(11*i))*v-.34*s*s*w
      return [d*sin(a),y,d*cos(a)]
    },14,.91)
  }else{
    for(let i=0;i<42;i++){
      const offset=g.random(91+i),length=.13+.33*g.random(i),a=tau*g.random(i+192)
      g.panel('water',2,56,(u,v)=>{
        const h=offset*(1-length)+length*v+.046*(u-.5)*sin(v*PI)
        const d=1.93+.47*h+.36*h*h+.22*exp(-h*17)+.18*sin(a+v*5)
        const az=a+10.5*h+2.7*v
        return [d*sin(az),.05+5.88*h,d*cos(az)]
      },15,.31+.66*g.random(i+261))
    }
  }
  return g.geometry()
}

// Each panel is one contiguous UV grid. Its first indexed triangle gives
// the row stride. Cache the perimeter and one spine instead of issuing
// a canvas fill for each of the thousands of individual triangles.
function patches(geo,site){
  const out=[],index=geo.index.array
  const {position,traits,hub,uv}=geo.attributes
  for(let base=0,k=0;base<position.count;){
    const row=index[k+1]-index[k],w=row-1
    let h=1
    while(base+(h+1)*row<position.count&&uv.getY(base+h*row)<1)h++
    const end=base+(h+1)*row,edge=[],spine=[]
    for(let j=0;j<w;j++)edge.push(base+j)
    for(let i=0;i<h;i++)edge.push(base+i*row+w)
    for(let j=w;j>0;j--)edge.push(end-row+j)
    for(let i=h;i>0;i--)edge.push(base+i*row)
    for(let i=0;i<=h;i++)spine.push(base+i*row+floor(w/2))
    const x=hub.getX(base),y=hub.getY(base),z=hub.getZ(base),key=traits.getZ(base)
    const dx=x-site.x,dy=y-site.y,dz=z-site.z
    const radius=Math.hypot(dx,dy,dz)
    const middle=base+floor(h/2)*row
    const wrapped=w>=4&&h>=4&&abs(position.getX(middle)-position.getX(middle+w))<.01
      &&abs(position.getY(middle)-position.getY(middle+w))<.01
      &&abs(position.getZ(middle)-position.getZ(middle+w))<.01
    if(wrapped)edge.length=2*h+2
    out.push({base,end,row,w,h,edge,spine,x,y,z,key,radius,wrapped,material:traits.getX(base),
      act:traits.getY(base),strength:traits.getW(base),alpha:0,depth:0})
    base=end
    k+=6*w*h
  }
  return out
}

function projection(r,store){
  const id=r.id,seed=r.seed??id,shape=r.wardShape
  const old=store.get('wards')
  if(old&&old.id===id&&old.seed===seed&&old.shape===shape)return old
  const low={...r,lod:3},regular=buildWardSurface(low)
  const lotus=!regular&&wardOf(r)===lotusWard,cyclone=!regular&&!lotus
  const geometry=regular??volume(low,lotus)
  const {position,uv}=geometry.attributes
  const site=regular?wardSite(position):lotus?{x:-.44,y:2.52,z:2.91}:{x:-1.39,y:2.26,z:1.66}
  const cache={id,seed,shape,site,lotus,cyclone,...wardTraits(r),parts:patches(geometry,site),
    X:new Float32Array(position.count),Y:new Float32Array(position.count),P:position.array,uv:uv.array,
    random:Float32Array.from({length:384},(_,i)=>classicHash(seed,1729+i)),
    shift:classicHash(seed,191)*tau,dispose:()=>geometry.dispose()}
  old?.dispose()
  store.set('wards',cache)
  return cache
}

function clock(cache,r,t,wx,wz){
  const mode=r.shieldMode,breaking=mode==='break',still=mode==='still'
  const progress=t/r.duration
  const phase=still?.42:breaking||mode==='raise'?clamp(progress):fract(progress)
  const age=struck(mode)?phase-.36:-1,time=max(0,age)
  const charge=mode==='raise'?smooth(phase,0,r.wardRestore?.43:.24)*(1-smooth(phase,.64,1)):1
  const burst=breaking&&r.wardBreak!=='cleave'&&r.wardBreak!=='implode'
  const closing=mode==='raise'&&r.dismissShield?smooth(phase,.39,.98):0
  const result={closing,phase,turn:phase*tau,cycle:phase*tau+cache.shift,age,time,charge,burst,breaking,
    cleave:breaking&&r.wardBreak==='cleave',implode:breaking&&r.wardBreak==='implode',
    drain:mode==='absorb',bounce:mode==='impact'&&cache.mirror,force:r.force??1,
    shock:exp(-9*time)*sin(time*19),wx:still?0:wx,wz:still?0:wz}
  return result as typeof result & InkLayer
}

// Keep the pitch and focal length fixed. Horizontal rings remain ellipses
// in the orthographic stage, and front facets magnify with their depth.
const centre=2.55
function project(cache,p,f){
  const {P,uv,X,Y,site}=cache
  const {base,end,x,y,z,act,key,radius}=p
  const {time,shock,turn,cycle,charge,burst,implode}=f
  const phase=cycle+tau*key,sway=sin(phase),start=turn-.36*tau
  const angle=act===8?.13*sway+.58*shock:act===13?2.4*(cos(start)-1)
    :act===15?turn*3+tau*key*.18:act===12?2*start:act===2||act===6?-start:start
  const sn=sin(angle),cs=cos(angle)
  const lift=clamp(y*.126+.23*key)
  const build=smooth(charge,max(.04,lift)-.04,min(.86,lift)+.13)
  const sink=burst&&act===19?smooth(time,.03,.41):0
  const sweep=f.drain&&cache.sand?smooth(time,0,.13)*(1-smooth(time,.17,.55)):0
  const split=burst&&act!==19?smooth(time,.04+.071*min(radius,5),.48+.18*key):0
  const pull=implode?smooth(time,.04,.44+.06*key):0
  const spin=pull*(3.74+.87*radius)+split*(key*tau-3)
  const cx=cos(spin)*(1-pull),sx=sin(spin)*(1-pull)
  const push=split*4/max(.32,radius),rise=1-build
  const px=push*(x-site.x)+split*sin(phase),py=push*(y-site.y)+split*(.4-3*split)+1.43*rise
  const pz=push*(z-site.z-.9)+split*cos(phase)-1.4*pull*pull-.46*shock*exp(-.67*radius)
  p.alpha=build*(1-sink)*(1-smooth(pull,.72,.99))*(f.breaking?1-smooth(time+key*.16,.41,.72):1)
  if(p.alpha<.002)return
  let depth=0
  for(let i=base;i<end;i++){
    let a=P[3*i],b=P[3*i+1],c=P[3*i+2]
    const v=uv[i*2+1]
    switch(act){
      case 1:case 2:case 13:
        b=centre+a*sn+(b-centre)*cs
        a=a*cs-(P[3*i+1]-centre)*sn
        break
      case 3:
        c+=.11*sin(b*4.6+cycle*3+key)+.041*sin(a*7+cycle*5)
        a+=.057*sin(b*3-cycle*4)
        break
      case 4:b+=.19*sway;break
      case 5:case 6:case 12:case 15:
        c=a*sn+c*cs
        a=a*cs-P[3*i+2]*sn
        if(act===15){
          const h=b/5.94,wind=h*h*.108
          a+=wind*f.wx+.17*h*sin(h*7.1-cycle*2)
          c+=wind*f.wz+.16*h*cos(h*8.6-cycle*2)
          b+=.08*sin(cycle*3+v*tau)
        }else if(act!==12)b+=.12*sway
        break
      case 7:{
        const n=.087*sway-.17*shock
        a+=x*n;b+=(y-centre)*n;c+=z*n
        break
      }
      case 8:
        c=z+(b-y)*sn+(c-z)*cs
        b=y+(b-y)*cs-(P[3*i+2]-z)*sn
        break
      case 9:
        a+=.091*sin(19*b+cycle*7+key*tau)*sin(v*PI)
        c+=.091*sin(11*b+cycle*7+key*tau)*sin(v*PI)
        break
      case 10:{
        const beat=1+.117*(.5+.5*cos(turn*3-b*.84))**6
        a*=beat;c*=beat
        break
      }
      case 11:
        c+=.16*(1-v)*cos(3*a+cycle*2)
        a+=.16*(1-v)*sin(4*b+cycle)
        break
      case 16:c+=.21*sin(12*Math.hypot(a,b-centre)-cycle*5);break
      case 17:{
        a+=.29*sin(6*v+cycle*2+key*1.6)*(1-v)
        c+=.17*cos(9*v+cycle*3+key)
        b+=.09*sway
        break
      }
      case 18:{
        const dt=max(0,time-.039*radius)
        const brace=sin(dt*27)*exp(-11*dt)
        c-=.41*brace*f.force
        a+=Math.sign(x)*(.11*brace-.23*sweep)
        b+=.043*sin(2*cycle+abs(x)*2.1)*min(1,b*.48)
        break
      }
      case 19:{
        const wave=sin(a*3.1+3*c-2*cycle)+.54*sin(a*3.9-4.1*c+cycle*3)
        b+=sin(uv[i*2]*PI)*sin(v*PI)*(.23*wave+.34*shock)
        b-=(b+.32)*sink
        a*=1+.4*sink
        break
      }
      case 21:{
        const bend=sin(v*7+cycle*2),scale=1+.133*bend-.34*sweep
        a=a*scale+.096*bend*v
        c=.96+(c-.96)*scale
        break
      }
      case 22:{
        const scale=1+.057*sin(3*turn-.51)-.29*sweep
        b=2.61+scale*(a*sn+(b-2.61)*cs)
        a=scale*(a*cs-(P[3*i+1]-2.61)*sn)
        c+=.08*sin(cycle*2+v*PI)
        break
      }
      case 23:{
        a+=v*(.14*sin(4.5*v+cycle*2+6*key)+.12*sin(7*v-cycle*3))
        c+=.08*v*sin(uv[i*2]*7+v*12-turn*7)
        const drag=sweep*v*v*.74
        a+=(site.x-a)*drag;b+=(site.y-b)*drag;c+=(site.z-c)*drag
        break
      }
      case 14:{
        const tilt=v*v*(sway*.36+.19*sin(phase*2)),lean=.058*sin(phase+v*PI)
        const scale=1+tilt*.35-.17*shock*exp(-.24*radius)
        a=scale*a-lean*c;c=scale*c+lean*P[3*i]
        b+=.29*tilt
        break
      }
    }
    if(split||pull){
      const x0=pull?site.x:x,y0=pull?site.y:y
      const dx=a-x0,dy=b-y0
      a=x0+dx*cx-dy*sx+px
      b=y0+dx*sx+dy*cx
      c+=(site.z-c)*pull
    }else if(cache.sand)b*=build
    else b+=py
    c+=pz
    if(f.closing){
      a*=1-f.closing
      b=centre+(b-centre)*(1-f.closing)
      c*=1-f.closing
    }
    const d=.982*c-.12*a+.146*(b-centre)
    const perspective=13.1/max(4,13.1-d)
    X[i]=(.993*a+.12*c)*perspective
    Y[i]=centre+(.989*(b-centre)-.145*c+.0175*a)*perspective
    depth+=d
  }
  p.depth=depth/(end-base)
}

function trace(ctx,X,Y,path){
  ctx.beginPath()
  ctx.moveTo(X[path[0]],Y[path[0]])
  for(let i=1;i<path.length;i++)ctx.lineTo(X[path[i]],Y[path[i]])
}


// For a closed shell, both UV edges are the same meridian. Find the
// outermost projected samples on each ring, preserving the open base.
function shellEdge({X},{base,row,w,h,edge}){
  for(let y=0;y<=h;y++){
    const start=base+y*row
    let left=start,right=start
    for(let i=start+1;i<=start+w;i++){
      if(X[i]<X[left])left=i
      if(X[i]>X[right])right=i
    }
    edge[y]=left
    edge[2*h+1-y]=right
  }
}

function paint(ctx,cache,p,f){
  const {X,Y}=cache
  const {edge,spine,material:m,strength,depth,key,base,row,h,w}=p
  if(p.alpha<.002)return
  const {ink,tint,flare,cycle}=f
  const pulse=(.5+.5*cos(tau*key-cycle*2))**5
  const glow=(.5+.5*cos(cycle+depth*1.21+key*tau))**2
  const tube=p.wrapped&&w<=8
  const alpha=f.alpha*p.alpha*strength*max(.26,min(1,.77+.13*depth))*(tube?1.67:1)
  const flash=f.age<0?0:exp(-abs(p.radius-12*f.time)*2)*(1-smooth(f.time,.27,.54))
  const fill=m===finish.stained?(key<.36?ink:key<.7?tint:flare)
    :m===finish.shade||m===finish.fire||m===finish.bone||pulse<.18?ink:tint
  if(p.wrapped)shellEdge(cache,p)
  if(cache.sand)return paintSand(ctx,cache,p,f,flash)
  if(m!==finish.storm){
    trace(ctx,X,Y,edge)
    ctx.closePath()
    ctx.fillStyle=fill
    ctx.globalAlpha=clamp(alpha*(.24+.19*glow+.23*flash))
    ctx.fill()
    stroke(ctx,tint,alpha*(.6+.31*glow+.46*flash),m===finish.metal||p.wrapped?.037:.026)
    if(pulse>.08||flash>.05)stroke(ctx,flare,alpha*(pulse+.67*flash),.014)
  }
  if(tube){
    ctx.beginPath()
    for(let i=1;i<h;i++){
      const left=edge[i],right=edge[edge.length-i-1]
      const x=X[left]*.77+X[right]*.23,y=Y[left]*.77+Y[right]*.23
      if(i===1)ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
    }
    stroke(ctx,flare,alpha*(.43+.4*pulse),.041)
  }
  if(m===finish.storm||m===finish.silk||m===finish.bone||m===finish.fire||p.act===15){
    trace(ctx,X,Y,spine)
    if(m===finish.storm)stroke(ctx,tint,alpha*.5,.135)
    stroke(ctx,flare,alpha*(.35+.63*pulse),m===finish.storm?.042:.016)
  }
  if(h<3&&w<10)return
  const step=fract(f.phase*2+key)
  const k=base+floor(step*h)*row
  ctx.beginPath()
  if(m===finish.ice||m===finish.stained){
    ctx.moveTo(X[base],Y[base]);ctx.lineTo(X[p.end-1],Y[p.end-1])
    ctx.moveTo(X[base+w],Y[base+w]);ctx.lineTo(X[p.end-row],Y[p.end-row])
  }
  if(m===finish.rune&&w>10){
    for(let i=0;i<w;i+=2){
      const j=base+i
      ctx.moveTo(X[j],Y[j]);ctx.lineTo(X[j+h*row],Y[j+h*row])
    }
  }
  if(h>2){
    ctx.moveTo(X[k],Y[k])
    for(let i=k+1;i<=k+w;i++)ctx.lineTo(X[i],Y[i])
  }
  stroke(ctx,flare,alpha*(.26+.54*glow)*sin(step*PI),.021)
}

function drawPanels(ctx,cache,f,side){
  ctx.save()
  const {x,y,time,alpha,tint,flare}=f
  if(side){
    const slide=smooth(time,.037,.57),d=2.83*side*slide
    ctx.translate(x+.64*d,y+.768375*d-2.2*slide*slide)
    ctx.rotate(.68*slide*side)
    ctx.translate(-x,-y)
    ctx.beginPath()
    ctx.moveTo(x-12,y+10);ctx.lineTo(x+12,y-10)
    ctx.lineTo(x+12+10*side,y-10+12*side)
    ctx.lineTo(x-12+10*side,y+10+12*side)
    ctx.closePath()
    ctx.clip()
  }
  for(const p of cache.parts)paint(ctx,cache,p,f)
  if(side){
    const l=min(3.4,time*54),hot=(1-smooth(time,.12,.43))*alpha
    ctx.beginPath()
    ctx.moveTo(x-.768375*l,y+.64*l);ctx.lineTo(x+.768375*l,y-.64*l)
    stroke(ctx,tint,hot*.47,.21)
    stroke(ctx,flare,hot,.065)
  }
  ctx.restore()
}


function sparks(ctx,cache,f){
  const {x,y,time,alpha,force,tint,flare}=f
  const {random,shift}=cache
  const count=f.density
  for(let style=0;style<3;style++){
    ctx.beginPath()
    for(let i=style;i<count;i+=3){
      const u=random[i*3],k=random[i*3+1],v=random[i*3+2],a=u*tau+shift
      const dt=time-v*.046
      if(dt<=0||dt>.28+.32*u)continue
      const inward=f.drain||f.implode
      const steps=inward?7:2
      for(let j=0;j<=steps;j++){
        const life=max(0,dt-j/steps*(inward?.105:.022+.042*k))
        const dist=inward?(.81+3.41*k)*(1-smooth(life,0,.43)):(1-exp(-5*life))*(.94+k*4)
        const az=inward?a+life*10:a
        let dx=cos(az)*dist,dy=sin(az)*dist
        if(f.cleave){
          const along=(u-.5)*6.8*smooth(life,0,.093),travel=(u>.5?1:-1)*dist*.83
          dx=.768375*along+.64*travel
          dy=-.64*along+.768375*travel
        }else if(!inward)dy+=life*(1.9-10*life)
        if(j)ctx.lineTo(x+dx,y+dy)
        else ctx.moveTo(x+dx,y+dy)
      }
    }
    stroke(ctx,style?tint:flare,alpha*force*(1-smooth(time,.09,.55))*.82,.013+style*.011)
  }
}

function impact(ctx,cache,f){
  projectile(ctx,cache,f)
  const {x,y,age,time,alpha,tint,flare,force}=f
  if(age<0||time>.6)return
  sparks(ctx,cache,f)
  const energy=alpha*force*(f.cleave?.39:1)
  const radius=f.implode?abs(time-.39)*9:f.drain?3.5*(1-smooth(time,0,.39)):13*time
  const light=energy*(1-smooth(time,.05,.38))
  ctx.beginPath()
  ctx.arc(x,y,radius+.03,0,tau)
  stroke(ctx,tint,light*.4,.162)
  stroke(ctx,flare,light,.034)
  const hot=energy*(exp(-17*time)+(f.implode?exp(-abs(time-.39)*21):0))
  const glow=ctx.createRadialGradient(x,y,0,x,y,1.56)
  glow.addColorStop(0,flare);glow.addColorStop(.31,tint);glow.addColorStop(1,tint+'00')
  ctx.globalAlpha=clamp(hot)
  ctx.fillStyle=glow
  ctx.fillRect(x-1.6,y-1.6,3.2,3.2)
}

function ambient(ctx,{random,shift,rain,cyclone},f){
  const energy=f.alpha*f.charge*(f.breaking?1-smooth(f.time,.14,.46):1)
  if(energy<.002)return
  ctx.beginPath()
  for(let i=0;i<f.density;i++){
    const u=random[3*i],k=random[3*i+1],v=random[3*i+2]
    const h=fract(f.phase+k),angle=u*tau+shift+f.turn*(cyclone?3:v>.5?1:-1)
    const r=cyclone?1.93+.47*h+.36*h*h:2+.83*u
    const x=rain?2.4*cos(angle)*(.34+.68*h):r*sin(angle)
    const y=rain?5.24-5*h:.19+4.96*h
    const size=(.016+.056*v)*sin(h*PI)
    ctx.moveTo(x,y)
    ctx.lineTo(x+(cyclone?.18*cos(angle):0),y+size*(rain?3:1))
  }
  stroke(ctx,f.flare,energy*.57,.034)
}

export function drawWard(ctx,r,t,wx=0,wz=0,kit){
  const cache=projection(r,kit?.state??new Map())
  const f=clock(cache,r,t,wx,wz)
  if(f.charge<=.001)return
  const {x,y,z}=cache.site
  const perspective=13.1/(13.1-(.982*z-.12*x+.146*(y-centre)))
  f.x=(.993*x+.12*z)*perspective
  f.y=centre+(.989*(y-centre)-.145*z+.0175*x)*perspective
  f.alpha=ctx.globalAlpha*(r.style==='natural'?.82:1)
  f.ink=r.colors[0];f.tint=r.colors[1];f.flare=r.colors[2]
  f.density=floor((r.lod>=2||r.quality==='eco'?42:76)*min(1.6,r.density??1))
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  if(cache.sand)f.force*=cache.damp
  if(cache.lotus&&r.size>1.16)ctx.scale(1.055/r.size,1.055/r.size)
  for(const part of cache.parts)project(cache,part,f)
  if(f.cleave&&f.age>0){
    drawPanels(ctx,cache,f,-1)
    drawPanels(ctx,cache,f,1)
  }else drawPanels(ctx,cache,f,0)
  if(!cache.sand)ambient(ctx,cache,f)
  if(struck(r.shieldMode)&&f.force)impact(ctx,cache,f)
  ctx.restore()
}
