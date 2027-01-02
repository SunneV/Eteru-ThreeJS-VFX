import * as T from 'three'

// Breakable surfaces. The same solid pieces form the whole pane and later the
// splinters, so a crack always runs exactly where the glass comes apart.

// Cut a polygon with every side of a convex outline, given counter-clockwise.
export function clip(poly,outline){
  let out=poly
  for(let i=0;i<outline.length&&out.length;i++){
    const [ax,ay]=outline[i],[bx,by]=outline[(i+1)%outline.length]
    const inside=p=>(bx-ax)*(p[1]-ay)-(by-ay)*(p[0]-ax)
    const from=out
    out=[]
    for(let k=0;k<from.length;k++){
      const p=from[k],q=from[(k+1)%from.length],a=inside(p),b=inside(q)
      if(a>=0)out.push(p)
      if(a*b<0){
        const u=a/(a-b)
        out.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u])
      }
    }
  }
  return out
}

// Keep the side of a line where a*x+b*y+c is not negative.
export function clipLine(poly,a,b,c){
  const out=[]
  for(let k=0;k<poly.length;k++){
    const p=poly[k],q=poly[(k+1)%poly.length],u=a*p[0]+b*p[1]+c,v=a*q[0]+b*q[1]+c
    if(u>=0)out.push(p)
    if(u*v<0)out.push([p[0]+(q[0]-p[0])*u/(u-v),p[1]+(q[1]-p[1])*u/(u-v)])
  }
  return out
}

export function polygonOf(poly){
  let area=0,x=0,y=0
  for(let i=0;i<poly.length;i++){
    const [ax,ay]=poly[i],[bx,by]=poly[(i+1)%poly.length],w=ax*by-bx*ay
    area+=w/2;x+=(ax+bx)*w;y+=(ay+by)*w
  }
  return {area,x:x/(6*area),y:y/(6*area)}
}

// How a blow breaks glass: cracks run out from the contact as crooked rays,
// each gap between two rays breaks off at its own places and forks as soon as
// it is too wide. Never a ring that goes all the way round.
// From a slit they leave to both sides: the pattern of a point is folded onto
// the line (Joukowski), which far away changes nothing.
export function splinters(rng,{reach,rays,step=.2,wide=.34,core=.05,slit}){
  const knots=[],stride=reach*.085
  const ray=(a,gap)=>({a,gap,bend:(rng()-.5)*1.4,phase:rng()*6.28,twist:2+rng()*4})
  const at=(path,r)=>{
    const u=r/reach,a=path.a+path.gap*.2*(Math.sin(u*path.twist*2+path.phase)-Math.sin(path.phase)+path.bend*u)
    return [Math.cos(a)*r,Math.sin(a)*r]
  }
  // A path is only bent at fixed distances, so both of its sides agree.
  const along=(path,r)=>{
    const k=Math.floor(r/stride),u=r/stride-k,p=at(path,k*stride),q=at(path,(k+1)*stride)
    return [p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]
  }
  const between=(path,from,to)=>{
    const out=[]
    for(let k=Math.floor(from/stride)+1;k*stride<to-1e-6;k++)out.push(at(path,k*stride))
    return out
  }
  const pieces=[]
  function sector(left,right,l,r,depth){
    const span=Math.hypot(left.p[0]-right.p[0],left.p[1]-right.p[1])
    if(Math.min(l,r)>=reach||depth>40)return
    if(span>wide*reach*(.75+.6*rng())){
      const u=.36+.28*rng(),p=[left.p[0]+(right.p[0]-left.p[0])*u,left.p[1]+(right.p[1]-left.p[1])*u]
      const start=Math.hypot(...p),fork=ray(Math.atan2(p[1],p[0]),left.path.gap*.5)
      // The fork leaves the chord, then follows its own path.
      const own=at(fork,start)
      fork.a+=Math.atan2(p[1],p[0])-Math.atan2(own[1],own[0])
      const middle={path:fork,p}
      sector(left,middle,l,start,depth+1)
      sector(middle,right,start,r,depth+1)
      return
    }
    const run=reach*step*(.35+1.3*rng())*(.45+1.2*Math.max(l,r)/reach)
    const l1=l+run*(.75+.5*rng()),r1=r+run*(.75+.5*rng())
    const a={path:left.path,p:along(left.path,l1)},b={path:right.path,p:along(right.path,r1)}
    pieces.push([left.p,right.p,...between(right.path,r,r1),b.p,a.p,...between(left.path,l,l1).reverse()].reverse())
    sector(a,b,l1,r1,depth+1)
  }
  const gap=2*Math.PI/rays,turn=rng()*6.28
  for(let i=0;i<rays;i++)knots.push(ray(turn+(i+(rng()-.5)*.62)*gap,gap))
  const fold=slit?slit.half/2:0
  const heart=knots.map(path=>{const r=fold*1.04+core*reach*(.6+.8*rng());return {path,r,p:along(path,r)}})
  pieces.push(heart.map(h=>h.p))
  for(let i=0;i<rays;i++){
    const a=heart[i],b=heart[(i+1)%rays]
    sector(a,b,a.r,b.r,0)
  }
  if(!fold)return pieces
  const cos=Math.cos(slit.turn),sin=Math.sin(slit.turn),done=new Map()
  return pieces.map(poly=>poly.map(p=>{
    if(done.has(p))return done.get(p)
    const a=p[0]*cos+p[1]*sin,b=p[1]*cos-p[0]*sin,k=fold*fold/(a*a+b*b)
    const x=a*(1+k),y=b*(1-k),q=[x*cos-y*sin,x*sin+y*cos]
    done.set(p,q)
    return q
  }))
}

