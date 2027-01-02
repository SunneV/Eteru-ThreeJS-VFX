// Canvas uses the same normalized clock and tip positions as the WebGL rails.
// Evaluate the head and wakes from the playhead so backwards seeks are exact.
const {sin,cos,min,max,abs,PI}=Math
function ramp(x,a,b){
  const u=min(1,max(0,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
export function stroke(ctx,color,opacity,width){
  ctx.strokeStyle=color
  ctx.globalAlpha=max(0,min(1,opacity))
  ctx.lineWidth=width
  ctx.stroke()
}

export function projectile(ctx,cache,f){
  const {age,time,breaking,bounce,x,y,alpha,force,flare,turn}=f
  const {cast,cyclone,shift}=cache
  const pass=breaking||bounce
  const opacity=alpha*force*ramp(age,-.35,-.21)*(1-ramp(age,pass?.18:.001,pass?.34:.069))
  if(opacity<.002)return
  const head=min(0,age)*37+(pass?23*time:0)
  const crescent=cast==='crescent',bolt=cast==='lightning'
  const color=bolt?'#58a7ff':cast==='shard'?'#65bcff':'#ff791f'
  const bow=1.28+.17*sin(turn*5+shift)
  function vertex(q,arm,offset,first){
    let ax=.82,ay=-.12,extra=0
    if(f.cleave){ax=.768375;ay=-.64}
    if(bounce&&q>0){
      ax=cyclone?sin(q*.47)*2.07/q:-.84
      ay=cyclone?.36:.46
    }
    if(bolt){
      if(q<0){ax=.77;ay=-.59}
      else if(bounce){ax=.54;ay=.79}
      const wobble=sin(9*q+turn*17)+.54*sin(q*24-turn*11)
      extra=min(1,abs(q)*1.6)*(.158*wobble+offset*sin(q*1.7+shift))
    }
    const distance=q-(crescent?.77*arm*arm:0)
    const side=crescent?bow*arm*cos(.44*sin(q*.91+shift)):bolt?extra:offset
    const px=x+ax*distance-ay*side,py=y+ay*distance+ax*side
    if(first)ctx.moveTo(px,py)
    else ctx.lineTo(px,py)
  }
  function glow(gain,width){
    stroke(ctx,color,opacity*gain*.62,width*2.7)
    stroke(ctx,flare,opacity*gain,width)
  }
  const tails=crescent?[-1,1]:bolt?[0,-.52,.46]:[0]
  for(const line of tails)for(let i=0;i<9;i++){
    ctx.beginPath()
    const steps=bolt?8:4
    for(let j=0;j<=steps;j++)vertex(head-(i+j/steps)*5.7/9,line,line,j===0)
    glow((1-i/9)*(bolt&&line?.45:1),bolt?.049:crescent?.063:.082)
  }
  if(crescent){
    ctx.beginPath()
    for(let j=0;j<=26;j++)vertex(head,j/13-1,0,j===0)
    glow(1,.123)
  }else if(cast==='comet'||cast==='shard'){
    const comet=cast==='comet'
    for(let n=0;n<6;n++){
      ctx.beginPath()
      for(let j=0;j<=14;j++){
        const u=j/14
        const radius=comet?.42*sin(u*PI):.28*(1-abs(u-.63)*1.54)
        vertex(head-(comet?1.07:1.75)*u,0,radius*cos(n*PI/3+turn*6+shift),j===0)
      }
      glow(.68,.056)
    }
  }
}
