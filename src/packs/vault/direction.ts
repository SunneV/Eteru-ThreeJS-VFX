import {focusOf,vaultHits} from './score.js'

const {sin,cos,PI,max,min,exp}=Math
const tau=2*PI
const atGround=new Set([3,5,9,16,18,23,29,35,40,41,45,47,50,57,69,73,78,81,85,89,91])
const overhead=new Set([0,5,6,9,10,16,18,29,34,45,47,50,51,53,54,55,58,66,77,80,82,85,86,87,89,95])
const wide=new Set([3,7,10,13,23,24,29,31,40,64,32,34,37,41,42,45,47,55,57,59,60,66,70,71,73,75,77,78,79,81,88,89,91,94,97,92,96,98,99])
const tallSettle=new Set([23,29,40,45,57,73,79,81,89,91])
const wideOffset=new Set([45,79])
const midOffset=new Set([23,40,57,64,81])
const ease=(q,a,b)=>{const f=max(0,min(1,(q-a)/(b-a)));return f*f*(3-2*f)}
function follow(k,p){
  const u=focusOf(k),b=ease(p,.42*u,u),c=ease(p,u,min(.94,u+.283)),w=p*tau
  switch(k){
    case 5:return [-2.65+5.14*b-4.23*c,2.38+.53*sin(w)]
    case 7:return [2.91*cos(w),3.29-cos(.5*PI*cos(w))*(1.23+.32*sin(w))]
    case 8:return [-2.51+5.02*b,2.49]
    case 13:return [1.36*sin(w),2.43+.41*sin(w)**2]
    case 16:return [1.89*cos(tau*ease(p,.09,.68)),1.57]
    case 18:return [0,3.71-2.83*b+1.35*c]
    case 32:return [0,1.16+1.24*ease(p,.004,.161)+.19*ease(p,.22,.273)]
    case 41:return [-2.84+3.53*b,4.83-4.21*b]
    case 42:return [-1.07-.82*ease(p,.14,.53)+5.69*ease(p,.53,.78),2.52]
    case 56:return [(p-.5)*6.1,2.13+.56*sin(p*6)]
    case 62:return [-2.41+4.82*b,2.52+.39*sin(b*18)]
    case 71:return [0,.24+2.33*b]
    case 78:return [-2.23+2.7*b,5.1-4.47*b]
    case 84:return [2.21*cos(w),2.1+sin(w)]
    case 89:return [0,4.91-3.87*b]
    default:return [0,atGround.has(k)?1.06:2.46]
  }
}

export function vaultFrame(s,p){
  const k=s.variant,peak=focusOf(k),q=tau*p
  const lead=ease(p,.01,peak),pull=ease(p,peak-.03,min(.99,peak+.29))
  const home=ease(p,.73,1)
  const weight=s.loop?.5-.5*cos(q):lead*(1-home)
  const angle=(k%2?1:-1)*(.18+.21*sin(k*2.7)**2)*(s.loop?sin(q):sin(q-1.42))
  const elevate=overhead.has(k)
  const look=elevate?.47:.19
  const pitch=look+(elevate?.22:.083)*cos(q+.57)
  const [x,y]=follow(k,p)
  const settle=tallSettle.has(k)?2.84:atGround.has(k)?1.93:2.48
  const focus=settle+(y-settle)*.32+(s.loop?.09*sin(q):.13*weight)
  const push=s.loop?weight:lead-.92*pull-.08*home
  const distance=(wide.has(k)?12.94:11.35)-(wide.has(k)?.91:1.43)*push+(wideOffset.has(k)?.74:midOffset.has(k)?.62:0)
  const lens=37.8,r=distance*cos(pitch),aim=[.24*x,focus,0]
  return {eye:[aim[0]+r*sin(angle),focus+distance*sin(pitch),r*cos(angle)],aim,lens,
    bank:.023*sin(q),rush:vaultHits[k]?.19*lead*(1-pull):0,half:distance*Math.tan(lens*PI/360)}
}
export function vaultLight(s,p){
  const k=s.variant,phase=focusOf(k),[x,y]=follow(k,p)
  const strength=s.loop?1:ease(p,0,.13)*(1-ease(p,.81,1))
  const age=(p-phase)*s.duration
  const charge=s.loop?.5-.5*cos(tau*p):exp(-age*age*2.9)
  const flash=vaultHits[k]&&age>=0?exp(-6*age):0
  return {point:[x,y,.42],power:(8+11*charge+29*flash)*strength,reach:10.4}
}
