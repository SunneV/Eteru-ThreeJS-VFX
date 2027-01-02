import {struck} from '../../core/wardModes.js'
import {pulsePattern,lanceAt} from './pulse.js'

const {sin,cos,min,max,PI}=Math,tau=2*PI
const clip=x=>min(1,max(0,x))

// The canvas fallback projects the same stopped or continuing lance, and
// draws the filaments from the outside inward on an absorbed strike.
export function drawStrike(frame){
  const {ctx,s,hit,force,kind,x0,y0,mid,tip,stroke}=frame
  if(!struck(s.shieldMode)||!force)return
  const side=Math.floor(((s.seed??s.id??0)%999)*.313)%2?-1:1
  const breach=kind==='burst'
  const end=breach?1.06:.22
  if(hit>=-1.04&&hit<=end){
    const opacity=clip((hit+1.04)/.31)*clip((end-hit)/.23)
    const head=lanceAt(hit,breach)
    for(let i=0;i<8;i++){
      const u=head+(7-i)*.067
      ctx.beginPath()
      for(const a of [u+.067,u]){
        const x=x0-side*4.17*a,y=y0+1.15*a+.46*sin(2.81*a)
        if(a===u)ctx.lineTo(x,y)
        else ctx.moveTo(x,y)
      }
      stroke(mid,opacity*(i+1)*.059,.16)
      stroke(tip,opacity*(i+1)*.114,.044)
    }
  }
  if((s.shieldMode==='absorb'||kind==='implode')&&hit>=-.13&&hit<=1.55)drawInward(frame)
}

function drawInward({ctx,s,hit,x0,y0,mid,tip,low,force,hash,stroke}){
  const [turns]=pulsePattern(s)
  const count=Math.floor((low?24:60)*(s.density??1)*(s.spall??1))
  const reach=s.shockRadius??1
  for(let i=0;i<count;i++){
    const dt=(hit+.13-.49*hash(i+316))/(.51+.64*hash(i+33))
    if(dt<=0||dt>1)continue
    const width=hash(i+149)
    ctx.beginPath()
    for(let j=0;j<=9;j++){
      const q=clip(dt-(1-j/9)*(.055+.26*width))
      const r=(1-q*q)*(.51+width*2.12)*reach
      const a=hash(i+243)*tau+turns*(q*q*1.63+.19*q)
      const x=x0+cos(a)*r,y=y0+sin(a)*r
      if(j)ctx.lineTo(x,y)
      else ctx.moveTo(x,y)
    }
    const alpha=clip(dt/.13)*clip((1-dt)/.12)*force
    stroke(mid,alpha*.5,.041)
    stroke(tip,alpha*.85,.012+.008*width)
  }
}
