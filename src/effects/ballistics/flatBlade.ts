import {playBlade} from '../collections/bladeScore.js'
import {clamp,smooth} from './flatBrush.js'

const {sin,cos,PI,max,floor}=Math,tau=PI*2
const mirroredCuts=new Set([1,4,7,9])
const doubleCuts=new Set([5,7,8])
const scales=[1,.94,1.065,1.02,.92,1,.98,.89,1.05,1.1]
const stretches=[1,1.07,.95,.91,1.03,1.08,.96,1.03,.96,1.01]
const center=[0,2.14,0]
let previous

function quad(a,b,c){
  return (u,out)=>{
    for(let i=0;i<3;i++)out[i]=a[i]*(1-u)**2+2*u*(1-u)*b[i]+u*u*c[i]
    return out
  }
}

// Capture the same contact score as the 3D renderer, in authored order.
// The score depends on the cut and seed, never on the current playhead.
function sequence(variant,sample){
  if(previous?.variant===variant&&previous.sample===sample)return previous.actions
  const actions=[],accent=variant%10
  let cursor=0
  const random=(from,to)=>from+(to-from)*sample(++cursor)
  function trace(start,duration,width,path,{role=0,decay=.32}={}){
    actions.push({type:'trace',start,duration,width,path,role,decay})
  }
  function cut(start,duration,width,path,hero?){
    trace(start,duration,width,path,{decay:(hero?.43:.34)+(accent===9?.089:0)})
  }
  function hit(at,point=center,power=1,axis=[0,0]){
    actions.push({type:'hit',at,point,power,axis})
  }
  function charge(point,from,to,size){
    actions.push({type:'charge',point,from,to,size})
  }
  function slash(at,duration,{extent,rise,depth,width=.23,curve=.49}){
    cut(at,duration,width,f=>[extent*(2*f-1),2.21+rise*(2*f-1)+curve*sin(PI*f),depth+1.15*sin(PI*f)])
  }
  function round(at,duration,{angle,finish,height,rise,radius,width}){
    cut(at,duration,width,f=>{
      const a=angle+(finish-angle)*f
      return [radius*sin(a),height+rise*f+.31*cos(a),radius*.62*cos(a)]
    })
  }
  const swing=(at=.12,power=1)=>cut(at,.22,.38*power,
    quad([-1.83,4.46,-.84],[2.28,4.19,.76],[0,.09,.08]),true)
  const lunge=(at,y,size=1,side=1)=>cut(at,.134,.18*size,
    quad([-2.8*side,y,-1.31],[.05,y+.18,.0],[2.51*side,y+.09,1.08]))
  function shower(at,p=center,n=12){
    for(let i=0;i<n;i++){
      const a=tau*(sample(++cursor)+i)/n,r=1.46+1.75*sample(++cursor)
      const dx=cos(a)*r,dy=sin(a)*r,h=random(-1.25,1.25)
      trace(at+.041*sample(++cursor),random(.075,.143),random(.013,.062),
        u=>[p[0]+dx*u,p[1]+dy*u,p[2]+h*u],{role:2,decay:.212})
    }
  }
  const leap=(at,duration,height,phase)=>cut(at,duration,.226,f=>{
    const a=f*tau*1.83+phase,radius=1.09+sin(f*PI)*.91
    return [radius*cos(a),.25+height*f,radius*.79*sin(a)]
  })
  const crescent=(at,radius,polarity,x,thick,tilt=0)=>cut(at,.15,thick,f=>{
    const angle=(f-.5)*PI*1.23
    return [x+polarity*radius*(cos(angle)-.41)+tilt*sin(angle),2.44+radius*sin(angle),.45-.77*cos(angle)]
  },true)
  playBlade(floor(variant/10),{hit,cut,charge,trace,shower,quad,round,swing,slash,lunge,crescent,leap})
  previous={variant,sample,actions}
  return actions
}

function trail(frame,action){
  const {start,duration,width,path,role,decay}=action
  const {clock,wind,chaos,t,project,accent,ribbon,glow,steps,electric,double}=frame
  const f=clock-start
  if(f<=0||f>duration+decay)return
  const x0=clamp((f-decay)/duration),x1=clamp(f/duration),point=[]
  const edge=u=>{
    const k=x0+(x1-x0)*u,age=(f-k*duration)/decay
    project(path(k,point),point)
    point[0]+=.129*wind*age**2
    point[1]+=.08*age*chaos*sin(9*k+t*4)
    return point
  }
  const strength=smooth(f/.03)*(1-smooth((f-duration)/decay))
  ribbon(edge,width,strength,{blade:true,crackle:electric,count:role===2?6:steps})
  if(role===2)return
  if(double)ribbon(u=>{
    const p=edge(u)
    p[0]-=.11
    p[1]+=1.23*width*(accent===7?sin(u*tau*3):1)
    return p
  },width*(accent===8?.84:.28),strength*.68,{blade:true})
  if(f<=duration){
    const [x,y]=edge(1)
    glow(x,y,width*2.65,strength)
  }
}

export function cuts(frame){
  const {v,real,clock,sample,glow,ring,hot,impact}=frame
  const accent=v%10,mirror=mirroredCuts.has(accent)?-1:1
  const scale=scales[accent]*(real?.91:1),stretch=stretches[accent]
  function project(p,out){
    out[0]=p[0]*mirror*scale
    out[1]=max(.035,p[1]*stretch-(p[2]||0)*.09)
    return out
  }
  frame.project=project
  frame.accent=accent
  frame.double=doubleCuts.has(accent)
  frame.electric=accent===6||accent===1&&v>=160
  const projected=[]
  for(const action of sequence(v,sample)){
    if(action.type==='trace'){
      trail(frame,action)
      continue
    }
    const [x,y]=project(action.point,projected)
    if(action.type==='hit'){
      const {at,power,axis}=action
      impact(x,y,(clock-at)/.48,power,{seed:at*99,dx:axis[0]*mirror,dy:axis[1]})
    }else{
      const {from,to,size}=action,u=(clock-from)/(to-from)
      if(u<=0||u>=1)continue
      glow(x,y,size*1.35,smooth(u))
      ring(x,y,size*(1.13-u),{width:.031,strength:sin(u*PI),color:hot})
    }
  }
}
