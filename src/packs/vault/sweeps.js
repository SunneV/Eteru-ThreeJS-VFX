// Parallel transport keeps a tube from flipping on a vertical tangent.
// Only the two neighbouring profile rows are needed to emit a strip.
const {sin,cos,PI,max,min,hypot}=Math,tau=2*PI
const Z=[0,0,1],Y=[0,1,0],bankAxis=[.03,0,1]

function cross(a,b,out=[]){
  out[0]=a[1]*b[2]-a[2]*b[1]
  out[1]=a[2]*b[0]-a[0]*b[2]
  out[2]=a[0]*b[1]-a[1]*b[0]
  return out
}
function normalize(v){
  const n=hypot(v[0],v[1],v[2])||1
  v[0]/=n;v[1]/=n;v[2]/=n
  return v
}
function direction(a,b,out=[]){
  out[0]=b[0]-a[0];out[1]=b[1]-a[1];out[2]=b[2]-a[2]
  return normalize(out)
}
function profile(edges){
  return Array.from({length:edges},(_,j)=>{
    const a=tau*j/edges
    return {cosine:cos(a),sine:sin(a)}
  })
}
const square=profile(4),hexagon=profile(6)

export function sweeps({line,stroke,sub,lerp,detail,steps},quad){
  const move=(p,v,d)=>sub(p,d*v[0],d*v[1],d*v[2])
  const rows=[[],[]],side=[],normal=[],tangent=[]
  function rail(path,width,tone=.62,n=detail?22:13,edges=detail?6:4,axis=Z){
    if(width<=.0002)return
    const shape=edges===4?square:edges===6?hexagon:profile(edges)
    let back=path(0),p=back
    for(let i=0;i<=n;i++){
      const front=i===n?p:path((i+1)/n)
      direction(back,front,tangent)
      cross(tangent,axis,side)
      if(hypot(side[0],side[1],side[2])<.00001)cross(tangent,Y,side)
      normalize(side)
      axis=normalize(cross(side,tangent,normal))
      const section=rows[i%2],prev=rows[1-i%2]
      for(let j=0;j<edges;j++){
        const point=section[j]??=[],x=width*shape[j].cosine,y=width*shape[j].sine
        point[0]=p[0]+x*side[0]+y*axis[0]
        point[1]=p[1]+x*side[1]+y*axis[1]
        point[2]=p[2]+x*side[2]+y*axis[2]
      }
      if(i)for(let j=0;j<edges;j++){
        const l=(j+1)%edges
        quad(prev[j],prev[l],section[l],section[j],tone)
      }
      back=p;p=front
    }
  }
  function hoop(p,R,width,{start=0,length=tau,tilt=0,tone=.65}={}){
    if(R<.002||Math.abs(length)<.002)return
    const cy=cos(tilt),cz=sin(tilt)
    const path=f=>{
      const a=start+length*f,y=R*sin(a)
      return sub(p,R*cos(a),y*cy,y*cz)
    }
    rail(path,width,tone,max(5,Math.ceil(steps*Math.abs(length)/tau)),detail?6:4,[0,-cz,cy])
    stroke(steps,.33*width,.68,f=>sub(path(f),0,-width*cz,width*cy))
  }
  // A rib down a curved blade, with two independently shaded sides.
  function leaf(a,b,width,{bend=0,roll=0,tone=.69,vein=true}={}){
    if(width<.0005)return
    const v=direction(a,b)
    let l=normalize(cross(v,Math.abs(v[2])>.94?Y:Z))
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
  // Twisted ribbon with a rolled edge. Flow follows the same path as the
  // leading object; narrowing the tail hides the emission boundary.
  function ribbon(path,width,twist,phase,light=.8,n=steps){
    if(width<=.0001||light<=.001)return
    let prev,back=path(0),p=back
    const bank=f=>phase+twist*f+.17*sin(8*f+phase)
    for(let i=0;i<=n;i++){
      const f=i/n,front=i===n?p:path((i+1)/n)
      direction(back,front,tangent)
      const v=normalize(cross(tangent,bankAxis,side))
      const z=cross(v,tangent,normal),ang=bank(f)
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
  return {rail,hoop,leaf,ribbon}
}
