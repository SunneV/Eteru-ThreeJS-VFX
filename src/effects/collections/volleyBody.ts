import * as T from 'three'
import {fletch} from '../ballistics/arrows.js'

function swordBody({variant,detail,r,tri,bar}){
  // A blade is lofted along +X. Each section carries half-width and
  // half-thickness. Shared vertices are deliberately split for hard facets.
  // UV.x records the face finish, UV.y is left available for flat triangles.
  const dawn=variant===12,royal=variant===20
  const lod=Math.min(3,Math.max(0,Math.floor(r.lod||0)))
  const fine=detail&&lod<2, sides=lod>1?6:fine?10:8
  const blade=dawn?1.57:royal?1.44:1.75
  const profile=dawn?[
    [-.21,.117,.069],[-.046,.204,.085],[.059,.146,.067],[.177,.194,.073],
    [.26,.139,.064],[.63,.151,.055],[.79,.139,.043],[.93,.051,.022],[1,0,0]
  ]:royal?[
    [-.21,.123,.064],[-.045,.24,.093],[.08,.226,.083],[.129,.161,.071],
    [.19,.197,.073],[.69,.176,.059],[.82,.158,.053],[.89,.083,.027],[1,0,0]
  ]:[
    [-.21,.113,.067],[.01,.159,.077],[.16,.101,.056],[.58,.079,.047],
    [.64,.162,.065],[.68,.125,.061],[.72,.143,.057],[.92,.059,.028],[1,0,0]
  ]
  const rings=profile.map(([x,w,h])=>[x<0?x:x*blade,w,h])
  const seams=[[0,.59],[.069,.6],[.164,.61],[.287,1],[.704,.72],[1,.008]]
  const quad=(a,b,c,d,mat)=>{tri(a,b,c,mat);tri(c,b,d,mat)}
  for(const sy of [-1,1])for(const sz of [-1,1]){
    const face=([x,w,h]:readonly number[],j)=>[x,w*sy*seams[j][0],h*sz*seams[j][1]]
    for(let i=1;i<rings.length;i++)for(let j=0;j<seams.length-1;j++){
      const a=rings[i-1],b=rings[i],m=[2,1,3,4,5][j]
      const p=face(a,j),q=face(a,j+1),u=face(b,j),v=face(b,j+1)
      tri(p,q,u,m)
      if(b[1])tri(u,q,v,m)
    }
  }
  // Diamond-section swept metal quillons, tapered to a separate point.
  // A section is [x, |y|, in-plane radius, depth]. Cross sections are
  // perpendicular to the local path instead of parallel to the blade.
  function quillon(points,side,metal=6){
    const loops=points.map(([x,y,w,z],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
      const l=Math.hypot(b[1]-a[1],b[0]-a[0])
      const dx=w*(b[1]-a[1])/l,dy=w*(a[0]-b[0])/l
      return [[x-dx,(y-dy)*side,0],[x-.2*dx,(y-.2*dy)*side,z],
        [x+dx,(y+dy)*side,0],[x-.2*dx,(y-.2*dy)*side,-z]]
    })
    for(let i=1;i<loops.length;i++)for(let j=0;j<4;j++){
      const a=loops[i-1],b=loops[i],k=(j+1)%4,m=j===0||j===3?metal:metal===6?7:6
      tri(a[j],a[k],b[j],m)
      if(points[i][2])tri(b[j],a[k],b[k],m)
    }
  }
  for(const s of [-1,1]){
    quillon(dawn?[
      [-.222,0,.079,.085],[-.228,.16,.098,.091],[-.188,.31,.063,.065],[-.058,.465,.05,.044],[.139,.575,0,0]
    ]:royal?[
      [-.22,0,.12,.113],[-.24,.19,.102,.094],[-.272,.32,.073,.079],[-.238,.452,.089,.057],[-.078,.552,0,0]
    ]:[
      [-.206,0,.101,.083],[-.191,.157,.068,.071],[-.232,.26,.061,.061],[-.356,.402,.043,.039],[-.56,.511,0,0]
    ],s)
    quillon([[-.193,.046,.069,.096],[-.112,.187,.055,.079],[.027,.255,.047,.063],
      [dawn?.281:royal?.212:.362,dawn?.411:royal?.336:.263,0,0]],s,7)
    quillon([[-.23,.09,.059,.071],[-.347,.175,.057,.058],[-.407,.25,.04,.034],
      [dawn?-.392:royal?-.541:-.661,dawn?.413:.322,0,0]],s)
    // Raised vine inlay on each face runs behind the jewel bezel.
    if(lod<3)for(const z of [-1,1]){
      const leaf=(x,y,h)=>[x,y*s,h*z]
      const P=leaf(-.182,.03,.111),A=leaf(.044,.144,.078),B=leaf(.104,.091,.092)
      const C=leaf(.347,.037,.074),D=leaf(.104,.068,.089),E=leaf(.023,.096,.088)
      quad(P,A,E,B,6);quad(E,B,D,C,10)
      if(fine){
        tri(leaf(.14,.059,.088),leaf(.238,.015,.066),leaf(.447,.015,.064),10)
        tri(leaf(-.054,.16,.071),leaf(.071,.169,.054),leaf(.213,.13,.057),7)
      }
    }
  }
  // Faceted settings are mirrored on both faces so they remain legible
  // during a roll. The inner stone uses its own coloured enamel finish.
  function jewel(center,width,height,depth,facets=6){
    for(const s of [-1,1]){
      const ring=(i,a,b)=>[center+width*a*Math.cos(i*2*Math.PI/facets),height*a*Math.sin(i*2*Math.PI/facets),s*depth*b]
      for(let j=0;j<facets;j++){
        quad(ring(j,1,.38),ring(j+1,1,.38),ring(j,.73,.77),ring(j+1,.73,.77),j%2?7:6)
        quad(ring(j,.73,.77),ring(j+1,.73,.77),ring(j,.57,.81),ring(j+1,.57,.81),10)
        tri(ring(j,.57,.81),ring(j+1,.57,.81),[center,0,s*depth],8)
      }
    }
  }
  bar({ax:-.866,bx:-.328,ay:.057,by:.074,az:.054,bz:.071,sides,material:9})
  bar({ax:-.39,bx:-.349,ay:.075,by:.088,az:.073,bz:.083,sides,material:6})
  bar({ax:-.348,bx:-.289,ay:.085,by:.133,az:.085,bz:.119,sides,material:7})
  bar({ax:-.289,bx:-.108,ay:.133,by:.111,az:.117,bz:.093,sides,material:6})
  bar({ax:-.9,bx:-.831,ay:.085,by:.061,az:.078,bz:.061,sides,material:7})
  // Helical wire over dark leather, joined along a continuous spiral.
  const turns=dawn?8:royal?7:10
  const grip=(a,x)=>{
    const rad=.062+(x+.842)*.032
    return [x,rad*Math.cos(a),rad*Math.sin(a)]
  }
  const steps=turns*(fine?10:6)
  for(let j=0;j<steps;j++){
    const a=j*2*Math.PI*turns/steps,b=(j+1)*2*Math.PI*turns/steps
    const x=-.839+.432*j/steps,y=x+.432/steps
    quad(grip(a,x),grip(a,x+.023),grip(b,y),grip(b,y+.023),10)
  }
  jewel(-.213,.199,.171,.172,royal?8:6)
  jewel(-.902,.108,.122,.115,4)
  bar({ax:-1.073,bx:-.95,ay:.002,by:.066,az:.002,bz:.067,sides:6,material:6})
  if(fine&&royal){
    for(const s of [-1,1])for(const z of [-1,1])
      for(let j=0;j<4;j++){
        const x=.41+j*.13,h=z*(.071-j*.002)
        tri([x,.049*s,h],[x+.084,.066*s,h],[x+.018,.079*s,h],10)
      }
  }
}