const up=new T.Vector3(),flank=new T.Vector3(),edge=new T.Vector3()
const mid=new T.Vector3(),tmp=new T.Vector3(),toward=new T.Vector3()
// Solid pieces: a front with an apex, a back and side walls. Every corner
// knows its piece (hub, dice), the nearest edge of the piece (edge: direction
// outward and distance) and what it is (kind: 0 front, 1 back, 2 side, 3 chip;
// second value: 1 on the rim of the whole pane).
export function solid(pieces,{place=undefined,thickness,rng,back=true,rim=(_a?:unknown,_b?:unknown)=>false}){
  const position=[],normal=[],hub=[],dice=[],edges=[],kind=[]
  const push=(p,n,h,d,e,w,k,r)=>{
    position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);hub.push(h.x,h.y,h.z)
    dice.push(...d);edges.push(e.x,e.y,e.z,w);kind.push(k,r)
  }
  const face=(a,b,c)=>new T.Vector3().crossVectors(tmp.subVectors(b,a),toward.subVectors(c,a)).normalize()
  const shared=place
  for(const piece of pieces){
    const {poly,crest=0,apex,chip,deep=thickness,lift=0,place=shared}=piece.poly?piece:{poly:piece}
    const {area,x,y}=polygonOf(poly)
    if(!(Math.abs(area)>1e-6))continue
    const [cx,cy]=apex??[x,y]
    const h=place(x,y,lift),d=piece.dice??[rng(),rng(),rng(),rng()]
    const top=place(cx,cy,lift+deep*.5+crest),low=place(x,y,lift-deep*.5)
    const n=poly.length
    const outer=poly.map(p=>place(p[0],p[1],lift+deep*.5)),inner=poly.map(p=>place(p[0],p[1],lift-deep*.5))
    for(let i=0;i<n;i++){
      const j=(i+1)%n,a=outer[i],b=outer[j],p=inner[i],q=inner[j]
      if(a.distanceToSquared(b)<1e-9)continue
      const front=face(top,a,b)
      up.subVectors(top,low).normalize()
      if(front.dot(up)<0)front.negate()
      edge.subVectors(b,a).normalize()
      flank.crossVectors(edge,front).normalize()
      mid.addVectors(a,b).multiplyScalar(.5).sub(top)
      if(flank.dot(mid)<0)flank.negate()
      const far=mid.dot(flank),border=rim(poly[i],poly[j])?1:0,k=chip?3:0
      push(top,front,h,d,flank,far,k,border);push(a,front,h,d,flank,0,k,border);push(b,front,h,d,flank,0,k,border)
      if(chip)continue
      const wall=face(a,p,b)
      if(wall.dot(mid)<0)wall.negate()
      push(a,wall,h,d,up,0,2,border);push(p,wall,h,d,up,1,2,border);push(b,wall,h,d,up,0,2,border)
      push(p,wall,h,d,up,1,2,border);push(q,wall,h,d,up,1,2,border);push(b,wall,h,d,up,0,2,border)
      if(!back)continue
      up.negate()
      const gap=mid.addVectors(p,q).multiplyScalar(.5).sub(low).dot(flank)
      push(low,up,h,d,flank,gap,1,border);push(q,up,h,d,flank,0,1,border);push(p,up,h,d,flank,0,1,border)
    }
  }
  const geometry=new T.BufferGeometry()
  const add=(name,data,size)=>geometry.setAttribute(name,new T.Float32BufferAttribute(data,size))
  add('position',position,3);add('normal',normal,3);add('hub',hub,3);add('dice',dice,4);add('edge',edges,4);add('kind',kind,2)
  return geometry
}

// Glass dust: tiny three-cornered chips that every blow throws again.
export function chips(rng,count,size){
  return Array.from({length:count},()=>{
    const a=rng()*6.28,s=size*(.35+rng()*rng()*1.5)
    const corner=k=>[Math.cos(a+k)*s*(.5+rng()),Math.sin(a+k)*s*(.4+.5*rng())]
    return {poly:[corner(0),corner(2.1),corner(4.2)],chip:true}
  })
}
