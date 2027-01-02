import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {scoreBatch,set3} from '../scoreGeometry.js'

const {sin,cos,PI,max,min,abs,atan2}=Math,tau=PI*2
const gate=(u,a,b)=>T.MathUtils.smoothstep(u,a,b)
const life=(u,start,end)=>max(.00001,gate(u,start,start+6)*(1-gate(u,end-11,end)))

function rigidParts(fine){
  const batch=scoreBatch({position:3,metalPart:2}),steps=[],frames=[]
  const temp=new T.Object3D(),v=new T.Vector3(),cache=new Map()
  let body=-1
  function bone(fn){
    body=frames.length
    const obj=new T.Object3D()
    frames.push(obj.matrix)
    steps.push(t=>{fn(obj,t);obj.updateMatrix()})
  }
  function part(key,build,[metal,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0]:readonly number[]){
    if(!cache.has(key))cache.set(key,build())
    const g=cache.get(key),src=g.attributes.position
    temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);temp.updateMatrix()
    const offset=batch.reserve(src.count)
    const {position,metalPart}=batch.data,indices=batch.index
    for(let k=0;k<src.count;k++){
      v.fromBufferAttribute(src,k).applyMatrix4(temp.matrix)
      set3(position,offset+k,v.x,v.y,v.z)
      metalPart[2*(offset+k)]=body
      metalPart[2*(offset+k)+1]=metal
      if(!g.index)indices.push(offset+k)
    }
    if(g.index)for(const k of g.index.array)indices.push(offset+k)
  }
  // 0 wrought steel, 1 brass, 2 inlay, 3 sandstone, 4 oak, 5 black basalt.
  const box=(...a)=>part('box',()=>new T.BoxGeometry(1,1,1),a)
  const band=(...a)=>part('band',()=>new T.CylinderGeometry(1,1,1,fine?12:7),a)
  const stud=(...a)=>part('stud',()=>new T.IcosahedronGeometry(1,0),a)
  const rim=(radius,width,metal,x=0,y=0,z=0)=>part('rim'+radius+':'+width,
    ()=>new T.TorusGeometry(radius,width,fine?7:4,fine?72:36),[metal,x,y,z])
  function bolt(){
    band(4,-.92,0,0,.056,1.8,.056,0,0,PI/2)
    for(const x of [-1.76,-1.62,-.51,-.39])band(1,x,0,0,.083,.073,.083,0,0,PI/2)
    part('head',()=>new T.CylinderGeometry(.002,.17,.58,4),[0,-.29,0,0,1,1,1,0,0,-PI/2])
    for(const s of [-1,1]){
      box(2,-.33,s*.054,.063,.48,.027,.039,0,0,-s*.2)
      box(1,-1.42,s*.108,0,.47,.093,.017,0,0,-s*.18)
      if(fine)for(let k=0;k<6;k++)box(2,-1.65+k*.059,s*(.16-k*.012),.012,.013,.112,.017,0,0,-s*.52)
    }
  }
  return {bone,box,band,stud,rim,bolt,fine,batch,steps,frames,cache}
}

function ricochet({bone,bolt}){
  bone((obj,t)=>{
    const u=gate(t,14,31),h=min(1,max(0,(t-32)/19))
    obj.position.set(-4+4*u+2.34*h,3.9-1.66*u-2.16*h+4.4*h*(1-h),.4*(1-u)+.06+4*h*(1-h))
    obj.rotation.z=t<31?-.392:atan2(2.24-8.8*h,2.34)
    obj.scale.setScalar(.87*life(t,9,83))
  })
  bolt()
}

