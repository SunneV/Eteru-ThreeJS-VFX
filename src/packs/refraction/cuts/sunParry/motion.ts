// The steel is rigid. Each key is [time, guard xyz, yaw in the plane,
// pitch out of it, roll about the blade]. Angles stay unwrapped.
// The right-handed take is mirrored in the shader for the opposite seed.
const {sin,cos,min,max,exp,round}=Math
const unit=x=>min(1,max(0,x))
const ramp=x=>unit(x)**2*(3-2*unit(x))

export const clash=1.15,counter=2.19,release=1.35,disarm=2.225
export const pinch=[0,2.38,0],target=[0,2.55,.14]
export const samplesPerSecond=200

function swing(keys,incoming,outgoing?){
  const stops=keys.map((p,i)=>{
    const a=keys[max(0,i-1)],b=keys[min(i+1,keys.length-1)]
    if(!i&&incoming)return incoming
    if(i===keys.length-1&&outgoing)return outgoing
    return p.slice(1).map((_,j)=>(b[j+1]-a[j+1])/(b[0]-a[0]))
  })
  return t=>{
    let i=0
    while(i<keys.length-2&&t>keys[i+1][0])i++
    const a=keys[i],b=keys[i+1],d=b[0]-a[0],x=unit((t-a[0])/d)
    const s=ramp(x)
    return stops[i].map((v,j)=>a[j+1]*(1-s)+b[j+1]*s+d*x*(1-x)*((1-x)*v-x*stops[i+1][j]))
  }
}

// On both contacts the high ridges of the two blades meet at the same
// world position. While locked they slide down towards the defender's hilt.
function grip([x,y,z]:readonly number[],red,d,a){
  return [x-d*sin(a),y-d*cos(a),z+(red?-.057:.057),a,0,0]
}

export function bite(t,out=[0,0,0]){
  const x=unit((t-clash)/(release-clash))
  const wave=sin(x*14)*exp(-x*3)*x*(1-x)*4
  const thrust=.71*(1-(1-x)**3)+.29*ramp(x)
  out[0]=pinch[0]-.55*thrust
  out[1]=pinch[1]-.46*thrust+.094*wave
  out[2]=pinch[2]-.19*thrust
  return out
}

function locked(t,red,layout){
  const x=unit((t-clash)/(release-clash)),k=1-(1-x)**2
  const shake=.08*exp(-3*x)*sin(20*x)*(1-x)
  const angle=red?(-1.17-.067*layout-.35*k+shake):(.72+.047*layout-.25*k-shake)
  return grip(bite(t),red,red?1.32+.41*k:1.28-.61*k,angle)
}

const lost=(red,layout)=>grip(target,red,red?1.58:2.98,red?-.644-.037*layout:1.798+.033*layout)

function exchange(red,{layout,path}){
  const brace=locked(clash,red,layout),escape=locked(release,red,layout)
  const end=lost(red,layout),wide=path-1
  const rush=red?swing([
    [0,6.85,3.8,-1.7,-1.79,-.31,1.3],
    [.36,3.38,1.93,-1.16,-.48,-.41,.03],
    [.68,2.38,1.59,-.89,.88+wide,-.21,.95],
    [.91,2.67,1.54,-.65,.39,-.43,.56],
    [1.052,2.29,1.69,-.38,-.17,-.56,.21],
    [1.102,1.84,1.81,-.19,-.61,-.46,.08],
    [clash,...brace]],null,[-9.5,-.4,2.66,-10.,10.4,-1.05]):
    swing([
      [0,-6.79,1.28,1.74,1.12,.34,1.4],
      [.31,-3.22,1.48,.61,1.55,-.26,.53],
      [.65,-2.02,1.51,.91,-.61+wide,.18,-.51],
      [.91,-1.95,1.24,.52,-.43,.12,.43],
      [1.052,-1.61,1.24,.41,-.09,.21,.21],
      [1.102,-1.39,1.28,.27,.176,.16,.15],
      [clash,...brace]],null,[12.3,2.71,-4.43,12.4,-3.74,-2.1])
  const recovery=red?swing([
    [release,...escape],
    [1.57,2.11,1.96,-1.21,.19,-.37,.78],
    [1.81,2.39,1.47,-1.27,.42+wide,-.33,.68],
    [2,1.97,1.31,-.59,.05,-.21,.37],
    [2.12,1.64,1.32,-.32,-.18,-.19,.18],
    [counter,...end]],[6.7,1.12,-4.2,6.8,-.81,2.6],[-8.23,.8,4.23,-7.11,3.54,-2.91]):
    swing([
      [release,...escape],
      [1.61,-1.92,1.6,1.51,-1.24,.23,1.21],
      [1.83,-2.11,1.78,1.37,-1.03+wide,.12,-.67],
      [1.955,-2.83,1.54,1.01,-.51,-.14,-.38],
      [2.043,-3.09,2.52,.68,.39,-.07,-.15],
      [2.135,-3.11,2.89,.54,1.126,-.17,-.19],
      [counter,...end]],[-3.4,-1.24,4.7,-2.18,1.46,3.2],[8.6,4.35,-4.1,10.97,3.84,2.72])
  return t=>{
    if(t<clash)return rush(t)
    if(t<=release)return locked(t,red,layout)
    if(t<counter)return recovery(t)
    return end
  }
}

