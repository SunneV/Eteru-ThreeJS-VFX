import {generate,hash,clamp} from './score.js'

const {sin,cos,PI,max,min,pow,abs}=Math,tau=2*PI
// The pulse contour is sampled at fixed angles. Only the phase-dependent
// component and the final radius vary during playback.
const crest=Array.from({length:97},(_,i)=>{
  const angle=tau*i/96
  return {x:cos(angle),y:sin(angle),base:1+.014*sin(angle*13),offset:angle*27}
})
const tips=Array.from({length:4},(_,i)=>.63+.23*hash(i))

function rise(a,b,x){
  const u=clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}
// Keep sampled paths for one visible shot. Rewinding never replays particles.
let cache
function strokes(s){
  const key=[s.id,s.seed,s.lod,s.duration].join('/')
  if(cache?.key===key)return cache.paths
  const paths=[]
  generate(s,spec=>{
    const n=[54,42,33,24][s.lod]||42
    const points=Array.from({length:n+1},(_,i)=>spec.fn(i/n))
    const drops=[]
    for(let i=1;i<n;i+=3){
      const speed=hash(i+spec.key)
      drops.push({i,rate:.81+.38*speed,phase:hash(i*41+spec.key),offset:speed*tau,size:.012+.028*hash(i+41*spec.key)})
    }
    paths.push({...spec,points,n,drops})
  })
  cache={key,paths}
  return paths
}
export function drawConflux(ctx,s,t,wx=0,wz=0){
  const {launch:L,hit:H,wave:W,focus}=s.cine,src=s.sourceMotion,dst=s.reaction
  const p=t/s.duration,[,f]=focus,[a,b,c]=s.colors
  const lit=ctx.globalAlpha*(s.style==='natural'?.78:1),jitter=s.turbulence??1
  const ink=(color,alpha)=>{
    ctx.globalAlpha=clamp(alpha)*lit;ctx.fillStyle=ctx.strokeStyle=color
  }
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.lineCap=ctx.lineJoin='round'
  function glow(x,y,r,color,strength){
    if(strength<.004||r<.001)return
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color)
    gradient.addColorStop(.24,color+'8a')
    gradient.addColorStop(1,color+'00')
    ink(gradient,strength)
    ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  function line(color,w,strength){
    ink(color,strength);ctx.lineWidth=w;ctx.stroke()
  }
  function crystal({x,y,height:h,radius:r,angle,color,opacity,rock=false}){
    if(h<.005||opacity<.005)return
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    if(rock)ctx.globalCompositeOperation='source-over'
    for(let i=0;i<3;i++){
      const left=r*(i/1.5-1),right=left+r/1.5
      ctx.beginPath();ctx.moveTo(left,.04*h);ctx.lineTo(left,h*tips[i]);ctx.lineTo(.11*r,h)
      ctx.lineTo(right,h*tips[i+1]);ctx.lineTo(right,.04*h);ctx.closePath()
      ink(rock?'#292634':color,opacity*(rock?.92:.28+.25*i));ctx.fill()
      line(i===1?color:c,.017,opacity*(rock?.48:.76))
    }
    ctx.restore()
  }
  const charge=rise(0,L,p),burst=rise(H,W+.09,p),u=clamp((p-L)/(H-L))
  for(let i=0;i<2;i++){
    const age=clamp((p-(i?W:H))/.27)
    if(!(age>0&&age<1))continue
    const r=6.1*age*(2-age)
    ctx.beginPath()
    for(const point of crest){
      const d=r*(point.base+.02*sin(point.offset+t*4))
      ctx.lineTo(d*point.x,.19+.23*d*point.y)
    }
    line(i?a:b,.24,(1-age)*.46)
    line(c,.037,(1-age)*.94)
  }
  if(src===1||src===2||src===3||src===6){
    for(let i=0;i<14;i++){
      const d=i*2.4,r=hash(i+42)
      if(src===2)crystal({x:cos(d)*i*.12,y:.07,height:(f+.6)*charge*(1-i*.054),radius:.39+r*.28,angle:-cos(d)*i*.032,color:b,opacity:charge*(1-rise(W,.93,p)),rock:true})
      if(src===1)crystal({x:cos(d)*(1-u*u)*3.1,y:f+4.71*(1-u*u)+1.2,height:1.36+r*.56,radius:.19+.1*r,angle:PI-.24*sin(d),color:a,opacity:charge*(1-burst)})
      if(src===3)crystal({x:cos(d+t*2.6)*(1-u*u)*2,y:f+(4.2*r+.4-f)*(1-u*u),height:.47+.49*r,radius:.13,angle:d+t,color:a,opacity:charge*(1-burst)})
      if(src===6&&i<6)crystal({x:3.21*cos(i*tau/6),y:f+1.82*sin(i*tau/6),height:1.2,radius:.35,angle:i+t*.76,color:i%2?b:a,opacity:charge*(1-rise(H,W+.17,p))})
    }
  }
  for(const path of strokes(s)){
    const {color,width,start,reach,hold,end,key,n,points}=path
    if(p<=start||p>=end)continue
    const lead=clamp((p-start)/(reach-start)),tail=rise(hold,end,p)
    const extent=start>=H-.001?lead*(2-lead):lead*(.38+.62*lead)
    const strength=rise(start,start+.036,p)*(1-tail)
    const dye=s.colors[color],l=min(n,Math.ceil(extent*n))
    ctx.beginPath()
    let lastX=0,lastY=0
    for(let i=0;i<=l;i++){
      const z=min(i/n,extent),[x,y,d]=i===l?path.fn(z):points[i]
      const k=jitter*sin(PI*z)
      lastX=x+wx*k*.016+tail*wx*.031
      lastY=y-.147*d+k*.091*sin(z*21+key-t*4)+.34*tail
      ctx.lineTo(lastX,lastY)
    }
    line(dye,width*1.05,strength*.1)
    line(dye,width*.39,strength*.33)
    line(dye,max(.017,width*.11),strength*.81)
    line(c,max(.007,width*.029),strength*.64)
    glow(lastX,lastY,width*.59,dye,strength*.35)
    // Keep fine spray attached to the same material path during a seek.
    for(const {i,rate,phase,offset,size} of path.drops){
      if(i>=l)break
      const [x,y,z]=points[i],life=(t*rate+phase)%1
      const angle=t*.84+offset,r=(.17+width*.38)*(.37+life*1.52)
      ink(i%2?dye:c,strength*sin(life*PI)*.86)
      ctx.fillRect(x+cos(angle)*r+.032*wx*life,y-.15*z+sin(angle)*r+.31*life*life,size,size)
    }
  }
  if(dst===1||dst===6){
    const opacity=burst*(1-rise(.74,.97,p))
    for(let i=0;i<17;i++){
      const r=hash(i+s.id),m=cos(i*13.7)
      if(dst===1)crystal({x:m,y:.08,height:burst*(2.5+2.55*r),radius:.21+.21*r,angle:-m*1.12,color:a,opacity})
      else if(i<8)crystal({x:0,y:f,height:burst*(1.16+.86*r),radius:.47+.28*r,angle:i*tau/8+t,color:i%2?b:a,opacity})
    }
  }
  const count=Math.floor((s.lod>=2?127:292)*max(.23,s.density??1))
  for(let i=0;i<count;i++){
    const h=hash(i+(s.seed??s.id))
    const age=clamp((p-(i%4?H:W)-.032*h)/.394)
    if(age<=0||age>=1)continue
    const m=hash(i*81+s.id),angle=h*tau
    const radius=age*(3.52+7.82*hash(i+34))
    const x=cos(angle)*radius+wx*.19*age*age
    const y=f+age*(2.72+m*12.7-age*(9+6*m))-.15*(sin(angle)*radius+wz*.19*age*age)
    if(y<.03)continue
    const k=1-rise(.28,1,age)
    if(i%11===1)glow(x,y,.23+.52*age,c,k*(dst===0?.34:.17))
    if(i%9===0)crystal({x,y,height:.14+.26*m,radius:.067,angle:angle+age*7,color:i%2?a:b,opacity:k})
    else{
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.09*cos(angle),y+.092*(m-age))
      line(i%2?a:b,.014+.028*m,k);line(c,.011,k)
    }
  }
  for(const cue of [H,W]){
    const life=clamp((p-cue)/.113)
    if(p<cue||life>=1)continue
    const alpha=(1-life)**2
    glow(0,f,2.4+life,c,.84*alpha)
    glow(0,f,.87,c,alpha)
    ctx.save();ctx.translate(0,f);ctx.rotate(cue===H?.11:-.22);ctx.scale(1,.029)
    glow(0,0,6,c,alpha);ctx.restore()
  }
  if(dst===7){
    const v=rise(H-.19,H+.016,p)*(1-rise(H+.016,W,p))
    if(v>.01){
      ctx.globalCompositeOperation='source-over'
      ctx.beginPath();ctx.arc(0,f,v*1.08,0,tau)
      ink('#060114',1);ctx.fill()
      ctx.globalCompositeOperation='lighter'
      line(b,.17,.41);line(c,.04,.86)
      for(let j=0;j<12;j++){
        const angle=t*1.4+j*2.4
        ctx.beginPath();ctx.arc(0,f,(1.1+.024*j)*v,angle,angle+1.79)
        line(j%2?a:b,.023,.8)
      }
    }
  }
  ctx.restore()
}