function gauntlets({bone,box,band,stud}){
  // Steel gauntlets meet at 25%, then split as the block recoils.
  for(const s of [-1,1]){
    bone((obj,t)=>{
      const travel=gate(t,7,25),kick=gate(t,41,57)
      obj.position.set(s*(3.25-2.97*travel+(s>0?2.54* kick:1.04*kick)),2.12+travel*.1+(s>0?.51:-.67)*kick,.27)
      obj.rotation.set(-.36,s<0?.29:PI-.29,.17*s-s*kick*.56)
      obj.scale.setScalar(life(t,2,88))
    })
    box(4,-.47,0,0,1.09,.71,.67)
    for(let j=0;j<4;j++){
      const x=-1.24+j*.268
      band(0,x,0,0,.63-j*.059,.28,.59-j*.05,0,0,PI/2)
      band(1,x-.132,0,0,.66-j*.059,.046,.62-j*.05,0,0,PI/2)
      for(const z of [-1,1]){
        stud(2,x,.03,z*(.592-.05*j),.063,.063,.057)
        stud(0,x,z*.54,0,.13,.31-j*.057,.091,.13,.26,.41)
      }
    }
    for(let j=0;j<4;j++){
      const y=.32-.222*j
      box(0,.045,y,.08,.42,.192,.79)
      box(1,.216,y,.08,.079,.153,.65)
      stud(0,.082,y,.425,.153,.107,.116)
      stud(2,.221,y,.435,.047,.044,.036)
    }
    box(1,-.092,.216,.486,.46,.206,.24,0,.15,-.67)
  }
}

function crossbow({bone,bolt,box,stud}){
  bone((o,t)=>{
    o.position.set(-2.85+5.7*max(0,min(1.33,(t-31)/22)),2.1,.94)
    o.scale.setScalar(1.21*life(t,4,71))
  })
  bolt()
  bone((o,t)=>{o.position.set(-2.82,2.11,-.06);o.scale.setScalar(life(t,0,65));o.rotation.x=-.8})
  box(4,-.51,0,0,2.41,.21,.33)
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const u=(j+.5)/6
      box(j%3===0?1:4,-.73+.66*sin(u*PI),.0,s*u*1.89,.23,.22,.464,0,s*.77*cos(u*PI))
    }
    stud(1,-.72,0,s*1.9,.14,.13,.16)
  }
  for(const [x,at] of [[1,45],[2.34,52]]){
    for(const s of [-1,1]){
      bone((o,t)=>{
        const u=gate(t,at,at+23)
        o.position.set(x+.87*u,2.1+s*(.87+.47*u)-u*.64,0)
        o.rotation.set(.16*s,.64+.35*u,-u*.92*s)
        o.scale.setScalar(life(t,3,83))
      })
      box(0,0,0,0,.24,1.72,1.38)
      for(const z of [-.61,.61]){
        box(1,0,.02,z,.29,1.74,.083)
        for(const y of [-.68,.7])stud(2,-.16,y,z,.061,.061,.061)
      }
      box(1,0,s*.76,0,.28,.09,1.42)
    }
  }
}

function stoneHeap({bone,stud}){
  bone((o,t)=>o.scale.setScalar(life(t,0,94)))
  for(let j=0;j<16;j++){
    const a=j*2.39,k=1-j/17
    stud(j%3?5:3,cos(a)*(.32+k*.56),.19+.57*(1-k),.38+sin(a)*.67,.43+k*.49,.48+1.23*k,.69,a*.15,.46,-.27*cos(a))
  }
  stud(5,0,.71,.22,1.01,2.24,1.46,0,.48,-.17)
}

function tethers({bone,bolt,stud,rim},i,strokes){
  const arms=strokes.filter(s=>i===43?s.t===4:i===46?s.t===18:i===41||i===82||s.kind===1)
  for(const arm of arms.slice(0,7)){
    const {t,dt,fn}=arm
    bone((o,u)=>{
      const k=max(0,min(1,(u-t)/dt)),p=fn(k),q=fn(min(.999,k)+.001)
      o.position.set(...p)
      o.rotation.set(.24*u,.36,atan2(q[1]-p[1],q[0]-p[0]))
      o.scale.setScalar(life(u,t-1,t+dt+10)*(i===41?.81:1))
    })
    if(i===41||i===82)bolt()
    else if(i===46)stud(3,0,0,0,.69,.74,.59)
    else{
      const size=i===43?.5:.31
      stud(0,0,0,0,size,size,size)
      rim(size*.95,.034,1)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        stud(i===43?2:1,cos(a)*size,sin(a)*size,0,.15,.06,.062,0,0,a)
      }
    }
  }
}

