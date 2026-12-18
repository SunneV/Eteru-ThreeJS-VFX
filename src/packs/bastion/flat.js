import {point,patches} from './surfaces.js'

// Only the current surface is retained. The rest coordinates and projection
// buffers are reused when playing, scrubbing or changing the finish.
let cache
const splitVariants=new Set([39])
const openEndVariants=new Set([16])
const wrapVariants=new Set([0,3,4,5,13,16,17,19,25,27,29,31,33,34,35,36])
function surface(v,low){
  if(cache?.id===v&&cache.low===low)return cache
  const n=patches[v],step=(low?.64:1)/Math.sqrt(n)
  const w=Math.max(4,Math.ceil(v===35?8:v===33?21:40*step))
  const h=Math.max(4,Math.ceil((openEndVariants.has(v)?24:13)*step+3))
  const stride=(w+1)*(h+1),p=new Float32Array(stride*n*3)
  for(let i=0,k=0;i<n;i++)for(let y=0;y<=h;y++)for(let x=0;x<=w;x++,k+=3)
    p.set(point(v,x/w,y/h,i),k)
  return cache={id:v,low,n,w,h,stride,p,X:new Float32Array(p.length/3),Y:new Float32Array(p.length/3),side:new Int8Array(p.length/3)}
}

export function nearSurface(s,x,y){
  if(cache?.id!==s.variant)return
  const {p,X,Y}=cache
  let nearest=.62**2,pick
  for(let i=0;i<X.length;i++){
    const d=(X[i]-x)**2+(Y[i]-y)**2
    if(d>=nearest)continue
    nearest=d
    pick=[p[3*i]/2,(p[3*i+1]-2.73)/2]
  }
  return pick
}
export function drawBarrier(ctx,s,t,wx=0,wz=0){
  ctx.save()
  const {sin,cos,exp,PI,min,max,hypot,floor}=Math,tau=2*PI
  const smooth=(x,a,b)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
  const hash=i=>{const f=sin(i*81.13+(s.seed??s.id??1)*.79)*5281.37;return f-floor(f)}
  const v=s.variant,mode=s.shieldMode||'still',steady=mode==='still',breaking=mode==='break'
  const impact=mode==='impact',raise=mode==='raise',duration=s.duration||6
  const phase=impact||mode==='powered'?(t/duration)%1:min(1,t/duration)
  const hit=steady||mode==='powered'||raise?1.6:impact||breaking?(phase-.36)*duration:-1
  const force=steady||mode==='powered'||raise?0:s.force??1,age=max(0,hit)
  const build=raise?smooth(phase,0,.24)*(1-smooth(phase,.8,1)):1
  const fracture=breaking?smooth(phase,.39,.77):0
  t=steady?0:phase*tau
  const shine=breaking?1-smooth(phase,.78,1):1
  const damage=steady||mode==='powered'||raise?s.damage:impact||breaking?max(breaking?.82:.13,s.damage??0)*smooth(phase,.36,.52)*(impact?1-smooth(phase,.72,.98):1):0
  const energy=hit>=0?force*exp(-1.67*age):0
  if(shine<=.001){ctx.restore();return}
  const low=s.lod>=2
  const {n,w,h,stride,p,X,Y,side}=surface(v,low),row=w+1
  const [ink,mid,tip]=s.colors,x0=(s.impactX??0)*2,y0=2.73+(s.impactY??0)*2
  const alpha=ctx.globalAlpha*shine*(s.style==='natural'?.76:1)
  const width=s.style==='toon'?1.68:s.style==='stylized'?1.28:1
  const stroke=(color,a,b)=>{ctx.globalAlpha=alpha*min(1,a);ctx.strokeStyle=color;ctx.lineWidth=b*width;ctx.stroke()}
  const ring=(x,y,r)=>{ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,tau)}
  const edge=(a,b)=>{ctx.moveTo(X[a],Y[a]);ctx.lineTo(X[b],Y[b])}
  ctx.lineJoin='round';ctx.lineCap='round'
  // Clip assembly and release at the cell level. The surface and silhouette
  // are always projected from their unmodified rest coordinates.
  ctx.save()
  if(build<1||fracture>0){
    ctx.beginPath()
    const cell=low?.32:.227,dx=cell*.8661,dy=cell*.5
    for(let i=-13;i<=13;i++)for(let j=-4;j<24;j++){
      const x=(i+.5*(j&1))*2*dx,y=j*cell*1.5,q=hash(313*i+j)
      const delay=.052+.69*max(0,min(1,(y+.21*x)/6.43))+.13*q
      const tear=.096+.46*min(1,hypot(x-x0,y-y0)*.26)+.37*q
      if(delay>build||tear<fracture)continue
      ctx.moveTo(x,y-cell);ctx.lineTo(x+dx,y-dy);ctx.lineTo(x+dx,y+dy)
      ctx.lineTo(x,y+cell);ctx.lineTo(x-dx,y+dy);ctx.lineTo(x-dx,y-dy);ctx.closePath()
    }
    ctx.clip()
  }
  // Orthographic tilt reveals the depth of horizontal and cylindrical shields.
  ctx.beginPath()
  for(let i=0;i<n;i++){
    const split=splitVariants.has(v)&&(steady||mode==='powered')?(.21+hash(i)*.32)*damage*damage:0
    for(let j=0,k=i*stride;j<=h;j++)for(let l=0;l<=w;l++,k++){
      const x=p[k*3],y=p[k*3+1],z=p[k*3+2],dx=x-x0,dy=y-y0
      const depth=z+(splitVariants.has(v)&&(steady||mode==='powered')?sin(i*53)*damage:0)
      X[k]=x+.095*depth+x*split
      Y[k]=y-.159*depth+(y-2.73)*split
      if(!j||!l)continue
      // Match the winding of front and rear facets. Their union forms the
      // stencil, preserving holes in cages, toroids and fractured shields.
      const m=k-row-1,r=k-row,q=k-1
      side[k]=(X[r]-X[m])*(Y[q]-Y[m])>(X[q]-X[m])*(Y[r]-Y[m])?1:-1
    }
    // Merge consecutive facets that face the same way. This keeps the clip
    // path short even on surfaces with many overlapping patches.
    for(let j=1;j<=h;j++){
      const end=i*stride+j*row+w
      for(let k=end-w;k<end;){
        const begin=k,sign=side[++k]
        while(k<end&&side[k+1]===sign)k++
        const a=sign>0?begin:k,b=sign>0?k:begin
        ctx.moveTo(X[a-row],Y[a-row])
        for(let l=a+sign;l!==b+sign;l+=sign)ctx.lineTo(X[l-row],Y[l-row])
        for(let l=b;l!==a-sign;l-=sign)ctx.lineTo(X[l],Y[l])
        ctx.closePath()
      }
    }
  }
  ctx.save()
  ctx.clip()
  const glass=ctx.createRadialGradient(x0,y0,0,x0,y0,4)
  glass.addColorStop(0,mid);glass.addColorStop(.52,ink);glass.addColorStop(1,mid)
  ctx.globalAlpha=alpha*.35;ctx.fillStyle=glass;ctx.fillRect(-6,-2,12,10)
  ctx.globalCompositeOperation='lighter'
  ctx.beginPath()
  switch(s.finish){
  case 1:
    for(let j=1;j<=11;j++){
      const r=j*.36
      ring(x0,y0,r)
      for(let i=0;i<32;i++){
        const a=tau*i/32+sin(t+j)*.31,b=a+(i%2?.039:0)
        ctx.moveTo(x0+r*cos(a),y0+r*sin(a));ctx.lineTo(x0+(r+.14)*cos(b),y0+(r+.14)*sin(b))
      }
    }
    break
  case 2:
    for(let j=-4;j<=23;j++)for(let i=0;i<=36;i++){
      const x=i*.25-4.5,y=j*.31+.12*sin(2*x+t+j*.37)+.047*cos(x*4-t*3)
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
      if(hypot(x-x0,y-y0)<3.6*damage&&hash(k)>.94-.18*damage&&age>.68)continue
      for(let a=0;a<6;a++){
        const u=(a+.5)*PI/3,r=size*(s.finish===4?.98:.89+.07*sin(k))
        if(!a)ctx.moveTo(x+r*cos(u),y+r*sin(u));else ctx.lineTo(x+r*cos(u),y+r*sin(u))
      }
      ctx.closePath()
    }
  }}
  stroke(mid,.51,s.finish===4?.013:.018)
  if(!steady){
    // Scrolling gilding, currents, diamond rails, prismatic sweeps and
    // spiral etching use different local paths, clipped to the rigid glass.
    const start=phase*2-floor(phase*2)
    ctx.beginPath()
    switch(s.finish){
      case 1:
        for(let i=1;i<=12;i++){
          const a=t*(i%2?1:-1)+i*.79,r=.36*i
          ctx.moveTo(x0+r*cos(a),y0+r*sin(a));ctx.arc(x0,y0,r,a,a+.93)
        }
        break
      case 2:
        for(let i=-2;i<5;i++){
          for(let j=0;j<=60;j++){
            const x=j*.16-4.8,y=(i+start)*2+.14*sin(x*2.7+t)+.05*cos(3*x+t*2)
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
        for(let i=0;i<5;i++)for(let j=0;j<=49;j++){
          const r=.1+j*.088,a=i*tau/5+r*.91-t
          if(!j)ctx.moveTo(x0+r*cos(a),y0+r*sin(a));else ctx.lineTo(x0+r*cos(a),y0+r*sin(a))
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
  if(energy>.01){
    const glow=ctx.createRadialGradient(x0,y0,0,x0,y0,1.52)
    glow.addColorStop(0,tip);glow.addColorStop(.29,mid);glow.addColorStop(1,mid+'00')
    ctx.fillStyle=glow;ctx.globalAlpha=alpha*min(1,energy);ctx.fillRect(x0-2,y0-2,4,4)
    ctx.beginPath();ring(x0,y0,age*6.4);ring(x0,y0,age*4)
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
  ctx.restore()
  // Extract both the patch boundaries and the projected silhouette.
  ctx.globalCompositeOperation='lighter'
  ctx.beginPath()
  const wrap=wrapVariants.has(v),closedEnd=!openEndVariants.has(v)
  for(let i=0;i<n;i++)for(let j=1;j<=h;j++)for(let l=1;l<=w;l++){
    const k=i*stride+j*row+l
    if(l===1?!wrap||side[k]!==side[k+w-1]:side[k]!==side[k-1])edge(k-1,k-row-1)
    if(j===1?closedEnd:side[k]!==side[k-row])edge(k-row,k-row-1)
    if(l===w&&!wrap)edge(k,k-row)
    if(j===h&&closedEnd)edge(k,k-1)
  }
  stroke(mid,.29,.098);stroke(mid,.76,.045);stroke(tip,.9,.012)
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
  ctx.restore()
  ctx.globalCompositeOperation='lighter'
  if(energy>.016||breaking&&hit>0){
    ctx.fillStyle=tip
    const count=Math.floor((low?29:76)*min(1.7,s.density??1))
    for(let i=0;i<count;i++){
      const k=floor(hash(i+457)*X.length),sx=breaking?X[k]:x0,sy=breaking?Y[k]:y0
      const q=hash(i),v=hash(i+319),a=v*tau
      const b=hit-(breaking?duration*(.079+.029*hypot(sx-x0,sy-y0)+.111*q):.21*q)
      if(b<=0||b>1+v)continue
      const u=b*(1+5*q)*force*(breaking?.63:1)
      const x=sx+sin(a)*u+max(-7,min(7,wx))*.09*b*b,y=sy+cos(a)*u-3.57*b*b+(breaking?.74*b:0)
      if(y<.03)continue
      const f=1-smooth(b,.19,1+v),r=breaking?.213:.087,dx=cos(a+b*5)*f*r,dy=sin(a+b*5)*f*r
      ctx.globalAlpha=alpha*f;ctx.beginPath()
      ctx.moveTo(x+dx,y+dy);ctx.lineTo(x-dx+.33*dy,y-dy-.33*dx);ctx.lineTo(x-dx-.33*dy,y-dy+.33*dx);ctx.fill()
    }
  }
  ctx.restore()
}
// Clicks on the barrier set the impact point; a struck barrier breaks or rings.
export const bastionPick={active:()=>true,limit:1.65,flat:nearSurface,
  aim:(s,x,y,uv)=>{
    const breakApart=s.shieldMode==='break'
    return [{impactX:x,impactY:y,impactZ:uv[2],shieldMode:breakApart?'break':'impact',force:s.force||1,loop:!breakApart,repeat:breakApart?s.repeat:true},.36]
  }}
