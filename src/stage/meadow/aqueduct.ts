import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {fused,put} from '../../core/solid.js'
import {smooth} from '../stageProgress.js'
import {cutStone} from '../stone.js'
import {delayed,flightOf,pieces,resting,rockGeometry} from '../ruin.js'
import {landChunk} from './land.js'

// The aqueduct is laid block by block: piers in courses, arches of wedge
// stones, spandrels, a cornice and an upper arcade. Every block knows when it
// breaks loose, so what stands and what falls is the same stone.
const COURSES=10,WEDGES=17,TURN=-.12

// A dressed block one metre wide, its edges worn off.
function dressed(edge=.045){
  const geo=new T.BoxGeometry(1,1,1,3,3,3).toNonIndexed(),p=geo.attributes.position,at=[0,0,0]
  for(let i=0;i<p.count;i++){
    for(let k=0;k<3;k++)at[k]=Math.abs(p.array[i*3+k])>.4?Math.sign(p.array[i*3+k])*.5:Math.sign(p.array[i*3+k])*(.5-edge)
    const outer=at.filter(x=>Math.abs(x)>.49).length
    p.setXYZ(i,...at.map(x=>Math.abs(x)>.49?Math.sign(x)*(.5-(outer>1?edge*(outer-1)*.62:0)):x) as [number,number,number])
  }
  geo.computeVertexNormals()
  return geo
}
function wedge(inner,outer,angle,depth){
  const a=inner*Math.tan(angle/2)*.985,b=outer*Math.tan(angle/2)*.985,h=(outer-inner)/2,geo=dressed(.03),p=geo.attributes.position
  for(let i=0;i<p.count;i++){const v=p.getY(i)+.5;p.setXYZ(i,p.getX(i)*2*(a+(b-a)*v),(v-.5)*2*h,p.getZ(i)*depth)}
  geo.computeVertexNormals()
  return geo
}
// One bay of the upper arcade, its foot at the origin.
function smallArch(){
  const s=new T.Shape(),w=1.49,r=1.02,top=3.3,rise=1.55
  s.moveTo(-w,0);s.lineTo(-r,0);s.lineTo(-r,rise);s.absarc(0,rise,r,Math.PI,0,true);s.lineTo(r,0);s.lineTo(w,0);s.lineTo(w,top);s.lineTo(-w,top);s.closePath()
  const geo=new T.ExtrudeGeometry(s,{depth:1.5,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:1,curveSegments:10})
  return geo.translate(0,-top/2,-.75)
}

