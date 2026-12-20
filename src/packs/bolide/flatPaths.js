const {PI,sin,cos,floor,min,exp}=Math
const TAU=2*PI
let last

// The material and branching pattern belong to a seed. Keep just one
// preview's worth and bound the sample cache independently of density.
export function debrisPattern(seed){
  if(last&&last.seed===seed)return last
  const samples=[]
  function rand(i){
    const fixed=Number.isInteger(i)&&i>=0&&i<2048
    if(fixed&&samples[i]!==undefined)return samples[i]
    const n=sin(i*173.14+seed*.097)*9845.216
    const value=n-floor(n)
    if(fixed)samples[i]=value
    return value
  }
  return last={seed,rand,head:[],tail:[],arc:new Float64Array(2*23*2)}
}

// The two animated bolts only differ in their offsets. A volley of stones
// shares these samples through its entire 18 Hz discharge frame.
export function discharge({ctx,cache,t,line,ink,gold,white},x0,y0,x1,y1,strength){
  const frame=floor(t*18),{arc,rand}=cache
  if(frame!==cache.frame){
    for(let i=0,k=0;i<2;i++)for(let j=1;j<=23;j++){
      const f=j/23,energy=sin(PI*f)
      arc[k++]=energy*(rand(j+.3*i+frame)-.5)*.24
      arc[k++]=energy*(.17*sin(f*16+frame)+.36*(rand(j+.7*i+frame)-.5)+.22*i)
    }
    cache.frame=frame
  }
  ctx.save();ctx.globalCompositeOperation='lighter'
  for(let i=0,k=0;i<2;i++){
    ctx.beginPath();ctx.moveTo(x0,y0)
    for(let j=1;j<=23;j++){
      const f=j/23
      ctx.lineTo(x0+(x1-x0)*f+arc[k++],y0+(y1-y0)*f+arc[k++])
    }
    line(ink,.211,.27*strength)
    line(gold,.087,.41*strength)
    line(white,.021,.9*strength)
  }
  ctx.restore()
}

// Every body uses a prefix of the same streamlines in its local frame.
export function streamlines(frame,count){
  const {ctx,t,hot,wx,line,rand,ink,gold,white}=frame
  const points=frame.cache.trails??=new Float64Array(64*19*2)
  for(let i=0;i<count;i++){
    const n=rand(i+45),q=rand(i+324)
    const intensity=(.061+.84*hot)*(.32+.68*n)
    const start=i*38
    if(i>=frame.computed){
      const a=2.4*i+1.6*t,side=cos(a),length=(.62+hot*10.4)*(.47+.77*q)
      for(let j=0,k=start;j<=18;j++){
        const f=j/18
        points[k++]=(.75+.46*n)*side*(1.+f*(n*1.52-.82))+.085*sin(a+8*f-7*t)*f+f*f*wx*.032
        points[k++]=-.36+length*f
      }
      frame.computed=i+1
    }
    ctx.beginPath()
    for(let k=start;k<start+38;k+=2)ctx.lineTo(points[k],points[k+1])
    line(ink,.132+.19*q,.15*intensity)
    line(gold,.017+.024*q,.44*intensity)
    if(n>.66)line(white,.008,.79*intensity)
  }
}

const outline=Array.from({length:88},(_,i)=>{
  const angle=TAU*i/88
  return {angle,x:cos(angle),y:sin(angle),roughness:.64*sin(14*angle)}
})

export function contour(ctx,spin,school){
  ctx.beginPath()
  for(const {angle,x,y,roughness} of outline){
    const k=angle+spin
    const radius=school===3?.978:1.+.037*sin(7*k)+.042*sin(11*k+.76)+.032*sin(21*k+roughness)
    ctx.lineTo(x*radius,y*radius)
  }
  ctx.closePath()
}

function fractureRays(rand){
  const rays=[]
  for(let i=0;i<43;i++){
    const a=i*2.3999,points=new Float64Array(14)
    for(let j=0;j<=6;j++){
      const q=a+rand(i*6+j)*.11
      points[2*j]=cos(q);points[2*j+1]=sin(q)
    }
    rays.push({limit:1.24+2.7*rand(i+19),points})
  }
  return rays
}

export function fractures({ctx,cache,line,gold},age,reach){
  const rays=cache.rays??=fractureRays(cache.rand),alpha=exp(-age*.91)
  for(const {limit,points} of rays){
    const d=min(reach,limit)
    ctx.beginPath()
    for(let j=0;j<=6;j++)ctx.lineTo(d*j/6*points[j*2],.2*d*j/6*points[j*2+1])
    line(gold,.019,alpha)
  }
}

// The crust rotates as a single canvas transform. Its pigment is fixed,
// and the same animated fissures are visible on every fragment.
function pigment(rand,count){
  const specks=[]
  for(let i=0;i<count;i++){
    const tilt=i*2.3999,rr=rand(i+29),radius=.085+.16*rand(i+74)
    const style={color:i%2?'#8a7881':'#100c11',strength:.16+.38*rand(i+26),tilt}
    specks.push({x:rr*cos(tilt),y:rr*sin(tilt),radius,height:radius*(.47+.48*rand(i+16)),style})
  }
  return specks
}

function fissures({cache,t,hot,rand},count){
  const paths=cache.paths??=new Float64Array(21*17)
  for(let i=0,k=0;i<count;i++){
    const x=rand(i+86)*1.64-.82,y=rand(i+117)*1.71-.86,theta=i*2.4,r=.24+.54*rand(i+72)
    paths[k++]=x;paths[k++]=y
    for(let j=0;j<7;j++){
      const a=theta+.3*sin(7*i+j+t*.51)
      paths[k++]=x+r*j/6*cos(a);paths[k++]=y+r*j/6*sin(a)
    }
    paths[k++]=(.52+.46*sin(i*3.1+t*2.9)+hot)*.74
  }
  return paths
}

export function crust(frame){
  const {ctx,cache,detail,rand,oval,line,ink,gold,white}=frame
  const size=detail?214:94,count=detail?21:13
  if(!cache.specks||cache.specks.length<size)cache.specks=pigment(rand,size)
  for(let i=0;i<size;i++){
    const {x,y,radius,height,style}=cache.specks[i]
    oval(x,y,radius,height,style)
  }
  ctx.globalCompositeOperation='lighter'
  const paths=frame.paths??=fissures(frame,count)
  for(let i=0,k=0;i<count;i++){
    ctx.beginPath();ctx.moveTo(paths[k++],paths[k++])
    for(let j=0;j<7;j++)ctx.lineTo(paths[k++],paths[k++])
    const intensity=paths[k++]
    line(ink,.15,.38*intensity)
    line(gold,.05,.79*intensity)
    line(white,.011,intensity)
  }
}
