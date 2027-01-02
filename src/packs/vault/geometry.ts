const {sin,cos,abs,PI,max,hypot}=Math,tau=2*PI

// Each stroke has two vertices per point. Its last pair emits degenerate
// triangles to prevent a connection to the next independent stroke.
export function stripSegment(indices,point,end=false){
  const at=point*6,left=point*2
  indices[at]=left
  indices[at+1]=indices[at+4]=end?left:left+1
  indices[at+2]=indices[at+3]=end?left:left+2
  indices[at+5]=end?left:left+3
}

export function geometry(kit,buffers,loop){
  const {k,sub,lerp,steps}=kit
  const {capacity,triCap,positions,offset,amount,indices,verts,types,upload}=buffers
  let points=0,vertices=0,firstChanged=capacity,lastChanged=-1

  function begin(){
    points=vertices=0
    firstChanged=capacity
    lastChanged=-1
  }
  function finish(){
    upload(points,vertices,firstChanged,lastChanged)
  }
  function stroke(n,width,brightness,sample,taper=0){
    if(abs(brightness)<.002||width<=.00001)return
    if(points+n+2>=capacity)throw Error('Vault stroke budget exceeded: '+k)
    let back=sample(0),p=back
    for(let i=0;i<=n;i++){
      const end=i===n,next=end?p:sample((i+1)/n),j=points*6,l=points*8,s=i/n
      const scale=width*(1-taper+taper*4*s*(1-s))
      positions[j]=positions[j+3]=p[0]
      positions[j+1]=positions[j+4]=p[1]
      positions[j+2]=positions[j+5]=p[2]
      offset[j]=offset[j+3]=next[0]-back[0]
      offset[j+1]=offset[j+4]=next[1]-back[1]
      offset[j+2]=offset[j+5]=next[2]-back[2]
      amount[l]=-1;amount[l+1]=-scale
      amount[l+4]=1;amount[l+5]=scale
      amount[l+2]=amount[l+6]=s
      amount[l+3]=amount[l+7]=brightness
      // Only a changed stroke boundary can change the prebuilt index.
      if(indices[j+1]!==points*2+(end?0:1)){
        stripSegment(indices,points,end)
        if(points<firstChanged)firstChanged=points
        lastChanged=points
      }
      points++;back=p;p=next
    }
  }

  function vertex(x,y,z,tone){
    const j=vertices*3,l=vertices*2
    verts[j]=x;verts[j+1]=y;verts[j+2]=z
    types[l]=tone;types[l+1]=1
    vertices++
  }
  const fits=count=>vertices+count<=triCap
  function tri(a,b,c,tone){
    if(!fits(3))throw Error('Vault mesh budget exceeded: '+k)
    vertex(a[0],a[1],a[2],tone)
    vertex(b[0],b[1],b[2],tone)
    vertex(c[0],c[1],c[2],tone)
  }
  function tube(a,b,w0,w1,{tone=.7,edges=5,twist=0}={}){
    if(w0+w1<.0002)return
    if(!fits(edges*6))throw Error('Vault mesh budget exceeded: '+k)
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const d=hypot(dx,dy,dz)
    if(d<.0001)return
    dx/=d;dy/=d;dz/=d
    const l=hypot(dx,dy)
    const vx=l>.001?-dy/l:1,vy=l>.001?dx/l:0
    const bx=-dz*vy,by=dz*vx,bz=dx*vy-dy*vx
    let x,y,z
    function section(angle){
      const c=cos(angle),s=sin(angle)
      x=vx*c+bx*s;y=vy*c+by*s;z=bz*s
    }
    section(twist)
    for(let i=0;i<edges;i++){
      const ax=a[0]+w0*x,ay=a[1]+w0*y,az=a[2]+w0*z
      vertex(ax,ay,az,tone)
      vertex(b[0]+w1*x,b[1]+w1*y,b[2]+w1*z,tone)
      section(twist+(i+1)*tau/edges)
      const ex=b[0]+w1*x,ey=b[1]+w1*y,ez=b[2]+w1*z
      vertex(ex,ey,ez,tone)
      vertex(ex,ey,ez,tone)
      vertex(a[0]+w0*x,a[1]+w0*y,a[2]+w0*z,tone)
      vertex(ax,ay,az,tone)
    }
  }

  const line=(a,b,width=.034,brightness=.83)=>stroke(1,width,brightness,v=>v?b:a)
  function arc(p,radius,start=0,length=tau,{width=.035,brightness=.8,tilt=0,taper=0}={}){
    const cy=cos(tilt),cz=sin(tilt)
    stroke(max(6,Math.ceil(steps*abs(length)/tau)),width,brightness,v=>{
      const a=start+v*length,y=radius*sin(a)
      return sub(p,radius*cos(a),y*cy,y*cz)
    },taper)
  }
  function flare(p,radius,brightness=1){
    stroke(1,radius,-brightness,v=>sub(p,0,(v*2-1)*radius))
  }
  function gem(p,radius,bright=1){
    flare(p,radius*4,.94*bright)
    solid(sub(p,0,-radius*1.34),sub(p,0,radius*1.34),.013,.018,radius,bright)
  }
  function solid(a,b,wa,wb,width,tone=.7){
    const c=lerp(a,b,.44),twist=loop?kit.t:kit.t*.61
    tube(a,c,wa,width,{tone,edges:6,twist})
    tube(c,b,width,wb,{tone:tone*.94,edges:6,twist})
  }
  function spike(a,b,w=.14,tone=.76){
    tube(a,b,w,.001,{tone,twist:kit.t})
    line(a,b,w*.55,.36)
  }
  return {begin,finish,stroke,line,arc,flare,gem,tube,spike,solid,tri,fits}
}
