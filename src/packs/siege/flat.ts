import {score,smooth,clamp} from './score.js'

const {PI,sin,cos,sqrt,exp,abs,floor,max,min}=Math,tau=PI*2
const cache=new Map()
const project=([x,y,z])=>[x-.08*z,y-.153*z]

function plan(variant){
  const cached=cache.get(variant)
  if(cached)return cached
  const {nodes,paths,hits,cine}=score(variant)
  const mounts=nodes.map(({kind,o,r,tilt,mode})=>{
    const impacts=hits.filter(h=>Math.hypot(h.o[0]-o[0],h.o[1]-o[1],h.o[2]-o[2])<(kind==='wall'?2.36:.73))
    const end=mode&&impacts.length?impacts.at(-1).at:cine.hit+.122
    return {kind,origin:project(o),r,tilt,mode,end}
  })
  const result={mounts,paths,hits,cine}
  if(Number.isInteger(variant)&&variant>=0&&variant<40)cache.set(variant,result)
  return result
}

const longTrails=new Set(['arc','beam','vortex'])
const airborne=new Set(['shard','bolt','lance'])
// The 2D preview reads the same flight records as the 3D emitters. It
// approximates depth by projecting the ground, trails and impact points.
export function drawSiege(ctx,s,t,wx=0,wz=0){
  const {paths,mounts,hits,cine}=plan(s.variant)
  const [ink,mid,tip]=s.colors,f=t/s.duration,factor=ctx.globalAlpha
  const hash=n=>{const q=sin(n*31.618+(s.seed??s.id)*.033)*8921.207;return q-floor(q)}
  const detail=s.lod<2?1:.56
  const nDots=min(1.6,s.density??1)*detail
  const alpha=a=>{ctx.globalAlpha=clamp(a)*factor}
  const stroke=(color,width,a=1)=>{ctx.lineWidth=width;ctx.strokeStyle=color;alpha(a);ctx.stroke()}
  const fill=(color,a=1)=>{ctx.fillStyle=color;alpha(a);ctx.fill()}
  const arc=(x,y,radius,start=0,end=tau)=>{ctx.beginPath();ctx.arc(x,y,radius,start,end)}
  const dot=(x,y,radius,color,opacity)=>{arc(x,y,radius);fill(color,opacity)}
  const glow=(x,y,radius,color,opacity)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,radius)
    g.addColorStop(0,color);g.addColorStop(.24,color+'85');g.addColorStop(.57,color+'21');g.addColorStop(1,color+'00')
    alpha(opacity);ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,2*radius,2*radius)
  }
  const link=(x,y,endX,endY)=>{ctx.moveTo(x,y);ctx.lineTo(endX,endY)}
  const poly=(x,y,radius,sides,angle)=>{
    ctx.beginPath()
    for(let i=0;i<sides;i++)ctx.lineTo(x+radius*cos(angle+i*tau/sides),y+radius*sin(angle+i*tau/sides))
    ctx.closePath()
  }
  const flash=(x,y,radius,color,opacity)=>{
    glow(x,y,radius*1.98,color,opacity*.84);glow(x,y,radius*.54,tip,opacity)
    ctx.beginPath()
    link(x-radius,y,x+radius,y);link(x,y-radius*.64,x,y+radius*.64)
    stroke(tip,.022,opacity*.66)
    dot(x,y,radius*.123,'#ffffff',opacity)
  }
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  const brush={ctx,ink,mid,tip,hash,nDots,detail,stroke,fill,arc,dot,glow,link,poly,flash}
  const frame={s,t,f,wx,wz,cine}
  drawMounts(brush,frame,mounts)
  drawPaths(brush,frame,paths)
  drawImpacts(brush,frame,hits)
  ctx.restore()
}