// All solid parts are baked once and repeated using an instance ID.
export function buildBody({r,variant,body,shape,sword,ice,knife,detail,spin,round,stone,arrow}){
  const pos=[],uvs=[]
  function tri(a,b,c,material){
    pos.push(...a,...b,...c)
    uvs.push(material,0,material,.5,material,1)
  }
  function bar({ax,bx,ay,by,az,bz,sides=6,material=.65}){
    const offset=spin?0:Math.PI/sides
    const ring=(x,ry,rz,i)=>{
      const a=i*Math.PI*2/sides+offset
      return [x,Math.cos(a)*ry,Math.sin(a)*rz]
    }
    for(let i=0;i<sides;i++){
      const a=ring(ax,ay,az,i),b=ring(ax,ay,az,i+1),c=ring(bx,by,bz,i),d=ring(bx,by,bz,i+1)
      tri(a,b,c,material);tri(c,b,d,material)
      tri([ax,0,0],b,a,material*.46);tri([bx,0,0],c,d,material*.72)
    }
  }
  function petal(from,point,far,wide,intensity){
    const a=[...from,-wide],b=[...point,0],c=[...far,0],d=[...from,wide]
    tri(a,b,c,intensity);tri(d,c,b,intensity);tri(d,b,a,intensity*.67);tri(a,c,d,intensity*.78)
  }
  if(sword){
    swordBody({variant,detail,r,tri,bar})
  }else if(round){
    const body=stone?new T.IcosahedronGeometry(.348,detail?5:1):new T.SphereGeometry(.31,detail?32:14,detail?22:9)
    const p=body.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      let s=stone?1+.16*Math.cos(17.27*x+3.1*variant)*Math.sin(29*y-7*z)+.091*Math.cos(27*z+19*x):1
      if(shape==='drop')s=.9+x*.91
      p.setXYZ(i,x*(shape==='drop'?1.65:1),y*s,z*s)
    }
    body.computeVertexNormals()
    return body
  }else if(spin){
    if(shape==='crescent'){
      for(let i=0;i<20;i++){
        const a=(i/20-.5)*Math.PI*1.35,b=((i+1)/20-.5)*Math.PI*1.35
        const inner=t=>[(Math.cos(t)-.42)*.28-.073,Math.sin(t)*.43,0]
        const outer=t=>[(Math.cos(t)-.42)*.54,Math.sin(t)*.54,0]
        tri(outer(a),outer(b),inner(a),.97);tri(inner(a),outer(b),inner(b),.82)
      }
    }else{
      const n=shape==='star'?body.variant===13?5:body.variant===28?7:9:18
      const tip=shape==='star'?.57:.44
      const edge=(i,d,z=0)=>[Math.cos(i*Math.PI*2/n)*d,Math.sin(i*Math.PI*2/n)*d,z]
      for(let i=0;i<n;++i){
        const a=edge(i,.18),b=edge(i+.5,tip),c=edge(i+1,.18),d=edge(i+.64,.18,.116),e=edge(i+.64,.18,-.116)
        tri(a,b,d,.91);tri(a,e,b,.91);tri(c,d,b,.63);tri(c,b,e,.63)
        tri(a,c,d,.43);tri(a,e,c,.43)
      }
    }
  }else if(arrow){
    fletch(body.head??(body.variant===17?'bolt':'hawk'),r.lod??0,{tri,bar})
  }else if(knife){
    bar({ax:-.68,bx:-.24,ay:.058,by:.068,az:.058,bz:.068,sides:8,material:.16})
    bar({ax:-.72,bx:-.63,ay:.092,by:.092,az:.092,bz:.092,sides:8,material:.78})
    bar({ax:-.27,bx:-.18,ay:.27,by:.25,az:.081,bz:.055,sides:8,material:.82})
    bar({ax:-.18,bx:.12,ay:.13,by:.162,az:.051,bz:.041,sides:4,material:.63})
    bar({ax:.12,bx:.77,ay:.162,by:.001,az:.041,bz:.001,sides:4,material:.88})
  }else if(ice){
    bar({ax:-.68,bx:-.31,ay:.055,by:.23,az:.04,bz:.18,sides:6,material:.47})
    bar({ax:-.31,bx:.94,ay:.23,by:.001,az:.18,bz:.001,sides:6,material:.83})
    for(const sign of [-1,1]){
      petal([-.31,0],[-.61,sign*.29],[.16,0],.115,.62)
      petal([-.18,0],[-.29,sign*.21],[.59,0],.072,.96)
    }
  }else{
    const pale=shape==='dagger'||shape==='needle'
    const spike=shape==='spike'||shape==='shard'||shape==='thorn'
    const w=spike?.256:shape==='needle'?.045:pale?.123:.161
    const len=pale?.51:spike?.55:.84
    bar({ax:-len,bx:-.16,ay:.025,by:w,az:.025,bz:w*.7,sides:spike?6:4,material:.49})
    bar({ax:-.16,bx:len,ay:w,by:.002,az:w*.7,bz:.002,sides:spike?6:4,material:.76})
    if(!spike&&shape!=='needle'){
      bar({ax:-.38,bx:-.24,ay:.069,by:.081,az:.069,bz:.081,sides:8,material:.12})
      for(const sign of [-1,1])petal([-.18,0],[-.34,sign*.29],[.2,0],.079,.8)
    }
    if(shape==='thorn'||shape==='spike'){
      for(let i=0;i<4;i++){
        const sign=i%2?1:-1
        petal([-.29+.085*i,0],[-.39+.08*i,sign*(.26+.032*i)],[.18,0],.087,.86)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geo.computeVertexNormals()
  return geo
}
