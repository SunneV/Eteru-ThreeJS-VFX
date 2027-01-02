import {eruption} from '../../shared/eruption.js'
import {fxMaterial} from '../../core/material.js'
import {aftermath} from './aftermath.js'
import * as T from 'three'
import * as layers from './shaders.js'
import {threads,particles} from './instances.js'
import {flight,centerAt,frontAt,smooth} from './motion.js'

const numeric=['zt','p','spin','charge','seal','thrust','flight','age','echo','front','burst','flow','opening','afterlight']

export function judgment(group,r){
  const c=r.cine,detail=r.lod|0
  const params={ink:new T.Color(r.colors[0]),amber:new T.Color(r.colors[1]),white:new T.Color(r.colors[2]),
    H:c.height,orderNo:c.order,school:c.school,form:c.form,curve:new T.Vector3(c.lateral,c.turn,c.angle),
    styleMode:{natural:1,stylized:2,toon:3}[r.style]||0,head:new T.Vector3(),wind:new T.Vector2(),
    seed:(r.seed??r.id)%311,grain:r.turbulence??1}
  for(const key of numeric)params[key]=0
  const uniforms=Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]))
  function draw(name,geometry,vertex,fragment,order,solid=false){
    const material=fxMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:false,blending:solid?T.NormalBlending:T.AdditiveBlending,colorspace:false,vertex:layers.shared+vertex,fragment:layers.shared+fragment})
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Judgment / '+name;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
    return mesh
  }
  function plane(name,width,y,frag,order){
    const o=draw(name,new T.PlaneGeometry(width,width),layers.planeVertex,frag,order)
    o.position.y=y;o.rotation.x=Math.PI/2
    return o
  }
  const disc=plane('Inscription',11.84,c.height,layers.writing,2)
  const ground=plane('Shock and faults',30,.096,layers.earth,3)
  const rnd=i=>{const a=Math.sin(i*17.73+params.seed*.43)*8234.82;return a-Math.floor(a)}
  draw('Threads, lance and shock',threads(c.order,detail,rnd),layers.strands,layers.glow,6)
  const {dust,sparks}=particles(c.form,r.density??1,rnd)
  const blast=eruption(group,r,true)
  const recoil=c.school>0?aftermath(draw,c,detail,rnd):null
  const plumes=draw('Pressure dust',dust,layers.emit,layers.light,4,true)
  draw('Radiant core and ejecta',sparks,layers.emit,layers.light,7)
  const head=[]
  return (t,wx=0,wz=0)=>{
    const p=t/r.duration,f=flight(r,p)
    const age=(p-c.hit)*r.duration,echo=(p-c.echo)*r.duration
    blast(age,p)
    const fire=age<0?0:Math.exp(-age*3.1)
    const pair=c.form===4&&echo>0?Math.exp(-echo*3.7):0
    const seal=smooth(0,.085,p)*(1-smooth(c.hit+.012,c.hit+.155,p))
    const afterlight=1-smooth(.84,.997,p)
    uniforms.zt.value=t;uniforms.p.value=p
    uniforms.age.value=age;uniforms.echo.value=echo
    uniforms.seal.value=seal;uniforms.afterlight.value=afterlight
    uniforms.flight.value=f;uniforms.front.value=frontAt(r,p)
    uniforms.burst.value=fire+pair
    uniforms.spin.value=t*(c.school===7?-.51:.19)+.59*smooth(c.launch*.65,c.launch+.022,p)
    uniforms.flow.value=seal*smooth(.072,c.launch*.57,p)*(1-smooth(c.hit-.08,c.hit+.083,p))
    uniforms.opening.value=smooth(.045,.19,p)
    uniforms.charge.value=smooth(c.launch*.43,c.launch-.022,p)*(1-smooth(c.launch,c.hit,p))
    uniforms.thrust.value=smooth(c.launch-.014,c.launch+.016,p)*(1-smooth(c.hit+.028,c.hit+.106,p))+pair
    uniforms.head.value.fromArray(centerAt(r,f,head))
    uniforms.wind.value.set(wx,wz)
    disc.visible=seal>.002
    ground.visible=age>=0&&afterlight>0
    plumes.visible=ground.visible
    if(recoil)recoil.visible=ground.visible&&age<2.31
  }
}