function drawMounts(brush,{s,t,f},mounts){
  const {ctx,ink,mid,tip,hash,nDots,stroke,fill,arc,dot,glow,link,poly,flash}=brush
  for(const [i,{kind,origin,r,tilt,mode,end}] of mounts.entries()){
    const [x,y]=origin,q0=.014+i*.009
    const life=smooth(f,q0,q0+.081)*(1-smooth(f,end,end+.155))
    if(life<.001)continue
    ctx.save()
    ctx.translate(x,y)
    if(kind==='cannon'){
      ctx.rotate(tilt)
      for(let j=0;j<8;j++){
        const w=r*(.84+.23*sin(j*.7)),h=r*.76*cos(t*2.7+j*tau/8)
        ctx.beginPath()
        ctx.moveTo(-w,h);ctx.lineTo(-w*.27,h+.08);ctx.lineTo(w*.67,h);ctx.lineTo(-w*.64,h-.08);ctx.closePath()
        fill('#795335',life*.79);stroke(tip,.014,life*.81)
      }
    }
    const skew=kind==='cannon'?.43:cos(tilt)
    ctx.scale(r*skew,kind==='mine'?r*.27:r)
    const wall=kind==='wall',c=wall?'#5adfff':mid
    ctx.globalCompositeOperation='source-over'
    dot(0,0,.98,ink,life*.48)
    ctx.globalCompositeOperation='lighter'
    glow(0,0,1.43,c,life*(wall?.28:.67))
    arc(0,0,1);stroke(c,.069,.57*life);stroke(tip,.012,life)
    for(let j=0;j<4;j++){
      const a=j*PI*.5+(wall?0:t*.61)
      arc(0,0,.892,a,a+1.33);stroke(c,.042,life)
    }
    ctx.beginPath()
    for(let j=0;j<60;j++){
      const a=j*tau/60+(wall?0:-.33*t),q=j%5===0?.8:.91
      link(.986*cos(a),.986*sin(a),q*cos(a),q*sin(a))
    }
    stroke(tip,.017,life*.81)
    if(wall){
      const size=.092,step=size*sqrt(3)
      for(let u=-6;u<=6;u++)for(let v=-7;v<=7;v++){
        const px=step*(u+(v&1)*.5),py=1.5*size*v
        if(px*px+py*py>.715)continue
        const lag=max(0,f-end)*s.duration
        const hot=.52+.47*sin(11*py-t*3+px*4)
        const fade=mode?1-smooth(lag,(px*px+py*py)*.31,(px*px+py*py)*.31+.084):1
        poly(px,py,size,6,PI*.5)
        stroke(c,.009,life*fade*hot)
        fill(c,.23*hot*fade*life)
      }
    }else{
      const well=kind==='well'
      for(let j=0;j<3;j++){
        poly(0,0,.72,j===0?6:3,-.6*t+j*PI/3)
        stroke(tip,.022,life*.7)
        arc(0,0,.332+j*.174);stroke(c,.04,life*.79)
      }
      if(well){
        ctx.globalCompositeOperation='source-over'
        dot(0,0,.41,'#060612',life)
        ctx.globalCompositeOperation='lighter'
        arc(0,0,.434);stroke(tip,.036,life)
      }else flash(0,0,.4,c,life)
      for(let j=0;j<9;j++){
        const a=t*.66+j*tau/9
        poly(cos(a),sin(a),.115,4,a);fill('#c49453',life);stroke(tip,.016,life)
      }
    }
    for(let j=0;j<36*nDots;j++){
      const a=j*2.39+t*.51,q=(hash(i*151+j)+t*.34)%1,rad=1.16+.63*(1-q)
      dot(cos(a)*rad,sin(a)*rad,.018,tip,life*sin(q*PI))
    }
    ctx.restore()
  }
}

