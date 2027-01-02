import * as T from 'three'
import {fused,put} from '../../core/solid.js'

// The plan of the house in metres. Columns stand on x=±SIDE every BAY.
export const SIDE=12.25,WALL=22,BAY=12,BAYS=8,END=BAY*BAYS/2,SPRING=15.75,RISE=7.6,BREAK=7.4
const lathe=(rows,n=24)=>new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),n)
export const columnsAt=()=>{
  const list=[]
  for(let i=1;i<BAYS;i++)for(const side of [-1,1])list.push([side*SIDE,i*BAY-END])
  return list
}

// Pointed arch: 1 over the middle, 0 at the pillars.
export const pointed=u=>{
  const c=.28,k=(1+c)**2,x=Math.min(1,Math.abs(u))+c
  return Math.sqrt(Math.max(0,k-x*x)/(k-c*c))
}
const aisle=(WALL-SIDE)/2
export function vaultAt(x,z){
  const inside=Math.abs(x)<=SIDE,u=inside?x/SIDE:(Math.abs(x)-SIDE-aisle)/aisle
  const cell=((z+END)%BAY+BAY)%BAY/BAY*2-1
  return SPRING+RISE*Math.max(pointed(u),pointed(cell))
}

function shaft(low,high,r){
  const parts=[put(new T.CylinderGeometry(r*.80,r*.80,high-low,20,1,true),{at:[0,(low+high)/2,0]})]
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+Math.PI/8,s=i%2?.17:.235
    parts.push(put(new T.CylinderGeometry(s,s,high-low,10,1,true),{at:[Math.cos(a)*r*.90,(low+high)/2,Math.sin(a)*r*.90]}))
  }
  return parts
}
export function columnLow(){
  const step=(y,h,w)=>put(new T.CylinderGeometry(w,w,h,8),{at:[0,y+h/2,0],turn:[0,Math.PI/8,0]})
  const ring=y=>put(new T.TorusGeometry(1.08,.10,8,32),{at:[0,y,0],turn:[Math.PI/2,0,0]})
  return fused([step(0,.42,1.95),step(.42,.34,1.72),lathe([[1.62,.76],[1.62,.86],[1.44,.98],[1.50,1.10],[1.24,1.24],[1.30,1.36],[1.10,1.46],[1.02,1.60]],32),...shaft(1.4,BREAK,1),ring(4.4),ring(BREAK-.06)])
}
export function columnHigh(){
  const parts=[...shaft(0,SPRING-BREAK-1.7,1),put(new T.TorusGeometry(1.08,.10,8,32),{at:[0,3.4,0],turn:[Math.PI/2,0,0]}),...capital(SPRING-BREAK-1.75)]
  return fused(parts)
}
export function capital(y){
  const parts=[lathe([[1.00,y],[1.12,y+.05],[1.00,y+.14],[1.05,y+.5],[1.36,y+1.1],[1.62,y+1.34],[1.62,y+1.42],[1.74,y+1.46],[1.74,y+1.75]],8)]
  // Two rows of leaves that curl outwards.
  for(let row=0;row<2;row++)for(let i=0;i<12;i++){
    const a=(i+row*.5)*Math.PI/6,leaf=new T.SphereGeometry(1,8,8),p=leaf.attributes.position
    for(let k=0;k<p.count;k++){
      const u=p.getY(k)*.5+.5
      p.setXYZ(k,p.getX(k)*.17*(1.15-.6*u),u*.62,p.getZ(k)*.05+.34*u**3+.02)
    }
    leaf.computeVertexNormals()
    parts.push(put(leaf,{at:[Math.sin(a)*(1.03+.13*row),y+.12+.48*row,Math.cos(a)*(1.03+.13*row)],turn:[0,a,0],size:[1.15,1.05,1]}))
  }
  return parts
}
// One course of a broken shaft and the torn top of what still stands.
export function drum(height){
  const geo=fused([...shaft(-height/2,height/2,1),put(new T.CircleGeometry(.98,20),{at:[0,height/2,0],turn:[-Math.PI/2,0,0]}),put(new T.CircleGeometry(.98,20),{at:[0,-height/2,0],turn:[Math.PI/2,0,0]})]),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),end=y>0?1:-1
    p.setY(i,y+end*(.13*Math.sin(a*3+end)+.09*Math.sin(a*7+2*end)+.05*Math.sin(a*13)))
  }
  geo.computeVertexNormals()
  return geo
}

