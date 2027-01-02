import {positionAt,hasTarget,guided,blades,flightCurve,flightProgress} from './plan.js'
import {volleyBody} from './catalog.js'
import {fade} from './flatBrush.js'
import {missile,isFletched} from './flatMissile.js'

const {sin,cos,PI,max,min,sqrt,abs}=Math,tau=PI*2

function gate({ctx,t,glow,ring,ink,stroke,dark,hot},x,y,r,a){
  if(a<.01)return
  glow(x,y,r*1.5,a*.68)
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ink(dark,a*.88);ctx.fill()
  ring(x,y,r,{width:.065,strength:a});ring(x,y,r,{width:.019,strength:a,color:hot})
  ring(x,y,r*.76,{width:.024,strength:a,color:hot});ring(x,y,r*1.11,{width:.012,strength:a})
  ctx.beginPath()
  for(let k=0;k<36;k++){
    const angle=k*tau/36+t*.83,px=cos(angle)*r,py=sin(angle)*r
    const l=k%3?1.02:1.16
    ctx.moveTo(x+.86*px,y+.86*py);ctx.lineTo(x+l*px,y+l*py)
  }
  stroke(hot,.026,a*.81)
}

export function formation(frame,paths){
  const {s,t,v,wx,wz,wind,chaos,steps,detail,toon,glow,ring,hot,ribbon,impact}=frame
  const n=paths.length,pattern=s.pattern||'line'
  const guide=guided(s),guarded=hasTarget(s)
  const unit=max(.515,1.12-.41*sqrt((n-1)/9)),sword=blades(s)
  const body=volleyBody(s),drawSword=sword&&body.native
  const curve=flightCurve(s),trailWidth=drawSword||isFletched(body)?.1:.19
  const second=detail&&!toon&&n<=16
  const samples=second?new Float64Array((steps+1)*2):null
  const scratch=[],tangent=[]
  for(const path of paths){
    const {i,base:span,delay,passes}=path
    const dt=(t-delay)/span,load=t/span-.009*i
    if(dt>=1||(!sword&&dt<0))continue
    const bias=n===1?0:2*i/(n-1)-1,ang=i*tau/n+.16*v
    const row=i>=5?1:0,cols=row?n-5:min(5,n),off=i-5*row-.5*(cols-1)
    const source=off*min(1.71,6.42/max(1,cols-1))
    const crown=(n>5?3.88-row*1.83:3.31)-.42*(off/max(1,.5*(cols-1)))**2
    // The leading edge continues along the incoming tangent when a
    // previous shot has already removed this part of the shield.
    const progress=h=>flightProgress(passes?h:min(h,1),s,curve)
    const target=sword&&!guide?({fan:2.73*bias-.83,line:-.41+1.36*bias,helix:-1.32,rain:source-1.47,swarm:.34*bias,orbit:-2.24*bias}[pattern]??0):0
    const lift=.88+.16*(v%5)
    function point(u,out=scratch){
      if(guide)return positionAt(path,u,wx,wz,chaos,out)
      const c=4*u*(1-u)
      let x,y
      if(sword){
        const a=ang+u*tau*1.4
        x=source+(target-source)*u-c*(.54+.19*cos(ang))
        y=crown*(1-u)+u*(pattern==='helix'?.19:.29+.57*abs(sin(ang)))+c*.26
        if(pattern==='helix'){x+=cos(a)*c*.54;y+=sin(a)*c*.54}
        if(pattern==='swarm'||pattern==='orbit')x+=cos(a)*c*.48
      }else switch(pattern){
        case 'fan':x=-3.17+(6.18-.21*abs(bias))*u;y=1.77+lift*c+(1.46*u+.26)*bias;break
        case 'line':x=-3.21+6.29*u;y=1.84-1.45*u+lift*c+bias*(.97-.48*u);break
        case 'helix':x=-3.13+6.24*u;y=1.87+.64*c+sin(ang+u*tau*(1.15+.16*(v%4)))*(.6+.49*c);break
        case 'rain':x=2.94*bias-1.42*(1-u)+.67*c;y=5.38*(1-u)+.19+.26*c;break
        case 'swarm':x=-3.01+5.94*u+.45*sin((ang+u*5.7)*1.63)*c;y=2.36-.97*u+.7*c+sin(ang+u*5.7)*(1-u)*1.62;break
        default:{
          const a=ang-2.95*fade(0,.61,u),r=1.81*(1-fade(.22,1,u))
          x=cos(a)*r-.75+3.23*fade(.13,1,u);y=2.42-1.58*fade(.16,1,u)+sin(a)*r
        }
      }
      x+=wind*((.014+.007*(v%3))*u*u+.029*c)
      out[0]=max(-3.92,min(3.92,x))
      out[1]=y+chaos*.071*sin(8.7*u+i*13+v)*c
      return out
    }
    const flight=(dt-.184)/.515,u=progress(flight),[x,y]=point(u)
    const life=(sword?fade(.013,.16,load):fade(.016,.14,dt))*(1-(passes?fade(.84,.95,dt):fade(.699,.756,dt)))
    const charge=fade(0,.158,dt)*(1-fade(.18,.263,dt))
    if(sword){
      const open=fade(0,.118,load)*(1-fade(.192,.416,dt))
      gate(frame,guide?path.p0[0]:source,guide?path.p0[1]:crown,unit*.85*open,open)
    }else if(charge>0){
      const [px,py]=point(0)
      glow(px,py,unit*1.26,charge);ring(px,py,unit*(.94-charge*.48),{width:.032,strength:charge,color:hot})
    }
    if(flight>0&&flight<1.53&&(!passes||dt<.95)){
      const lo=max(0,flight-.53),hi=passes?flight:min(1,flight)
      const a=fade(0,.12,flight)*(1-(passes?fade(.84,.95,dt):fade(.97,1.52,flight)))
      // The narrow secondary wake follows the same ballistic spine.
      // Capture it before applying lightning jitter or the second offset.
      const offset=.23*chaos*sin(t*4.5+i)
      const past=(h,index)=>{
        const p=point(progress(lo+(hi-lo)*h))
        const rise=(1-h)**2
        p[0]+=wind*.076*rise;p[1]+=offset*rise
        if(second){samples[2*index]=p[0];samples[2*index+1]=p[1]}
        return p
      }
      ribbon(past,unit*trailWidth,a,{crackle:v===10||v===11})
      if(second)ribbon((h,index)=>{
        scratch[0]=samples[2*index]
        scratch[1]=samples[2*index+1]+.17*sin(h*PI)*sin(t*5+h*11+ang)
        return scratch
      },.036,a*.76)
    }
    if(life>0){
      const a=point(max(0,u-.006)),b=point(passes?u+.006:min(1,u+.006),tangent)
      missile(frame,{x,y,theta:Math.atan2(b[1]-a[1],b[0]-a[0]),size:unit*sqrt(life),
        strength:life,sword:drawSword,contact:guide?fade(.15,.83,u):0,body})
    }
    if(dt>=.699&&!passes){
      const h=(dt-.699)/.301
      impact(x,y,h,unit,{seed:i*29,dx:guarded?-.73:0})
      if(detail&&guarded){
        const rad=unit*(1-Math.exp(-4.6*h))
        ring(x-.2*rad,y,1.98*rad,{width:.043,strength:(1.-fade(.12,.72,h))*.46,color:hot,aspect:1.12})
      }
    }
  }
}
