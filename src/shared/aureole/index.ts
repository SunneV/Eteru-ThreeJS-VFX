import * as T from 'three'
import {instancedPlane} from '../../core/geometry/index.js'
import {fxMaterial} from '../../core/material.js'
import {shared,floorVertex,floorFragment} from './light.js'
import {surfaceVertex,surfaceFragment} from './shell.js'
import {threadVertex,threadFragment} from './threads.js'
import {sparkVertex,sparkFragment,fragmentVertex,fragmentFragment} from './fragments.js'

const defaultPoints=[
  [[-.44,3.18,1.81],[1.16,2.77,2.17]], [[-1.23,4.34,1.88],[1,2.62,2.37]],
  [[-.62,3.29,1.68],[.74,2.67,1.95]], [[0,2.4,0],[0,2.4,0]],
  [[-.44,2.68,2.91],[1.04,1.68,2.91]], [[-.82,3.59,.48],[0,2.93,.58]]
]
const defaultFirst=.56,defaultSecond=.8
const classic={801:0,803:0,804:5,805:5,807:2,820:0,822:1,833:3,839:0,850:0}
export function legacyAureole(group,r,timing){
  return mount(group,r,classic[r.id]??0,true,timing)
}
export function aureole(group,r,timing){
  return mount(group,r,r.variant,false,timing)
}
function mount(group,r,hand,legacy,{collisionPoints=defaultPoints,firstHit=defaultFirst,secondHit=defaultSecond,petals}:{
  collisionPoints?:typeof defaultPoints,firstHit?:number,secondHit?:number,petals?:(u:unknown)=>void
}={}){
  // Match the protected radius in the earlier catalogue. Larger legacy
  // prefabs also scale the optional secondary layers separately.
  if(legacy&&r.size>1.16)group.scale.setScalar(1.055/r.size)
  const lod=r.lod|0,detail=[1,.75,.49,.33][lod]
  const [a,b]=collisionPoints[hand]
  const [gem,metal,pearl]=r.colors.map(c=>new T.Color(c))
  const seed=(r.seed??r.id)*.01363%1
  const stylePower={natural:.78,stylized:1.04,toon:1.19}[r.style]??1
  const baseEntries={insignia:legacy?r.id:0,restore:1,gem,metal,pearl,seed,stylePower,hand,hitA:new T.Vector3(...a),hitB:new T.Vector3(...b),
    wind:new T.Vector2(),zt:0,p:0,openWard:0,tear:0,afterglow:0,phaseA:0,phaseB:0,forceA:0,forceB:0}
  const entries:typeof baseEntries & {inlay?:import('three').Vector4}=baseEntries
  const profile=!legacy&&r.variationProfile
  if(profile)entries.inlay=new T.Vector4(profile.spin,profile.density,profile.depth,profile.height)
  if(petals)Object.assign(entries,{petalTurn:0,petalSplit:0,petalBreak:0})
  const us=Object.fromEntries(Object.entries(entries).map(([k,value])=>[k,{value}]))
  function draw(label,g,vert,frag,order,glass=false){
    const material=fxMaterial({uniforms:us,vertex:shared+vert,fragment:shared+frag,
      blending:glass?T.NormalBlending:T.AdditiveBlending,premultipliedAlpha:glass,forceSinglePass:true,
      transparent:true,depthWrite:false,side:T.DoubleSide,colorspace:false})
    const mesh=new T.Mesh(g,material)
    mesh.name='Aureole / '+label
    mesh.renderOrder=order
    mesh.frustumCulled=false
    group.add(mesh)
    return mesh
  }
  const pixels=n=>Math.ceil(n*detail)
  function batch(data,x=1,y=1){
    return instancedPlane({width:1,height:1,segX:x,segY:y,count:data.length/4,attributes:{info:[data,4]}})
  }
  const panels=[]
  for(let i=0;i<(hand===3?16:1);i++)panels.push(i,0,0,0)
  const pattern=profile?'#define SEEDED_INLAY\n':''
  const glass=draw('Laminated light',batch(panels,hand===3?pixels(18):12*pixels(16),pixels(hand===3?36:78)),pattern+surfaceVertex,pattern+surfaceFragment,4,true)
  draw('Ground engraving',new T.PlaneGeometry(12,12),floorVertex,floorFragment,2)

  const steady=legacy&&r.loop
  const strikes=!legacy&&hand!==3
  const flow=[],lights=[],debris=[]
  if(!steady)flow.push(0,0,0,0,0,1,0,0)
  if([1,2,5].includes(hand))flow.push(1,1,0,0,1,-1,Math.PI,0)
  if(strikes)flow.push(2,0,0,0,3,0,0,0)
  if(flow.length)draw('Silk trails',batch(flow,pixels(136)),threadVertex,threadFragment,5)
  const density=Math.min(1.7,Math.max(.06,r.density??1))
  const random=i=>T.MathUtils.euclideanModulo(Math.sin(i*37.53+seed*3.1)*18362.33,1)
  const tau=Math.PI*2
  for(let i=0;i<Math.ceil(density*210);i++)lights.push(0,tau*random(i+1),random(i+264),random(i+539))
  if(strikes||hand===3)for(let k=1;k<=2;k++){
    const n=Math.ceil((k===1?98:245)*density)
    for(let i=0;i<n;i++)lights.push(k,tau*random(i+4*k),random(i+718),random(i+277))
  }
  if(!steady){
    for(let i=0;i<8;i++)lights.push(3,tau*i/8,random(i+18),(i%4)*.26)
    lights.push(4,0,0,0)
  }
  if(strikes)lights.push(5,0,0,0,5,0,0,1)
  if(!steady)lights.push(7,0,0,0)
  const stones=hand===4?6:hand===5?12:8
  for(let i=0;i<stones;i++)lights.push(6,tau*i/stones,0,1)
  draw('Glyphs and sparks',batch(lights),sparkVertex,sparkFragment,8)
  const chipCount=Math.ceil((hand===2?112:76)*Math.sqrt(density))
  if(!steady&&hand!==3&&hand!==5)for(let i=0;i<chipCount;i++){
    debris.push(i*.618034%1,.12+.73*random(i+131),random(i+341),random(i+659))
  }
  const chips=debris.length&&draw('Tumbling glass',batch(debris),fragmentVertex,fragmentFragment,6,true)
  const smooth=(x,low,high)=>T.MathUtils.smoothstep(x,low,high)
  return (t,wx=0,wz=0)=>{
    const phase=t/r.duration
    const restore=legacy&&Boolean(r.wardRestore)
    const p=steady?.46:restore?.957-.518*smooth(phase,0,.82):phase
    us.restore.value=restore?1-smooth(phase,.816,1):1
    const opening=smooth(p,.18,.405)
    const tear=smooth(p,.804,.949)
    const elapsedA=(p-firstHit)*r.duration,elapsedB=(p-secondHit)*r.duration
    us.zt.value=t
    us.p.value=p
    us.wind.value.set(wx,wz)
    us.openWard.value=opening*1.12-.06
    us.tear.value=tear*1.26
    us.afterglow.value=(1-smooth(p,.88,1))*us.restore.value
    us.phaseA.value=elapsedA
    us.phaseB.value=elapsedB
    us.forceA.value=elapsedA<0||hand===3||legacy?0:Math.exp(-5.3*elapsedA)
    us.forceB.value=elapsedB<0||hand===3||legacy?0:Math.exp(-7.3*elapsedB)
    if(petals)petals(us)
    glass.visible=p>.183&&p<.95
    if(chips)chips.visible=p>.801&&p<.986
  }
}
