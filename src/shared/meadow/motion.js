export const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
export const mix=(a,b,x)=>a+(b-a)*x
export const smooth=(a,b,t)=>{
  const x=clamp((t-a)/(b-a))
  return x*x*(3-2*x)
}
export const bell=x=>Math.exp(-x*x)

// Cubic Hermite with a monotonic slope limiter. At an extremum the velocity
// is zero, while a pass through a key carries momentum into the next span.
export function route(keys){
  const n=keys.length,channels=keys[0].length-1
  const slopes=keys.map((row,i)=>row.map((v,k)=>{
    if(!i||i===n-1)return 0
    const a=keys[i-1],b=keys[i+1]
    const before=(v-a[k])/(row[0]-a[0]),after=(b[k]-v)/(b[0]-row[0])
    return before*after>0?2*before*after/(before+after):0
  }))
  return function sample(t,out){
    let i=0
    while(i<n-2&&t>keys[i+1][0])i++
    const a=keys[i],b=keys[i+1],span=b[0]-a[0],x=clamp((t-a[0])/span)
    for(let k=1;k<=channels;k++){
      const tangent=(1-x)*slopes[i][k]-x*slopes[i+1][k]
      out[k-1]=mix(a[k],b[k],x*x*(3-2*x))+span*x*(1-x)*tangent
    }
  }
}

export const hz=240
export function joint(value=0){
  let speed=0
  return {
    kick(impulse){speed+=impulse},
    step(goal,stiffness,damping,mass=1){
      speed+=((goal-value)*stiffness-speed*damping)/(mass*hz)
      value+=speed/hz
      return value
    }
  }
}

// Simulate only on construction. Scrubbing samples the same two immutable
// states regardless of frame time, playback direction or LOD.
export function track(seconds,initial,advance){
  const keys=Object.keys(initial),last=Math.round(seconds*hz),stride=keys.length
  const values=new Float32Array((last+1)*stride),state={...initial}
  for(let i=0;i<=last;i++){
    advance(i/hz,state)
    for(let j=0;j<stride;j++)values[stride*i+j]=state[keys[j]]
  }
  return (time,out)=>{
    const at=clamp(time*hz,0,last),index=Math.min(last-1,Math.floor(at)),p=index*stride
    for(let j=0;j<stride;j++)out[keys[j]]=mix(values[p+j],values[p+stride+j],at-index)
    return out
  }
}

// A full stride alternates two tripods. The small overlap between swings
// leaves all six feet planted as weight transfers from one side to the other.
export function stepPhase(walk,row,sign){
  const first=(row%2===0)===(sign<0)
  const offset=first?.055:.555
  return smooth(offset,offset+.39,walk-Math.floor(walk))
}