function drawPaths(brush,{s,t,f,wx,wz},paths){
  const {ctx,mid,tip,hash,nDots,detail,stroke,fill,dot,link,flash}=brush
  const point=[0,0],centerline=new Float64Array(39*2)
  const linkTrace=(s.variant>=15&&s.variant<20)||(s.variant>=25&&s.variant<30)
  for(const [i,line] of paths.entries()){
    const {a,b,from,to,kind,arc:height,bank,curl,width}=line
    const local=(f-from)/(to-from)
    const alive=linkTrace?1-smooth(f,.71,.81):1-smooth(local,1,1.47)
    if(alive<=0||local<0)continue
    const u=clamp(local)
    function at(q){
      const e=4*q*(1-q),th=tau*(q*curl+.195*i)
      const z=a[2]+(b[2]-a[2])*q+e*(bank+.63*abs(curl)*cos(th)+.013*wz)
      point[0]=a[0]+(b[0]-a[0])*q+e*.011*wx-.08*z
      point[1]=a[1]+(b[1]-a[1])*q+e*(height+sin(th)*.63*abs(curl))-.153*z
      return point
    }
    const [x,y]=at(u)
    const base=linkTrace?0:max(0,local-(longTrails.has(kind)?1.5:.55))
    for(let j=0;j<=38;j++){
      const [px,py]=at(base+(u-base)*j/38)
      centerline[j*2]=px;centerline[j*2+1]=py
    }
    for(let k=0;k<(detail===1?5:3);k++){
      ctx.beginPath()
      for(let j=0;j<=38;j++){
        const q=base+(u-base)*j/38
        const px=centerline[j*2],py=centerline[j*2+1]
        const jitter=kind==='arc'?hash(floor(t*21)*73+j+k)*.34-.17:0
        const d=4*q*(1-q)*(k?.12+.037*k:0),phi=8*q+k*1.61-4*t
        ctx.lineTo(px+d*.73*cos(phi),py+d*sin(phi)+jitter*sin(PI*q))
      }
      if(k===0){stroke(mid,.29*width,alive*.18);stroke(mid,.116*width,alive*.67);stroke(tip,.035*width,alive)}
      else stroke(k%2?mid:tip,.017*width,alive*.78)
    }
    for(let j=0;j<58*nDots;j++){
      const q=hash(j*32+i),life=(local-q)*(to-from)*s.duration
      if(life<0||life>.56)continue
      const [px,py]=at(q)
      dot(px+.051*wx*life+life*sin(j*17),py+life*cos(j*17),.019+.019*hash(j),tip,(1-life/.56)*alive)
    }
    if(airborne.has(kind)){
      const [xx,yy]=at(u-.007)
      ctx.save()
      ctx.translate(x,y);ctx.rotate(Math.atan2(y-yy,x-xx));ctx.scale(width,width)
      ctx.beginPath();link(0,0,-.92,.133)
      ctx.lineTo(-.77,0);ctx.lineTo(-.92,-.13);ctx.closePath()
      fill(mid,alive*.61);stroke(tip,.021,alive)
      ctx.beginPath();link(-1.63,0,0,0);link(-1.2,.19,-.87,0);link(-1.2,-.19,-.87,0);stroke(tip,.034,alive)
      ctx.restore()
    }
    flash(x,y,width*.47,mid,alive)
  }
}

function drawImpacts(brush,{s,t,wx,cine},hits){
  const {ctx,mid,tip,hash,nDots,stroke,arc,link,flash}=brush
  for(const [i,{at,o,power}] of hits.entries()){
    const age=t-at*s.duration
    if(age<0||age>2.42)continue
    const [x,y]=project(o),main=power>1
    ctx.save();ctx.translate(x,y)
    const life=(1-smooth(age,.19,1.37))
    for(let k=0;k<3;k++){
      const rad=power*(.48+2.17*sqrt(age))*(1-k*.13)
      arc(0,0,rad);stroke(mid,.091,life*.21);stroke(tip,.02,life*.66)
    }
    for(let j=0;j<(main?278:81)*nDots;j++){
      const a=hash(j+61*i)*tau,z=hash(i+j*353)
      const u=clamp(age/(.43+z*1.26)),rad=power*(.96+3.1*hash(j+37))*(1-exp(-age*3.4))
      const px=rad*cos(a)+wx*.062*u*u,py=rad*(o[1]<.37?abs(sin(a)):sin(a))-2.3*u*u
      if(py+y<.03||u>=1)continue
      ctx.beginPath();link(px,py,px-.27*(1-u)*cos(a),py-.27*(1-u)*sin(a))
      stroke(j%3===0?mid:tip,.018+.022*z,1-u)
    }
    if(main){
      const wave=t-cine.wave*s.duration
      if(wave>0){
        ctx.save();ctx.scale(1,.23);arc(0,0,.6+5.25*sqrt(wave))
        stroke(mid,.29,1-smooth(wave,.13,.98));stroke(tip,.057,1-smooth(wave,.11,.73))
        ctx.restore()
      }
    }
    flash(0,0,.61+power*1.21,mid,exp(-age*4.8))
    ctx.restore()
  }
}
