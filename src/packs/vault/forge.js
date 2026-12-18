// Swept metal, glass and silk. The centreline is sampled in world space so
// the profile stays three dimensional in the editor and in orbit captures.
export function forge({tri,line,tube,gem,flare,stroke,sub,lerp,polar,hor,each,detail,steps,random}){
  const {sin,cos,PI,max,min,hypot}=Math,tau=2*PI
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const normal=v=>{const n=hypot(...v)||1;return v.map(x=>x/n)}
  const delta=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]]
  const move=(p,v,d)=>sub(p,d*v[0],d*v[1],d*v[2])
  const quad=(a,b,c,d,metal)=>{tri(a,b,c,metal);tri(a,c,d,metal)}
  // Parallel transport keeps a tube from flipping on a vertical tangent.
  function rail(path,width,tone=.62,n=detail?22:13,edges=detail?6:4,axis=[0,0,1]){
    if(width<=.0002)return
    let prev,back=path(0),p=back
    for(let i=0;i<=n;i++){
      const front=i===n?p:path((i+1)/n),v=normal(delta(back,front))
      let x=cross(v,axis)
      if(hypot(...x)<.00001)x=cross(v,[0,1,0])
      x=normal(x);axis=normal(cross(x,v))
      const section=[]
      for(let j=0;j<edges;j++){
        const a=tau*j/edges
        section.push(move(move(p,x,width*cos(a)),axis,width*sin(a)))
      }
      if(prev)for(let j=0;j<edges;j++){
        const l=(j+1)%edges
        quad(prev[j],prev[l],section[l],section[j],tone)
      }
      prev=section;back=p;p=front
    }
  }
  function hoop(p,R,width,a=0,len=tau,tilt=0,tone=.65){
    if(R<.002||Math.abs(len)<.002)return
    const path=f=>sub(p,R*cos(a+len*f),R*sin(a+len*f)*cos(tilt),R*sin(a+len*f)*sin(tilt))
    rail(path,width,tone,max(5,Math.ceil(steps*Math.abs(len)/tau)),detail?6:4,[0,-sin(tilt),cos(tilt)])
    stroke(steps,.33*width,.68,f=>sub(path(f),0,-width*sin(tilt),width*cos(tilt)))
  }
  // An inset face, a chamfer, corner facets and a dark back.
  function plate(p,w,h,a=0,tone=.48,depth=min(.32,h*.67)){
    if(min(w,h,depth)<.001)return
    const point=(x,y,z)=>sub(p,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)
    const ring=(x,y,z)=>{
      const d=min(x,y)*.29
      return [[-x+d,-y],[x-d,-y],[x,-y+d],[x,y-d],[x-d,y],[-x+d,y],[-x,y-d],[-x,-y+d]].map(([i,j])=>point(i,j,z))
    }
    const edge=min(.08,w*.18,h*.26)
    const rim=ring(w,h,depth*.69),rear=ring(w,h,-depth),face=ring(w-edge,h-edge,depth)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      quad(rear[i],rear[j],rim[j],rim[i],tone*.72)
      quad(rim[i],rim[j],face[j],face[i],.82)
      tri(face[i],face[j],point(0,0,depth+.009),tone)
      tri(rear[j],rear[i],point(0,0,-depth),tone*.55)
    }
    if(w>.23&&h>.052){
      for(const sign of [-1,1]){
        const y=sign*(h-edge)*.74
        line(point(-w*.8,y,depth+.012),point(w*.8,y,depth+.012),min(.022,.11*h),.7)
      }
    }
  }
  // A rib down a curved blade, with two independently shaded sides.
  function leaf(a,b,width,bend=0,roll=0,tone=.69,vein=true){
    if(width<.0005)return
    const v=normal(delta(a,b))
    let l=normal(cross(v,Math.abs(v[2])>.94?[0,1,0]:[0,0,1]))
    const up=cross(l,v),n=move(l,l,cos(roll)-1)
    l=move(n,up,sin(roll))
    const z=cross(l,v)
    let prev
    const samples=detail?10:6
    for(let i=0;i<=samples;i++){
      const f=i/samples,g=sin(PI*f),w=width*g*(.63+.67*f)
      const p=move(lerp(a,b,f),l,bend*g)
      const edge=move(p,z,-w*.23)
      const row=[move(edge,l,-w),move(p,z,w*.45),move(edge,l,w)]
      if(prev){
        quad(prev[0],row[0],row[1],prev[1],tone*.74)
        quad(prev[1],row[1],row[2],prev[2],tone)
        quad(prev[0],prev[2],row[2],row[0],tone*.46)
        if(vein)line(prev[1],row[1],min(.024,width*.23),.83)
      }
      prev=row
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
  // Twisted ribbon with a rolled edge. Flow follows the same path as the
  // leading object; narrowing the tail hides the emission boundary.
  function ribbon(path,width,twist,phase,light=.8,n=steps){
    if(width<=.0001||light<=.001)return
    let prev,back=path(0),p=back
    const bank=f=>phase+twist*f+.17*sin(8*f+phase)
    for(let i=0;i<=n;i++){
      const f=i/n,front=i===n?p:path((i+1)/n)
      const tangent=normal(delta(back,front)),v=normal(cross(tangent,[.03,0,1]))
      const z=cross(v,tangent),ang=bank(f)
      const w=width*Math.sqrt(max(0,4*f*(1-f)))*(.92+.079*sin(f*19+phase))
      const edge=move(move([0,0,0],v,w*cos(ang)),z,w*sin(ang))
      const row=[move(p,edge,-1),move(p,z,w*.38),move(p,edge,1)]
      if(prev){
        quad(prev[0],prev[1],row[1],row[0],1.86)
        quad(prev[1],prev[2],row[2],row[1],2.08)
        line(row[2],prev[2],min(.047,width*.28),light)
        line(row[0],prev[0],min(.028,width*.15),light*.61)
      }
      prev=row;back=p;p=front
    }
    stroke(n,width*.43,light*.65,path,.94)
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
      for(let j=0;j<m;j++){
        const f=j/m,g=(j+1)/m
        for(const x of [-1,-.5,0,.5]){
          const tone=.41+.28*(1-x*x)+.27*f
          quad(point(f,x),point(g,x),point(g,x+.5),point(f,x+.5),tone)
        }
        line(point(f,-1),point(g,-1),.027*R,.87)
        line(point(f,1),point(g,1),.021*R,.63)
        line(point(f,0),point(g,0),.019*R,.84)
      }
      const rim=point(1,0)
      flare(rim,.19*R,.71)
    })
    gem(sub(p,0,0,.24*R),.19*R)
  }
  function feather(root,tip,width,bend,side,phase){
    if(width<.001)return
    const spine=f=>{
      const g=sin(PI*f)
      return sub(lerp(root,tip,f),-side*bend*g*.26,-bend*g,.29*g+.08*g*sin(phase+f*7))
    }
    const edge=(f,i)=>{
      const w=width*Math.pow(max(0,sin(PI*f)),.64)*(.8+.24*f)
      return sub(spine(f),-side*i*w*.32,i*w,-w*(.41+.34*i))
    }
    const n=detail?20:9
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n
      for(const sign of [-1,1]){
        const face=sign>0?.47:.79
        quad(spine(a),edge(a,sign),edge(b,sign),spine(b),face)
        if(detail&&i>1&&i<n-2){
          line(spine(a-.074),edge(b,sign),.011,.51)
        }
      }
    }
    stroke(n,width*.16,.98,spine,.77)
    stroke(n,width*.21,.92,f=>edge(f,1),.81)
  }
  function column(p,r,h,turn=0){
    if(h<.02)return
    const at=y=>sub(p,0,y*h)
    tube(p,at(1),r,r*.83,.32,10,turn)
    for(const f of [.06,.19,.84,.97])tube(at(f-.026),at(f+.026),r*1.26,r*1.26,.78,10,turn)
    each(5,a=>line(hor(at(.1),r,a+turn),hor(at(.91),r*.87,a+turn),r*.09,.62))
    crystal(at(1.02),r*.87,0,1.48)
  }
  return {rail,hoop,plate,leaf,crystal,ribbon,bloom,column,quad,feather}
}
