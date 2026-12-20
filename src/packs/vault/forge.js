import {sweeps} from './sweeps.js'

const {sin,cos,PI,max,min}=Math,tau=2*PI

export function forge(kit){
  const {tri,line,tube,gem,flare,stroke,sub,lerp,polar,hor,each,detail,random}=kit
  const quad=(first,second,third,fourth,metal)=>{tri(first,second,third,metal);tri(first,third,fourth,metal)}
  // An inset face, a chamfer, corner facets and a dark back.
  function plate(p,w,h,a=0,tone=.48,depth=min(.32,h*.67)){
    if(min(w,h,depth)<.001)return
    const cs=cos(a),sn=sin(a)
    const point=(x,y,z)=>sub(p,x*cs-y*sn,x*sn+y*cs,z)
    const ring=(x,y,z)=>{
      const d=min(x,y)*.29
      return [point(-x+d,-y,z),point(x-d,-y,z),point(x,-y+d,z),point(x,y-d,z),
        point(x-d,y,z),point(-x+d,y,z),point(-x,y-d,z),point(-x,-y+d,z)]
    }
    const edge=min(.08,w*.18,h*.26)
    const rim=ring(w,h,depth*.69),rear=ring(w,h,-depth),face=ring(w-edge,h-edge,depth)
    const frontCenter=point(0,0,depth+.009),backCenter=point(0,0,-depth)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      quad(rear[i],rear[j],rim[j],rim[i],tone*.72)
      quad(rim[i],rim[j],face[j],face[i],.82)
      tri(face[i],face[j],frontCenter,tone)
      tri(rear[j],rear[i],backCenter,tone*.55)
    }
    if(w>.23&&h>.052){
      for(const sign of [-1,1]){
        const y=sign*(h-edge)*.74
        line(point(-w*.8,y,depth+.012),point(w*.8,y,depth+.012),min(.022,.11*h),.7)
      }
    }
  }
  function crystal(p,R,angle=0,aspect=1,facets=6){
    if(R<.002)return
    const tip=polar(p,R*1.25*aspect,angle+PI/2),base=polar(p,-R*aspect,angle+PI/2)
    const rim=a=>polar(p,.71*R*cos(a),angle,.71*R*sin(a))
    each(facets,(a,i)=>{
      const x=rim(a),y=rim(a+tau/facets)
      tri(x,y,tip,1.22+.33*random(i))
      tri(y,x,base,1.08+.31*random(i+1))
      if(i%2===0)line(x,tip,min(.035,.12*R),.72)
    })
    flare(tip,.56*R,.84)
  }
  function bloom(p,R,rot,n=9,unfold=1){
    each(n,(a,i)=>{
      const reach=R*(.83+.24*random(i)),curl=.59+.59*random(i+33)
      const point=(f,x)=>{
        const v=a+rot+.53*curl*f+1.79*x*unfold*sin(PI*f*.81)/n
        const rise=.57*cos(a*3+rot)*f+f*(1-unfold)+.39*sin(PI*f)+.17*x*x*f-.18*f**4
        return polar(p,reach*f*(1-.19*x*x),v,R*rise)
      }
      const m=detail?13:7
      const row=f=>[point(f,-1),point(f,-.5),point(f,0),point(f,.5),point(f,1)]
      let prev=row(0)
      for(let j=0;j<m;j++){
        const f=j/m,next=row((j+1)/m)
        for(let l=0;l<4;l++){
          const x=l*.5-1,tone=.41+.28*(1-x*x)+.27*f
          quad(prev[l],next[l],next[l+1],prev[l+1],tone)
        }
        line(prev[0],next[0],.027*R,.87)
        line(prev[4],next[4],.021*R,.63)
        line(prev[2],next[2],.019*R,.84)
        prev=next
      }
      flare(prev[2],.19*R,.71)
    })
    gem(sub(p,0,0,.24*R),.19*R)
  }
  function feather(root,tip,width,bend,side,phase){
    if(width<.001)return
    const spine=f=>{
      const g=sin(PI*f)
      return sub(lerp(root,tip,f),-side*bend*g*.26,-bend*g,.29*g+.08*g*sin(phase+f*7))
    }
    const edge=(f,i,p)=>{
      const w=width*Math.pow(max(0,sin(PI*f)),.64)*(.8+.24*f)
      return sub(p,-side*i*w*.32,i*w,-w*(.41+.34*i))
    }
    const n=detail?20:9
    const spinePoints=[],left=[],right=[]
    for(let i=0;i<=n;i++){
      const f=i/n,p=spine(f)
      spinePoints.push(p);left.push(edge(f,-1,p));right.push(edge(f,1,p))
      if(!i)continue
      const prev=i-1
      quad(spinePoints[prev],left[prev],left[i],p,.79)
      quad(spinePoints[prev],right[prev],right[i],p,.47)
      if(detail&&prev>1&&prev<n-2){
        const barb=spine(prev/n-.074)
        line(barb,left[i],.011,.51);line(barb,right[i],.011,.51)
      }
    }
    stroke(n,width*.16,.98,f=>spinePoints[Math.round(f*n)],.77)
    stroke(n,width*.21,.92,f=>right[Math.round(f*n)],.81)
  }
  function column(p,r,h,turn=0){
    if(h<.02)return
    const at=y=>sub(p,0,y*h)
    tube(p,at(1),r,r*.83,{tone:.32,edges:10,twist:turn})
    for(const f of [.06,.19,.84,.97])tube(at(f-.026),at(f+.026),r*1.26,r*1.26,{tone:.78,edges:10,twist:turn})
    each(5,a=>line(hor(at(.1),r,a+turn),hor(at(.91),r*.87,a+turn),r*.09,.62))
    crystal(at(1.02),r*.87,0,1.48)
  }
  return {...sweeps(kit,quad),plate,crystal,bloom,column,quad,feather}
}