export function vaultSheet(){
  const across=112,along=BAYS*22,geo=new T.PlaneGeometry(1,1,across,along),p=geo.attributes.position
  for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
    const x=-WALL+2*WALL*i/across,z=-END+2*END*j/along
    p.setXYZ(j*(across+1)+i,x,vaultAt(x,z)+.02,z)
  }
  geo.computeVertexNormals()
  return geo
}
export function vaultRibs(){
  const parts=[],tube=(points,r,n=26)=>parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),n,r,7))
  const over=(ax,az,bx,bz,n=16)=>Array.from({length:n+1},(_,i)=>{const f=i/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f;return [x,vaultAt(x*.9999,z)-.12,z]})
  for(let i=0;i<=BAYS;i++){
    const z=-END+i*BAY,edge=z+(i===BAYS?-.02:.02)
    tube(over(-SIDE,edge,0,edge),.42);tube(over(0,edge,SIDE,edge),.42)
    for(const s of [-1,1]){tube(over(s*(SIDE+.01),edge,s*(SIDE+aisle),edge,10),.30,16);tube(over(s*(SIDE+aisle),edge,s*(WALL-.01),edge,10),.30,16)}
    if(i===BAYS)break
    for(const s of [-1,1]){
      tube(over(s*SIDE*.9995,z+.02,s*.02,z+BAY/2),.20)
      tube(over(s*SIDE*.9995,z+BAY-.02,s*.02,z+BAY/2),.20)
      tube(over(s*(SIDE-.01),z+.02,s*(SIDE-.01),z+BAY/2,10),.36,16);tube(over(s*(SIDE-.01),z+BAY/2,s*(SIDE-.01),z+BAY-.02,10),.36,16)
      tube(over(s*(SIDE+.02),z+.02,s*(SIDE+aisle),z+BAY/2,10),.17,16);tube(over(s*(SIDE+.02),z+BAY-.02,s*(SIDE+aisle),z+BAY/2,10),.17,16)
      tube(over(s*(WALL-.02),z+.02,s*(SIDE+aisle),z+BAY/2,10),.17,16);tube(over(s*(WALL-.02),z+BAY-.02,s*(SIDE+aisle),z+BAY/2,10),.17,16)
    }
    tube([[0,vaultAt(0,z)-.1,z],[0,vaultAt(0,z+BAY/2)-.1,z+BAY/2],[0,vaultAt(0,z+BAY)-.1,z+BAY-.01]],.16,10)
  }
  return fused(parts)
}
export function bosses(){
  const parts=[]
  for(let i=0;i<BAYS*2+1;i++){
    const z=-END+i*BAY/2,y=vaultAt(0,Math.min(END-.01,z))-.34
    parts.push(put(new T.SphereGeometry(.42,14,8),{at:[0,y,z],size:[1,.45,1]}),put(new T.TorusGeometry(.52,.09,8,24),{at:[0,y+.05,z],turn:[Math.PI/2,0,0]}))
  }
  return fused(parts)
}

