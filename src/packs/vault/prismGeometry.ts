import * as T from 'three'

const {sin:S,cos:C,PI:pi}=Math,tau=2*pi

export function prismGeometry(lod,detail){
  const pos=[],param=[],edge=[]
  function vertex(p,type,x,y){pos.push(p[0],p[1],p[2]);param.push(type,p[3]??0,p[4]??0);edge.push(x,y)}
  function tri(a,b,c,type=0){vertex(a,type,0,0);vertex(b,type,1,0);vertex(c,type,0,1)}
  function quad(a,b,c,d,type=0){tri(a,b,c,type);tri(c,d,a,type)}
  const radial=(angle,radius,height,u=0,v=0)=>[radius*C(angle),height,radius*S(angle),u,v]
  function circle(N,fn){for(let i=0;i<N;i++)fn(i*tau/N,(i+1)*tau/N,i)}
  // Crown, girdle and pavilion. The ten planar lower and upper faces also
  // define the exit planes used by the internal ray tracer.
  circle(10,(a,b,i)=>{
    const y=.18
    const l=radial(a,.88,y),r=radial(b,.88,y)
    tri([0,-1.62,0],l,r)
    const m=radial(a+.1*pi,.64,.82)
    const j=radial(a,.39,1.22),k=radial(b,.39,1.22)
    tri(l,r,m);tri(l,m,radial(a-.1*pi,.64,.82));tri(j,m,k)
    tri(j,radial(a-.1*pi,.64,.82),m);tri(j,k,[0,1.72,0])
  })
  function band(y,radius,height,tilt,{type=1,span=tau,start=0}={}){
    const count=Math.ceil([96,72,48,36][lod]*span/tau)
    const cs=C(tilt),sn=S(tilt)
    const section=angle=>{
      const c=C(angle),s=S(angle)
      const at=(x,offset,row)=>{
        const a=y+height*offset
        return [c*x,a*cs-x*s*sn,a*sn+x*s*cs,angle,row/3]
      }
      const rim=radius+height*.13
      return [at(radius,-.5,0),at(rim,-.35,1),at(rim,.35,2),at(radius,.5,3)]
    }
    let prev=section(start)
    for(let i=1;i<=count;i++){
      const next=section(start+span*i/count)
      for(let j=0;j<3;j++)quad(prev[j],next[j],next[j+1],prev[j+1],type)
      prev=next
    }
  }
  band(.22,.965,.16,0)
  band(.313,.966,.032,0,{type:2});band(.123,.966,.032,0,{type:2})
  band(.07,.908,.063,0)
  // Fluted points, scalloped gold arches and suspended pear-cut settings.
  circle(10,(a,b,i)=>{
    const tall=i%2===0
    const root=radial(a,.97,.18),peak=radial(a,tall?1.13:1,tall?.99:.67)
    const ridge=radial(a,1.093,.393),left=radial(a-.131,.968,.34),right=radial(a+.131,.968,.34)
    for(const q of [right,left]){tri(root,ridge,q,1);tri(q,ridge,peak,1)}
    tri(left,right,radial(a,.953,-.15),1)
    for(let j=0;j<4;j++){
      const A=a+j*.5*pi,B=A+.5*pi,y=peak[1]
      const at=q=>[peak[0]+.069*C(q),y,peak[2]+.069*S(q)]
      tri(at(A),at(B),[peak[0],y+.13,peak[2]],3)
      tri(at(A),at(B),[peak[0],y-.09,peak[2]],3)
    }
    const crest=(s,d)=>radial(a+(b-a)*s,.98+.021*S(pi*s),.335+.29*(1-S(pi*s))+d)
    const N=detail?12:6
    for(let j=0;j<N;j++)quad(crest(j/N,0),crest(j/N,.036),crest((j+1)/N,.036),crest((j+1)/N,0),2)
    if(tall){
      const p=radial(a,.552,-.65)
      for(const sign of [-1,1]){
        const bend=radial(a+.13*sign,.834,-.19)
        tri(root,bend,radial(a,.916,-.22),1)
        tri(p,bend,radial(a,.916,-.22),1)
      }
    }
  })
  // The incomplete tilted orbits counter-rotate relative to the jewel.
  for(let i=0;i<2;i++){
    const tilt=i?.94:-.94,start=i?pi*.14:pi*1.06
    band(.01,1.55,.064,tilt,{type:4,span:pi*1.59,start})
    if(detail)band(.01,1.62,.023,tilt,{type:4,span:pi*1.47,start:start+.12})
  }
  const jewel=new T.BufferGeometry()
  jewel.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  jewel.setAttribute('finish',new T.Float32BufferAttribute(param,3))
  jewel.setAttribute('edge',new T.Float32BufferAttribute(edge,2))
  return jewel
}