// Inertial centre measured from the crossguard, mass normalised to one.
// A planar tumble is sufficient here. The sword travels away in depth
// while rotating around the axis normal to its broad face.
const centre=.54,inertia=1.18
const hull=[[0,3.12],[-.17,2.54],[.17,2.54],[-.88,.45],[.88,.45],[-.84,.22],[.84,.22],
  [-.17,-.98],[.17,-.98],[0,-1.13]]

function thrown({path,layout,size}){
  let [x,y,z,a]=lost(true,layout)
  x+=centre*sin(a)
  y+=centre*cos(a)
  let vx=4.83+.24*(path-1),vy=4.98+.23*(size-1),vz=-2.2*path,spin=8.88+.61*(path-1)
  const impacts=[]
  function move(t,h){
    if(!impacts.length)vx*=exp(-1.51*h)
    vy-=9.81*h
    x+=h*vx;y+=h*vy;z+=h*vz;a+=h*spin
    const s=sin(a),c=cos(a)
    for(const [across,up] of hull){
      const ry=c*(up-centre)-s*across
      if(y+ry>.032)continue
      const rx=c*across+s*(up-centre),speed=vy-rx*spin
      y=.032-ry
      if(speed>=0)continue
      // An off-centre strike exchanges angular and linear momentum. At
      // low speed the steel settles instead of bouncing on the last pixel.
      const impulse=-speed*(speed<-.63?1.41:1)/(1+rx*rx/inertia)
      vy+=impulse
      spin-=rx*impulse/inertia
      const slip=(vx+ry*spin)/(1+ry*ry/inertia)
      const brake=min(.12*impulse,max(-.12*impulse,slip))
      vx-=brake
      spin-=brake*ry/inertia
      vz*=max(.09,1-.197*impulse)
      if(speed<-1.49&&(!impacts.length||t-impacts.at(-1)[3]>.079))impacts.push([x+rx,.032,z,t])
    }
  }
  return {impacts,advance(t){
    const h=1/(samplesPerSecond*4)
    for(let i=3;i>=0;i--)move(t-i*h,h)
    return [x-centre*sin(a),y-centre*cos(a),z,a,0,0]
  }}
}

function followThrough(own){
  return swing([
    [disarm,...lost(false,own.layout)],
    [2.41,-1.72,2.61,.79,2.465,-.51,.83],
    [2.57,-1.37,2.84,.85,2.646,-.63,1.66],
    [2.79,-1.28,2.34,.93,2.09,-.43,2.34],
    [3.13,-1.31,1.47,.74,.92,.28,2.94],
    [3.53,-1.62,1.71,.19,.41,.19,3.47],
    [4.62,-2.36,1.47,-.28,-.35,-.11,4.27]
  ],[8.1,-.38,1.84,4.11,-.26,2.7])
}

// One immutable table per seed. The edge, its wake and every impact can
// now be sampled in either direction without storing any playback history.
export function bout(own,duration){
  const count=round(duration*samplesPerSecond)+1
  const data=new Float32Array(count*4*4)
  const fall=thrown(own),follow=followThrough(own)
  const blue=exchange(false,own),red=exchange(true,own)
  function write(row,i,[x,y,z,a,p,r]){
    data.set([x,y,z,a],(count*row+i)*4)
    data.set([p,r,0,0],(count*(row+1)+i)*4)
  }
  for(let i=0;i<count;i++){
    const t=i/samplesPerSecond
    write(0,i,t<=disarm?blue(t):follow(t))
    write(2,i,t<=disarm?red(t):fall.advance(t))
  }
  return {data,count,impacts:fall.impacts}
}