function wheels({bone,box,band,stud,rim},i){
  for(const s of i===48?[-1,1]:[-1]){
    bone((o,t)=>{
      const u=gate(t,34,57)
      o.position.set(s*1.56*(1-u),i===47?1:1.62+.62*u,.11)
      o.rotation.set(.04,.27*s,.129*t*s)
      o.scale.setScalar(life(t,0,i===47?38:68))
    })
    if(i===47){
      band(4,0,0,0,.96,1.31,.96,PI/2)
      for(const z of [-.61,.62])rim(.94,.057,1,0,0,z)
    }else{
      rim(1.33,.102,0);rim(1.23,.047,1)
      for(let j=0;j<12;j++){
        const a=j*tau/12
        box(4,.59*cos(a),.59*sin(a),0,1.27,.063,.13,0,0,a)
        stud(0,1.43*cos(a),1.43*sin(a),0,.41,.13,.064,0,0,a+.36)
      }
    }
    stud(1,0,0,.13,.26,.26,.35)
  }
}

function armillary({bone,box,stud,rim,fine}){
  // A nested brass armillary with an etched central star and orbital pins.
  for(let j=0;j<5;j++){
    const radius=2.06-.078*j
    bone((o,t)=>{
      const u=gate(t,43,59)
      o.position.set(0,2.24-.38*u,0)
      o.rotation.set(j+.11*sin(t*.06+j)+u*.57,0,.21*j+.41*u,'ZXY')
      o.scale.setScalar(life(t,4+4*j,78-1.5*j))
    })
    rim(radius,.049,1);rim(radius-.088,.017,2)
    const n=fine?44:22
    for(let k=0;k<n;k++){
      const a=tau*k/n,x=cos(a),y=sin(a)
      box(k%4?1:2,x*(radius-.11),y*(radius-.11),0,k%4?.13:.24,.038,.045,0,0,a)
      if(k%11===0)stud(1,x*radius,y*radius,0,.142,.142,.142)
    }
  }
  bone((o,t)=>{o.position.set(0,2.24,0);o.rotation.z=t*.056;o.scale.setScalar(life(t,13,69))})
  rim(.69,.069,1);rim(.57,.019,2)
  stud(0,0,0,0,.46,.46,.46)
  for(let j=0;j<12;j++){
    const a=tau*j/12
    stud(j%2?1:2,.77*cos(a),.77*sin(a),0,j%2?.28:.65,.106,.1,0,0,a)
  }
}

const propsByVariant=new Map<number,(parts:ReturnType<typeof rigidParts>,variant:number,strokes:unknown)=>void>([
  [1,ricochet],[24,gauntlets],[44,crossbow],[77,stoneHeap],[91,armillary],
  [41,tethers],[43,tethers],[46,tethers],[82,tethers],[47,wheels],[48,wheels]
])

function contacts({bone,box,stud,rim,band,fine},i,hits,wards){
  // Riveted shield faces follow the opening and withdrawal of each ward.
  for(const [t,o,rad,n,angle] of wards.slice(0,6)){
    if(i===24)continue
    bone((a,u)=>{
      a.position.set(o[0],o[1],o[2]-.34)
      a.rotation.y=(i===1?-.61:.16)+.31*gate(u,t+26,t+50)
      a.rotation.z=angle
      a.scale.setScalar(rad*life(u,t,t+53))
    })
    band(0,0,0,0,.94,.13,.94,PI/2)
    rim(.9,.061,1);rim(.704,.017,2);rim(.31,.038,1)
    stud(1,0,0,.11,.286,.286,.22)
    for(let j=0;j<n*2;j++){
      const a=tau*j/(n*2)
      box(j%2?1:2,.552*cos(a),.552*sin(a),.078,.41,.026,.034,0,0,a)
      stud(1,.812*cos(a),.812*sin(a),.08,.054,.054,.061)
    }
  }
  // A staggered bed of actual fractured stones under each ground strike.
  for(const [t,o,power] of hits.filter(h=>h[1][1]<.3).slice(0,9)){
    bone((a,u)=>{
      const k=life(u,t,t+46)
      a.position.set(o[0],.022,o[2])
      a.scale.set(power*k,power*k*(.5+.52*gate(u,t,t+6)*(1-gate(u,t+8,t+19))),power*k)
    })
    for(let j=0;j<(fine?27:13);j++){
      const a=j*2.39996,u=.41+(j%8)/7
      stud(j%4?5:3,u*cos(a),.024,u*sin(a),.32,.08+.14*abs(cos(7*a)),.41,a*.09,a,.24*sin(a))
    }
  }
}