function archPath(shape,x,low,spring,w,steps=14){
  const top=w*1.25
  shape.moveTo(x-w,low)
  shape.lineTo(x+w,low)
  for(let i=0;i<=steps*2;i++){const u=1-i/steps;shape.lineTo(x+w*u,spring+top*pointed(u))}
  shape.closePath()
  return spring+top
}
export const OPENING={sill:3.9,spring:12.9,half:3.7}
// One bay of the outer wall, seen from inside; its face lies at z=0.
export function wallBay(){
  const shape=new T.Shape(),h=vaultAt(WALL-.05,0)+RISE,hole=new T.Path()
  shape.moveTo(-BAY/2,0);shape.lineTo(BAY/2,0);shape.lineTo(BAY/2,h);shape.lineTo(-BAY/2,h);shape.closePath()
  archPath(hole,0,OPENING.sill,OPENING.spring,OPENING.half)
  shape.holes.push(hole)
  const panel=new T.ExtrudeGeometry(shape,{depth:1.1,bevelEnabled:false,curveSegments:6})
  panel.translate(0,0,-1.1)
  const parts:T.BufferGeometry[]=[panel]
  // Two orders of moulding round the opening, a sill, a string course.
  const jamb=(w,r,z)=>{
    const points=[[-w,OPENING.sill,z],[-w,OPENING.spring*.6,z],[-w,OPENING.spring,z]]
    for(let i=1;i<20;i++){const u=-1+i/10;points.push([w*u,OPENING.spring+OPENING.half*1.25*pointed(u)+(w-OPENING.half),z])}
    points.push([w,OPENING.spring,z],[w,OPENING.spring*.6,z],[w,OPENING.sill,z])
    return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)),false,'catmullrom',.12),70,r,7)
  }
  parts.push(jamb(OPENING.half+.05,.17,-.42),jamb(OPENING.half+.42,.23,.02),put(new T.BoxGeometry(BAY-2.3,.34,.95),{at:[0,OPENING.sill-.1,.12]}),put(new T.BoxGeometry(BAY,.24,.46),{at:[0,.95,.1]}),put(new T.BoxGeometry(BAY,.95,.34),{at:[0,.47,.1]}))
  // Blind arches under the sill.
  for(let i=0;i<5;i++){
    const x=(i-2)*1.86,points=[]
    for(let k=0;k<=12;k++){const u=-1+k/6;points.push(new T.Vector3(x+.78*u,2.42+.88*pointed(u),.10))}
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.09,6),put(new T.CylinderGeometry(.09,.09,1.4,8),{at:[x-.86,1.72,.12]}),put(new T.CylinderGeometry(.09,.09,1.4,8),{at:[x+.86,1.72,.12]}))
  }
  // Half a shaft against the wall that carries the vault.
  parts.push(put(new T.CylinderGeometry(.55,.55,SPRING,14,1,true),{at:[-BAY/2,SPRING/2,.2]}),put(new T.CylinderGeometry(.95,.55,1.2,14),{at:[-BAY/2,SPRING-.4,.2]}))
  return fused(parts)
}
export function tracery(){
  const parts=[],bar=(points,r=.10)=>parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q,0)),false,'catmullrom',.2),22,r,6))
  for(const s of [-1,1])bar([[s*1.233,OPENING.sill],[s*1.233,9],[s*1.233,OPENING.spring+.2]],.13)
  for(let i=-1;i<=1;i++){const top=OPENING.spring+(i?0:.7),row=[];for(let k=0;k<=10;k++){const u=-1+k/5;row.push([i*2.466+1.2*u,top-.9+1.15*pointed(u)])}bar(row)}
  const y=OPENING.sill+10.9
  parts.push(put(new T.TorusGeometry(1.78,.12,7,36),{at:[0,y,0]}))
  for(let i=0;i<6;i++){const a=i*Math.PI/3;parts.push(put(new T.TorusGeometry(.62,.07,6,16),{at:[Math.cos(a)*1.02,y+Math.sin(a)*1.02,0]}))}
  for(const y of [6,8.2,10.4])parts.push(put(new T.CylinderGeometry(.035,.035,7.2,6),{at:[0,y,0],turn:[0,0,Math.PI/2]}))
  return fused(parts)
}
export function pane(){
  const shape=new T.Shape(),{sill,spring,half}=OPENING
  archPath(shape,0,sill,spring,half)
  const geo=new T.ShapeGeometry(shape,6),p=geo.attributes.position,uv=geo.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(half*2)+.5,(p.getY(i)-sill)/13.6)
  return geo
}
export const ROSE={y:13.3,r:7.1}
// The wall behind the choir with the great rose, and the plain one opposite.
export function endWall(open=true){
  const shape=new T.Shape(),top=SPRING+RISE+1
  shape.moveTo(-WALL,0);shape.lineTo(WALL,0);shape.lineTo(WALL,top);shape.lineTo(-WALL,top);shape.closePath()
  if(open){
    const hole=new T.Path()
    hole.absarc(0,ROSE.y,ROSE.r,0,Math.PI*2)
    shape.holes.push(hole)
    for(let i=-4;i<=4;i++){const low=new T.Path();archPath(low,i*1.5,1.9,4.1,.58,8);shape.holes.push(low)}
    for(const s of [-1,1])for(const x of [8.7,16.8]){const tall=new T.Path();archPath(tall,s*x,4.6,x>10?12:14,1.15,10);shape.holes.push(tall)}
  }
  const wall=new T.ExtrudeGeometry(shape,{depth:1.4,bevelEnabled:false,curveSegments:40})
  wall.translate(0,0,-1.4)
  if(!open)return wall
  const parts=[wall],ring=(r,w,z)=>parts.push(put(new T.TorusGeometry(r,w,9,80),{at:[0,ROSE.y,z]}))
  ring(ROSE.r+.05,.30,.04);ring(ROSE.r+.62,.20,.10);ring(ROSE.r+1.05,.12,.05);ring(ROSE.r*.60,.10,-.5);ring(ROSE.r*.80,.10,-.5);ring(ROSE.r*.16,.13,-.5)
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6,mid=(ROSE.r*.60+ROSE.r*.16)/2
    parts.push(put(new T.CylinderGeometry(.075,.075,ROSE.r*.44,7),{at:[Math.cos(a)*mid,ROSE.y+Math.sin(a)*mid,-.5],turn:[0,0,a-Math.PI/2]}))
  }
  for(let i=0;i<24;i++){const a=i*Math.PI/12;parts.push(put(new T.TorusGeometry(.082*ROSE.r,.06,6,18),{at:[Math.cos(a)*ROSE.r*.70,ROSE.y+Math.sin(a)*ROSE.r*.70,-.5]}))}
  parts.push(put(new T.BoxGeometry(2*WALL,.5,.9),{at:[0,6.0,.2]}),put(new T.BoxGeometry(2*SIDE,.36,.7),{at:[0,1.7,.2]}))
  return fused(parts)
}
// Panes of the small lights in the end wall, one mesh.
export function endPanes(){
  const parts=[],add=(x,low,spring,w,n)=>{
    const shape=new T.Shape(),top=archPath(shape,x,low,spring,w,n),geo=new T.ShapeGeometry(shape,4),p=geo.attributes.position,uv=geo.attributes.uv
    for(let i=0;i<p.count;i++)uv.setXY(i,.5+(p.getX(i)-x)/7.4*(w>1?1:1.2),(p.getY(i)-low)/(top-low)*(w>1?.62:.2)+.02)
    parts.push(geo)
  }
  for(let i=-4;i<=4;i++)add(i*1.5,1.9,4.1,.58,8)
  for(const s of [-1,1])for(const x of [8.7,16.8])add(s*x,4.6,x>10?12:14,1.15,10)
  return fused(parts)
}
export function choirSteps(){
  const parts=[]
  for(let i=0;i<4;i++)parts.push(put(new T.BoxGeometry(2*SIDE-1.4-i*1.6,.26,8.4-i*1.25),{at:[0,.13+.26*i,-END+4.2-i*.62]}))
  // The altar and its canopy.
  parts.push(put(new T.BoxGeometry(5.2,1.35,1.7),{at:[0,1.7,-END+3]}),put(new T.BoxGeometry(5.7,.22,2.1),{at:[0,2.46,-END+3]}))
  return fused(parts)
}
