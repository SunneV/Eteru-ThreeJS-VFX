import {Euler,Vector3} from 'three'
import {frontAxis} from '../core/pathFrame.js'

const ns='http://www.w3.org/2000/svg'
const tickSteps=[.1,.25,.5,1,2,5,10,20,50,100]
function tickStep(pixels,metres,current){
  for(const n of tickSteps)if(n*pixels/metres>(current?12:26)&&metres/n<80)return n
  return Math.max(1,metres/40)
}
const xy=p=>p.x.toFixed(1)+' '+p.y.toFixed(1)
const between=(a,b)=>'M'+xy(a)+'L'+xy(b)
const shift=(p,x,y)=>({x:p.x+x,y:p.y+y})
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function arrow(p,dx,dy,size){
  const n=Math.hypot(dx,dy)
  if(n<.01)return ''
  const x=dx/n*size,y=dy/n*size
  return between(shift(p,-x-y*.65,-y+x*.65),p)+'L'+xy(shift(p,-x+y*.65,-y-x*.65))
}

// Guides live outside the renderer so labels keep their screen size at any zoom.
export function pathGuides(host){
  const document=host.ownerDocument
  const svg=document.createElementNS(ns,'svg')
  svg.classList.add('crPathGuides')
  svg.setAttribute('aria-hidden','true')
  host.appendChild(svg)
  const nodes=new Map(),reserved=[],used=new Set()
  const ndc=new Vector3(),sample=new Vector3(),rotationEuler=new Euler()
  function element(id,tag,color){
    let el=nodes.get(id)
    if(!el){
      el=document.createElementNS(ns,tag)
      el.dataset.guide=id
      svg.appendChild(el)
      nodes.set(id,el)
    }
    if(el.dataset.tone!==color){el.style.color=color;el.dataset.tone=color}
    if(el.style.display==='none')el.style.display=''
    used.add(id)
    return el
  }
  function attribute(el,key,value){
    if(el.getAttribute(key)!==value)el.setAttribute(key,value)
  }
  function line(id,d,color){
    attribute(element(id,'path',color),'d',d)
  }
  function label(id,p,text,color){
    reserved.push({x:p.x,y:p.y,width:Math.max(14,text.length*3.5)})
    const el=element(id,'text',color)
    attribute(el,'x',p.x.toFixed(1))
    attribute(el,'y',p.y.toFixed(1))
    if(el.textContent!==text)el.textContent=text
    return el
  }
  // Keep the readings close to their rulers. Stagger them when adjacent
  // knots project to the same column, including top and side views.
  function reading(high,foot,width,height){
    const minX=33,maxX=Math.max(minX,width-33)
    const mid=shift(high,(foot.x-high.x)*.5,(foot.y-high.y)*.5+4)
    const origin=length(high,foot)>54?mid:shift(foot,0,20)
    for(let i=0;i<36;i++){
      const dy=Math.ceil(i/2)*19*(i%2?1:-1)
      for(const dx of [35,-35,96,-96]){
        const p=shift(origin,dx,dy)
        if(p.x<minX||p.x>maxX||p.y<16||p.y>height-12)continue
        if(reserved.every(r=>Math.abs(p.x-r.x)>r.width+26||Math.abs(p.y-r.y)>17))return p
      }
    }
    return shift(origin,35,0)
  }
  return (canvas,camera,info,layout?)=>{
    const display=info&&camera?'':'none'
    if(svg.style.display!==display)svg.style.display=display
    if(!info||!camera)return
    used.clear()
    const box=layout?.rect??canvas.getBoundingClientRect(),root=layout?.view??host.getBoundingClientRect()
    const project=v=>{
      ndc.copy(v).project(camera)
      if(Math.abs(ndc.z)>1)return null
      return {x:box.left-root.left+(.5+.5*ndc.x)*box.width,y:box.top-root.top+(.5-.5*ndc.y)*box.height}
    }
    reserved.length=0
    const {pos,spec,rotation,points,offset,measures,allHeights}=info
    const eye=project(pos)
    if(points?.length&&eye){
      const path=points.map(v=>project(sample.copy(v).add(offset)))
      const a=path[0],b=path.at(-1)
      if(a)label('start',shift(a,0,-18),'START','#64efc7')
      if(b)label('end',shift(b,0,-18),'END','#ffab75')
      let d='',span=0
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i]
        if(!a||!b)continue
        span+=length(a,b)
        if(span<65)continue
        if(length(b,eye)>36)d+=arrow(b,b.x-a.x,b.y-a.y,8)
        span=0
      }
      line('travel',d,'#ffe49e')
      const axis=spec.motion.frontAxis??'+Z'
      const face=frontAxis(axis).applyEuler(rotationEuler.set(...rotation as [number,number,number]))
      const q=project(sample.copy(pos).addScaledVector(face,.1))
      if(q){
        const scale=68/Math.max(.0001,length(q,eye))
        const dx=(q.x-eye.x)*scale,dy=(q.y-eye.y)*scale
        const tip=shift(eye,dx,dy),tail=shift(eye,-dx,-dy)
        line('nose',between(eye,tip)+arrow(tip,dx,dy,12),'#59f2d5')
        line('tail',between(eye,tail),'#ff91ac')
        label('front',shift(tip,0,dy>0?14:-9),'FRONT '+axis,'#59f2d5')
        label('back',shift(tail,0,dy>0?-9:14),'BACK '+(axis[0]==='+'?'-':'+')+axis[1],'#ff91ac')
      }
    }
    const focus=measures[info.focus]?info.focus:0
    const visible=[]
    measures.forEach((point,index)=>{
      const high=project(point),foot=project(sample.set(point.x,0,point.z))
      if(!high||!foot)return
      reserved.push({x:high.x,y:high.y+4,width:12})
      if(allHeights||index===focus)visible.push({point,index,high,foot})
    })
    visible.sort((a,b)=>Number(b.index===focus)-Number(a.index===focus))
    for(const {point,index,high,foot} of visible){
      const current=index===focus,suffix=current?'':'-'+index
      const height=point.y,abs=Math.abs(height),pixels=length(high,foot)
      const color=height<-.005?'#ff9d98':current?'#a2e3ff':'#bcd6e3'
      const cap=current?10:5
      line('height'+suffix,between(high,foot),color)
      let ticks=between(shift(foot,-cap,0),shift(foot,cap,0))
      if(pixels>1){
        ticks+=between(shift(high,-4,0),shift(high,4,0))
        const step=tickStep(pixels,abs,current)
        for(let n=1;n*step<abs;n++){
          const p=project(sample.set(point.x,Math.sign(height)*n*step,point.z))
          if(p)ticks+=between(shift(p,-3,0),shift(p,3,0))
        }
      }
      line('ticks'+suffix,ticks,color)
      if(current&&pixels>65)label('floor',shift(foot,0,15),'0 m',color)
      const at=reading(high,foot,root.width,box.bottom-root.top-40)
      const y=Math.max(Math.min(high.y,foot.y),Math.min(at.y-4,Math.max(high.y,foot.y)))
      const t=high.y===foot.y?0:(y-high.y)/(foot.y-high.y)
      const x=high.x+t*(foot.x-high.x)
      line('leader'+suffix,between({x,y},shift(at,Math.sign(x-at.x)*24,-4)),color)
      const text=label('metres'+suffix,at,(abs<.005?0:height).toFixed(2)+' m',color)
      attribute(text,'data-node',String(index+1))
    }
    for(const [id,el] of nodes)if(!used.has(id)&&el.style.display!=='none')el.style.display='none'
  }
}