// Moving props share one draw. Each rigid part owns one local matrix. Motion
// is evaluated from absolute phase to preserve the contacts during scrubbing.
export function mountCraft(group,r,uniforms,shared,{hits,wards,strokes}){
  const variant=r.variant??r.id-3001
  const parts=rigidParts((r.lod||0)<2&&r.quality!=='eco')
  const build=variant>=30&&variant<=39?tethers:propsByVariant.get(variant)
  try{
    build?.(parts,variant,strokes)
    contacts(parts,variant,hits,wards)
  }finally{
    for(const source of parts.cache.values())source.dispose()
    parts.cache.clear()
  }
  const {batch,steps,frames}=parts
  if(!frames.length)return
  const g=batch.finish()
  // A variant contributes up to seven bones, followed by six wards and
  // nine impacts. Keep one shader layout for the current scores, but grow
  // it with future scores so no referenced matrix can be truncated.
  while(frames.length<24)frames.push(new T.Matrix4())
  const mat=fxMaterial({
    uniforms:{...uniforms,frames:{value:frames}},
    side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:true,
    vertex:shared+`
      attribute vec2 metalPart;
      uniform mat4 frames[${frames.length}];
      void main(){
        vec4 mv=modelViewMatrix*frames[int(metalPart.x)]*vec4(position,1.);
        v=vec4(mv.xyz,metalPart.y);
        localStone=position;
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:shared+`
      void main(){
        vec3 n=normalize(cross(dFdx(v.xyz),dFdy(v.xyz))+1.e-8);
        vec2 uv=localStone.xy+localStone.z*vec2(.71,.32);
        float grain=noise2(uv*16.);
        float detail=noise2((uv+grain*.053)*vec2(79.,123.));
        float burnish=noise2(uv*vec2(4.,96.));
        float key=sat(dot(n,normalize(vec3(-.62,.73,.41))));
        float fresnel=pow(1.-abs(n.z),2.6);
        float rim=sat(dot(n,normalize(vec3(.71,.76,.32))));
        float spec=pow(sat(dot(n,normalize(vec3(-.53,.61,.77)))),12.);
        vec3 base=vec3(.108,.151,.22);
        if(v.w==1.)base=vec3(.48,.232,.053);
        if(v.w==2.)base=tip*.62+accent*.43;
        if(v.w==3.)base=vec3(.24,.138,.07);
        if(v.w==4.)base=vec3(.161,.064,.021);
        if(v.w==5.)base=vec3(.06,.072,.097);
        vec3 col=base*(.29+1.4*key+.56*rim)*(.56+.42*grain+.39*detail);
        if(v.w<3.)col+=mix(base,tip,.5)*(.033+.48*pow(rim,5.)+.54*fresnel+1.66*spec)*(.39+.75*burnish);
        else col+=accent*.25*rim*rim*detail+vec3(.06)*grain*grain;
        if(v.w==2.)col+=tip*.59;
        if(mode==3.)col=floor(col*8.+.39)/8.;
        gl_FragColor=vec4(col,ending());
      }`
  })
  const mesh=new T.Mesh(g,mat)
  mesh.name='Frontier · forged parts';mesh.frustumCulled=false;mesh.renderOrder=4;group.add(mesh)
  return phase=>{for(const fn of steps)fn(phase)}
}