export function createAqueduct(group,land,{seed,arches,span,height,x:X,z:Z,times,flowerAt}){
  const random=lcg(seed+13),lots={block:[],wedge:[],bay:[]},total=arches*span,R=span*.4,pierHigh=height-R-1.1,frame=new T.Matrix4().makeRotationY(TURN).setPosition(X,0,Z),turned=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),TURN)
  // Where the mages stand, where one of them runs, and where the lens goes.
  const run=(x,z)=>{const k=Math.max(0,Math.min(1,((12-x)*12+(z+3.2)*6.4)/185));return Math.hypot(x-12+12*k,z+3.2-6.4*k)}
  const inTheWay=([x,,z])=>Math.hypot((x+1.4)*.8,z-3.4)<6.6||run(x,z)<3||Math.hypot(x-flowerAt[0],z-flowerAt[2])<3
  const point=new T.Vector3(),axisZ=new T.Vector3(0,0,1),spin=()=>[(random()-.5)*5,(random()-.5)*4,(random()-.5)*5]
  const ground=(x,z)=>land.heightAt(x,z)
  // The cut of the red beam, in the plane of the wall.
  const cut={from:[span*1.15,height*.05],to:[-span*.65,height*.98]},cutD=[cut.to[0]-cut.from[0],cut.to[1]-cut.from[1]],cutL=cutD[0]**2+cutD[1]**2
  function lay(kind,local,size,{roll=0,at=undefined,push=undefined,late=0,fixed=false,room=.46}){
    point.set(...local as [number,number,number]).applyMatrix4(frame)
    const place=point.toArray(),turn=turned.clone().multiply(new T.Quaternion().setFromAxisAngle(axisZ,roll))
    const k=Math.max(0,Math.min(1,((local[0]-cut.from[0])*cutD[0]+(local[1]-cut.from[1])*cutD[1])/cutL)),off=Math.hypot(local[0]-cut.from[0]-cutD[0]*k,local[1]-cut.from[1]-cutD[1]*k)
    let hot=[times.cut+(times.break-times.cut)*k,Math.max(0,1-off/1.25)]
    if(at===times.pillar)hot=[at,Math.max(hot[1]*.2,Math.max(0,1-Math.hypot(place[0]-20.8,place[1]-2.8)/8))]
    const wild=()=>(random()-.5)
    if(fixed||at==null){lots[kind].push({from:Infinity,before:true,size,hot,flight:resting(place,turn)});return}
    const throwIt=()=>delayed(late,{at:place,turn,velocity:push(place,wild),spin:spin(),reach:Math.min(...size)*room,ground,bounce:.18,grip:.55})
    lots[kind].push({from:at,before:true,size,hot,flight:clearOf(throwIt)})
  }
  function clearOf(make){
    let fly=make()
    for(let i=0;i<9&&inTheWay(fly.last);i++)fly=make()
    return fly
  }
  const drop=(p,wild)=>[wild()*2.6,wild()*2,1.1+2.6*random()]
  const blast=(cx,cy,cz,force,lift,fall)=>(p,wild)=>{
    const d=[p[0]-cx,p[1]-cy,p[2]-cz],l=Math.hypot(...d)||1,f=force/(1+l/fall)*(.7+.6*random())
    return [d[0]/l*f+wild()*3,Math.abs(d[1]/l)*f*.5+lift*(.4+random()),d[2]/l*f+wild()*3]
  }
  const storm=blast(-1,0,-5,34,7,26),wave=p=>Math.hypot(p[0]+1,p[2]+5)/42
  // Which part goes when. The rest waits for the great fire.
  const spanFate=a=>a===3?{at:times.break,push:drop,late:0}:a===2?{at:times.break,push:drop,late:.42}:a===4?{at:times.pillar,push:drop,late:.34}:a===5?{at:times.pillar,push:drop,late:.22}:null
  const pierFate=p=>p===3?{at:times.break,push:drop,late:.30,keep:5}:p===5?{at:times.pillar,push:blast(20.8,1.6,-16.6,21,5,6),late:0,keep:1}:p===4?{at:times.scorch,push:blast(4.5,0,-13.5,15,2,9),late:.42,keep:6}:null
  const fate=(f,local,row=0)=>{
    if(f)return {...f,late:f.late+row}
    point.set(...local as [number,number,number]).applyMatrix4(frame)
    return {at:times.full,push:storm,late:wave(point.toArray())+.05*random()}
  }
  for(let p=0;p<=arches;p++){
    const px=-total/2+p*span,f=pierFate(p),low=1+Math.floor(random()*3),high=pierHigh/COURSES
    lay('block',[px,.32,0],[2.85,.9,3.4],{fixed:true})
    for(let c=0;c<COURSES;c++){
      const v=c/COURSES,w=2.26-.30*v,d=2.86-.30*v,y=.72+(pierHigh-.72)*(c+.5)/COURSES,cutAt=c%2?.40:.60,late=(COURSES-c)*.018
      for(const s of [0,1]){
        const bw=w*(s?1-cutAt:cutAt),bx=px-w/2+(s?w*cutAt+bw/2:bw/2),local=[bx,y,(random()-.5)*.05],size=[bw-.02,(pierHigh-.72)/COURSES-.015,d+(random()-.5)*.09]
        if(c<low)lay('block',local,size,{fixed:true})
        else if(f&&c<f.keep)lay('block',local,size,fate(null,local))
        else lay('block',local,size,fate(f,local,late))
      }
    }
    const cap=[px,pierHigh+.18,0]
    lay('block',cap,[2.5,.42,3.05],fate(f,cap,.02))
  }
  const angle=Math.PI/WEDGES,inner=R-.05,outer=R+.78
  for(let a=0;a<arches;a++){
    const cx=-total/2+(a+.5)*span,f=spanFate(a),y0=pierHigh+.38
    for(let k=0;k<WEDGES;k++){
      const t=(k+.5)*angle,mid=(inner+outer)/2,local=[cx+Math.cos(t)*mid,y0+Math.sin(t)*mid,0]
      lay('wedge',local,[1,1,1],{...fate(f,local,.028*Math.abs(k-8)),roll:t-Math.PI/2})
    }
    const top=R+1.32,rows=7,h=top/rows
    for(let r=0;r<rows;r++){
      const y=(r+.5)*h,low=Math.max(0,y-h*.30),from=low<outer?Math.sqrt(outer**2-low**2):0,width=span/2-from
      if(width<.2)continue
      const n=Math.max(1,Math.round(width/1.45))
      for(const s of [-1,1])for(let i=0;i<n;i++){
        const bw=width/n,local=[cx+s*(from+bw*(i+.5)),y0+y,(random()-.5)*.05]
        lay('block',local,[bw-.02,h-.015,2.42+(random()-.5)*.07],fate(f,local,.10+.02*r))
      }
    }
    for(let i=0;i<4;i++){
      if(a===0&&i<1||a===arches-1&&i>2)continue
      const local=[cx+(i-1.5)*span/4,y0+top+.17,0]
      lay('block',local,[span/4-.02,.34,3.0+(random()-.5)*.1],fate(f,local,.14))
    }
    for(let i=0;i<3;i++){
      if(a===0&&i<2||a===arches-1&&i>0||a===1&&i===1||a===4&&i===2)continue
      const local=[cx+(i-1)*span/3,y0+top+.34+1.65,0],slab=[local[0],local[1]+1.84,0]
      lay('bay',local,[1,1,1],{...fate(f,local,.18+.05*i),room:.42})
      if(random()>.22)lay('block',slab,[span/3-.03,.36,2.1],fate(f,slab,.24+.05*i))
    }
  }
  // Old falls lie in the grass before anything happens.
  const inverse=frame.clone().invert()
  for(let i=0;i<34;i++){
    const a=random()*6.2832,x=-26+66*random(),z=-19+5*random()*Math.sign(random()-.4),s=.45+.75*random()
    point.set(x,ground(x,z)+s*.12,z).applyMatrix4(inverse)
    lay('block',point.toArray(),[s*1.5,s*.8,s],{...fate(null,point.toArray()),roll:(a%1-.5)*.7})
  }
  // What the break throws high above the wall, for the leap among the stones.
  const flying=[]
  for(let i=0;i<46;i++){
    const s=.22+1.15*random()**2.2,from=times.break+random()*.10,p=[X+(random()-.5)*13,height*(.55+.45*random()),Z+2.2]
    flying.push({from,size:[s*(.9+.7*random()),s*.8,s],hot:[times.break,Math.max(0,random()-.45)],flight:clearOf(()=>flightOf({at:p,velocity:[(random()-.35)*5,11.5+6.5*random(),1.6+3.2*random()],spin:spin().map(x=>x*.6),reach:s*.45,ground,bounce:.2,grip:.5,until:9}))})
  }

  const hotHead='attribute vec2 hot;varying vec2 vHotAt;\n'
  const material=(key,extra={})=>cutStone({color:0xcdb79a,rough:.86,metal:0,dirt:0,moving:true,family:'meadow',key,uniforms:land.uniforms,light:landChunk,vertexHead:hotHead,vertex:'vHotAt=hot;',extraHead:'varying vec2 vHotAt;vec3 stoneFire;\n',
    extra:`{
      vec3 up=normalize(cross(dFdx(vPlace),dFdy(vPlace)));
      float m=lattice(vStone*2.1+3.),damp=smoothstep(3.5,.2,vPlace.y-hills(vPlace.xz));
      diffuseColor.rgb*=mix(vec3(.82,.80,.86),vec3(1.12,1.0,.84),strata(vPlace*.23));
      // Lichen, and moss where rain stays.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.44,.30)*(.7+.5*m),.55*smoothstep(.60,.72,lattice(vStone*4.3+21.))*smoothstep(.45,.6,m));
      float moss=smoothstep(.50,.72,.62*up.y+.55*strata(vStone*1.3+8.)+.30*damp-.12);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.115,.030),vec3(.19,.22,.055),m),moss*.42);
      stoneHigh+=.02*moss*m;
      vec3 b=burnt(vPlace.xz,.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.036,.038)*(.6+.9*m),b.x*(.80-.45*ash));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.35,.37)*(.7+.5*m),ash*b.x*smoothstep(.2,.7,up.y)*.8);
      float age=now-vHotAt.x,glow=step(0.,age)*vHotAt.y*exp(-age*.5),crust=lattice(vStone*3.4+30.);
      vec2 skin=vStone.xz+vStone.y*vec2(.7,1.3);
      // Molten where it was hit, then a net of glowing cracks, then dark.
      float melt=smoothstep(.72,1.,glow)*smoothstep(.30,.60,crust);
      stoneFire=embers(skin*1.25,max(min(1.,glow*1.25),b.y*.62*(1.-ash)),crust,1.)+vec3(1.,.50,.15)*melt*2.4;
      diffuseColor.rgb*=1.-.6*min(1.,glow*2.);
    }`,shine:'totalEmissiveRadiance+=stoneFire;',...extra})
  const mats=material('laid')
  const show=(geo,items,name)=>{
    const lot=pieces(group,geo,mats,items,{name})
    geo.setAttribute('hot',new T.InstancedBufferAttribute(Float32Array.from(items.flatMap(i=>i.hot)),2))
    return lot
  }
  const held=[show(dressed(),lots.block,'aqueduct_blocks'),show(wedge(inner,outer,angle,2.62),lots.wedge,'aqueduct_wedges'),show(smallArch(),lots.bay,'aqueduct_arcade'),show(rockGeometry(seed%97+4,8),flying,'aqueduct_flying')]

  // The slab the leap lands on: a piece of the channel with its courses.
  const parts=[put(dressed(),{at:[0,.68,0],size:[4.5,.52,2.9]})]
  for(let r=0;r<3;r++)for(let i=0;i<3-(r>1?1:0);i++)parts.push(put(dressed(),{at:[(i-1+.5*Number(r>1))*1.38+(random()-.5)*.12,.08-r*.66,(random()-.5)*.16],turn:[0,(random()-.5)*.05,(random()-.5)*.06],size:[1.36,.65,2.42-.42*r*random()]}))
  const slabGeo=fused(parts)
  slabGeo.setAttribute('own',new T.InstancedBufferAttribute(new Float32Array([.37]),1))
  slabGeo.setAttribute('hot',new T.InstancedBufferAttribute(new Float32Array([times.break,.62]),2))
  const slab=new T.InstancedMesh(slabGeo,mats,1),still=new T.Matrix4()
  slab.setMatrixAt(0,still)
  slab.name='aqueduct_parkour_boulder'
  slab.frustumCulled=false
  slab.castShadow=true
  group.add(slab)
  const spot=new T.Vector3()
  function evalParkourPos(t){
    const u=smooth((t-10.15)/1.78)
    return spot.set(10.3-1.65*u,12.95-6.25*u,-11.2+1.2*u)
  }
  // Blocks that land close together speak as one heavy fall.
  const landings=[...lots.block,...lots.bay,...lots.wedge].filter(i=>i.from<times.full&&i.flight.first>0).map(i=>i.from+i.flight.first)
  return {evalParkourPos,landings,inTheWay,
    update(t){
      for(const lot of held)lot.update(t)
      slab.visible=t>=9.3&&t<=13.6
      // After the leap it goes on falling.
      const late=Math.max(0,t-11.93),p=evalParkourPos(t)
      slab.position.set(p.x,p.y-late*(3.2+4.9*late),p.z+late*.5)
      slab.rotation.set(.12+(t-9.8)*.14+late*.5,-.28+(t-9.8)*.12,.16-.10*Math.sin((t-9.8)*1.6))
    }}
}
