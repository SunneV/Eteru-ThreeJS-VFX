import {eruption} from '../../shared/eruption.js'
import {fxMaterial} from '../../core/material.js'
import {aftermath} from './aftermath.js'
import * as T from 'three'
import {shared,planeVertex} from './common.js'
import {writing} from './seal.js'
import {strands,glow} from './strands.js'
import {earth} from './earth.js'
import {emit,glow as light} from './corona.js'
import {flight,centerAt,frontAt,smooth} from './motion.js'

export function judgment(group,r){
  const c=r.cine,detail=r.lod|0,steps=[160,112,72,48][detail]
  const numeric=['zt','p','spin','charge','seal','thrust','flight','age','echo','front','burst','flow','opening','afterlight']
  const params={ink:new T.Color(r.colors[0]),amber:new T.Color(r.colors[1]),white:new T.Color(r.colors[2]),
    H:c.height,orderNo:c.order,school:c.school,form:c.form,curve:new T.Vector3(c.lateral,c.turn,c.angle),
    styleMode:{natural:1,stylized:2,toon:3}[r.style]||0,head:new T.Vector3(),wind:new T.Vector2(),
    seed:(r.seed??r.id)%311,grain:r.turbulence??1}
  for(const key of numeric)params[key]=0
  const uniforms=Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]))
  function draw(name,geometry,vertex,fragment,order,solid=false){
    const material=fxMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:false,blending:solid?T.NormalBlending:T.AdditiveBlending,colorspace:false,vertex:shared+vertex,fragment:shared+fragment})
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Judgment / '+name;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
    return mesh
  }
  function plane(name,width,y,frag,order){
    const o=draw(name,new T.PlaneGeometry(width,width),planeVertex,frag,order)
    o.position.y=y;o.rotation.x=Math.PI/2
    return o
  }
  const disc=plane('Inscription',11.84,c.height,writing,2)
  const ground=plane('Shock and faults',30,.096,earth,3)
  function batch(data,steps=1){
    const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,steps,1))
    geo.instanceCount=data.length/4
    geo.setAttribute('info',new T.InstancedBufferAttribute(new Float32Array(data),4))
    return geo
  }
  const strips=[],dust=[],sparks=[]
  const rnd=(i)=>{const a=Math.sin(i*17.73+params.seed*.43)*8234.82;return a-Math.floor(a)}
  const tau=Math.PI*2
  for(const [k,n] of [c.order*(detail>1?1:2),4,detail>1?7:13,detail>1?2:5,detail>1?12:28].entries()){
    for(let i=0;i<n;i++)strips.push(k,i,tau*i/n,rnd(i+43*k))
  }
  draw('Threads, lance and shock',batch(strips,steps),strands,glow,6)
  const density=Math.min(1.6,Math.max(.15,r.density??1))
  for(const [k,n] of [1,1,1,c.form===4?1:0,590,160,590,164,43,21].entries()){
    const count=k<4?n:k<8?Math.ceil(n*density):Math.ceil(n*Math.min(1,density))
    for(let i=0;i<count;i++){
      const data=k>=8?dust:sparks
      data.push(k,tau*rnd(i+k*671),rnd(i+73*k+7),rnd(i+557*k))
    }
  }
  const blast=eruption(group,r,true)
  const recoil=c.school>0?aftermath(draw,c,detail,rnd):null
  const plumes=draw('Pressure dust',batch(dust),emit,light,4,true)
  draw('Radiant core and ejecta',batch(sparks),emit,light,7)
  return (t,wx=0,wz=0)=>{
    const p=t/r.duration,f=flight(r,p),s=(a,b)=>smooth(a,b,p)
    const age=(p-c.hit)*r.duration,echo=(p-c.echo)*r.duration
    blast(age,p)
    const fire=age<0?0:Math.exp(-age*3.1)
    const pair=c.form===4&&echo>0?Math.exp(-echo*3.7):0
    const seal=s(0,.085)*(1-s(c.hit+.012,c.hit+.155))
    const afterlight=1-s(.84,.997)
    const values={zt:t,p,age,echo,seal,afterlight,flight:f,front:frontAt(r,p),burst:fire+pair,
      spin:t*(c.school===7?-.51:.19)+.59*s(c.launch*.65,c.launch+.022),
      flow:seal*s(.072,c.launch*.57)*(1-s(c.hit-.08,c.hit+.083)),opening:s(.045,.19),
      charge:s(c.launch*.43,c.launch-.022)*(1-s(c.launch,c.hit)),
      thrust:s(c.launch-.014,c.launch+.016)*(1-s(c.hit+.028,c.hit+.106))+pair}
    for(const key of numeric)uniforms[key].value=values[key]
    uniforms.head.value.fromArray(centerAt(r,f))
    uniforms.wind.value.set(wx,wz)
    disc.visible=seal>.002
    ground.visible=age>=0&&afterlight>0
    plumes.visible=ground.visible
    if(recoil)recoil.visible=ground.visible&&age<2.31
  }
}
