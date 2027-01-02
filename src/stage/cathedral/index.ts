// The moonlit cathedral of the duel. The house stands on the plan of the old
// nave (columns, their numbers and all anchors are the same), but it is built:
// real vaults, leaded glass, a floor of loose slabs. Everything that breaks is
// a function of the time and of the hits the scene hands over.
import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {lcg} from '../../core/rng.js'
import {createBoulders} from '../dungeonBoulders.js'
import {delayed,flightOf,pieces,resting,rockGeometry,rubbleOf} from '../ruin.js'
import {BREAKS,glassMaterial,nightMaterial} from './glass.js'
import {BAY,BAYS,BREAK,END,RISE,ROSE,SIDE,SPRING,WALL,bosses,capital,choirSteps,columnHigh,columnLow,columnsAt,drum,endPanes,endWall,pane,tracery,vaultRibs,vaultSheet,wallBay} from './nave.js'
import {fused} from '../../core/solid.js'
import {slabFloor} from './floor.js'
import {banners,candles,chandelier,lampLands,shafts} from './props.js'
import {stone} from './stonework.js'

const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
const MOON=[-.35,.86,-.30]
const holeCut=`
  {
    float far=length((vPlace.xz-hole.xy)*vec2(1.,.82))+2.6*(strata(vec3(vPlace.xz*.30,3.))-.5)+.7*(lattice(vec3(vPlace.xz*1.5,8.))-.5)-HOLE_MORE;
    if(far<hole.z)discard;
    float torn=1.-smoothstep(0.,.55,far-hole.z),web=abs(strata(vec3(vPlace.xz*.55,17.))-.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.46,.54)*(.6+.6*lattice(vPlace*5.)),torn*step(.01,hole.z));
    // Cracks run ahead of the hole.
    float crack=smoothstep(.016,.002,web)*smoothstep(hole.w,hole.w*.35,far)*step(.01,hole.w);
    diffuseColor.rgb*=1.-.85*crack;
    stoneHigh-=.06*crack;
  }`

export function createCathedral(params:{seed?:number,fallingColumns?:{index:number,at:number,push?:number[]}[],chandelierDropAt?:number,ceilingShatterAt?:number,hits?:unknown[],brokenGlass?:{t:number,at:number[],radius:number,count?:number,normal?:number[]}[]}={},opts:{seed?:number}={}){
  const seed=(params.seed??opts.seed??1337)>>>0,random=lcg(seed+9)
  const group=new T.Group(),time={value:0},candle={value:1},breaks={value:Array.from({length:BREAKS},()=>new T.Vector4())},hole={value:new T.Vector4(-1,-1.5,0,0)}
  group.name='stage_cathedral'
  const add=(geo,mat,name?)=>{const m=new T.Mesh(geo,mat);m.receiveShadow=true;if(name)m.name=name;group.add(m);return m}
  const rows=(geo,mat,matrices,name)=>{const m=new T.InstancedMesh(geo,mat,matrices.length);matrices.forEach((x,i)=>m.setMatrixAt(i,x));m.receiveShadow=m.castShadow=true;m.frustumCulled=false;m.name=name;group.add(m);return m}
  const wallStone=stone({color:0x5a6a86,candle,blocks:[2.1,.92],key:'wall'}),columnStone=stone({color:0x7a8aa6,candle,blocks:[0,1.55],rough:.66,key:'wall'})
  const cut={hole},vaultStone=stone({color:0x46546e,candle,blocks:[1.3,.5],dirt:0,double:true,uniforms:cut,extraHead:'uniform vec4 hole;\n#define HOLE_MORE 0.\n',extra:holeCut,key:'vault'}),ribStone=stone({color:0x7988a4,candle,blocks:[0,0],dirt:0,uniforms:cut,extraHead:'uniform vec4 hole;\n#define HOLE_MORE .5\n',extra:holeCut,key:'rib'})
  const looseStone=stone({color:0x74829c,candle,moving:true,dirt:0,key:'loose'}),gold=new T.MeshStandardMaterial({color:0xb98a3e,roughness:.3,metalness:.86,emissive:0xb98a3e,emissiveIntensity:.05})
  // House.
  add(vaultSheet(),vaultStone,'cathedral_vault')
  add(vaultRibs(),ribStone)
  const crown=add(bosses(),gold)
  const side=[],m=(x,z,turn)=>new T.Matrix4().makeRotationY(turn).setPosition(x,0,z)
  for(let i=0;i<BAYS;i++)for(const s of [-1,1])side.push(m(s*WALL,-END+BAY*(i+.5),-s*Math.PI/2))
  rows(wallBay(),wallStone,side,'cathedral_walls')
  rows(tracery(),columnStone,side.map(x=>x.clone().multiply(new T.Matrix4().makeTranslation(0,0,-.55))),'cathedral_tracery')
  const glass=glassMaterial('lancet',{time,breaks}),roseGlass=glassMaterial('rose',{time,breaks})
  const lights=rows(pane(),glass,side.map(x=>x.clone().multiply(new T.Matrix4().makeTranslation(0,0,-.62))),'cathedral_glass')
  lights.castShadow=lights.receiveShadow=false
  add(endWall(),wallStone).position.z=-END
  add(endWall(false),wallStone).position.z=END+1.4
  const rose=add(new T.CircleGeometry(ROSE.r,72),roseGlass,'apse_rose')
  rose.position.set(0,ROSE.y,-END-.62)
  add(endPanes(),glass).position.z=-END-.7
  const rims=add(new T.TorusGeometry(ROSE.r+.34,.09,8,90),gold)
  rims.position.set(0,ROSE.y,-END+.16)
  add(choirSteps(),wallStone)
  const night=new T.Mesh(new T.SphereGeometry(88,40,24),nightMaterial(MOON))
  night.renderOrder=-5
  night.name='night'
  group.add(night)
  // Columns: what stands, what breaks off and what is left of it.
  const columns=columnsAt(),spot=columns.map(([x,z])=>new T.Matrix4().makeTranslation(x,0,z)),none=new T.Matrix4().makeScale(0,0,0)
  rows(columnLow(),columnStone,spot,'cathedral_columns')
  const upper=rows(columnHigh(),columnStone,spot.map(x=>x.clone().multiply(new T.Matrix4().makeTranslation(0,BREAK,0))),'cathedral_shafts')
  upper.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const falls=new Map(),courses=[],caps=[],COURSE=1.24,crowns=[],chips=[]
  for(const {index,at,push=[0,0]} of params.fallingColumns??[]){
    const c=columns[index]
    if(!c)continue
    falls.set(index,at)
    const l=Math.hypot(...push)||1,[px,pz]=[push[0]/l,push[1]/l],n=5
    for(let k=0;k<n;k++){
      const y=BREAK+COURSE*(k+.5),late=.02+.05*k,lean=1+.55*k
      courses.push({from:at,size:[1,1,1],flight:delayed(late,{at:[c[0],y,c[1]],velocity:[px*lean*(1.1+.5*random())+(random()-.5)*1.2,k?-.2:.6,pz*lean*(1.1+.5*random())+(random()-.5)*1.2],spin:[pz*(.7+.5*k)+(random()-.5),(random()-.5)*.8,-px*(.7+.5*k)+(random()-.5)],reach:.92,lying:true})})
    }
    caps.push({from:at,size:[1,1,1],flight:delayed(.32,{at:[c[0],SPRING-1.0,c[1]],velocity:[px*3.4,0,pz*3.4],spin:[pz*1.4,.4,-px*1.4],reach:1.15})})
    crowns.push({from:at,size:[1.05,.55+.3*random(),1.05],flight:still([c[0],BREAK+.05,c[1]],random()*6)})
    chips.push({t:at,at:[c[0],BREAK+.4,c[1]],radius:9,power:1.5,normal:[px*.7,.5,pz*.7]},{t:at+1.25,at:[c[0]+px*3,.4,c[1]+pz*3],radius:8,power:1.1})
  }
  const broken=pieces(group,drum(COURSE*.97),looseStone,courses,{name:'Column drums'})
  const heads=caps.length?pieces(group,fused(capital(-.9)),looseStone,caps,{name:'Column capitals'}):null
  const stumps=pieces(group,rockGeometry(3,7),looseStone,crowns,{name:'Torn shafts'})
  // Loose parts.
  const floor=slabFloor(group,{seed,candle}),lamps=candles(group,{seed:seed+1,time}),cloths=banners(group,columns,{time,candle}),lamp=chandelier(group,{seed:seed+2,time,dropAt:params.chandelierDropAt}),air=shafts(group,{time})
  const boulders=createBoulders(group,params,{S:2.5,R:1.72,rng:lcg(seed+4),rubble:withOwn(rockGeometry(11),90),materials:{boulderMat:looseStone},count:90,grow:1.75,from:[-1,-1.5,8.2]})
  group.add(new T.HemisphereLight(0x8fb0e6,0x1f2330,.92))
  for(const [color,power,at] of [[0xdfe6ff,1.55,[-15,24,6]],[0x79b4e0,.7,[14,16,-24]]] as const){const l=new T.DirectionalLight(color,power);l.position.set(at[0],at[1],at[2]);group.add(l)}

  let stones:{mesh?:T.InstancedMesh,update(t:number):void}={update(){}},hits=[]
  const landing=params.chandelierDropAt==null?[]:[{t:lampLands(params.chandelierDropAt),at:[0,0,0],radius:9,power:1.15}]
  const opened=params.ceilingShatterAt==null?[]:[{t:params.ceilingShatterAt,at:[-1,20,-1.5],radius:14,power:1.3}]
  function setHits(list){
    hits=[...list,...landing].sort((a,b)=>a.t-b.t)
    stones.mesh?.removeFromParent()
    stones.mesh?.dispose()
    const ground=[...hits,...chips].filter(h=>h.power>.45)
    stones=pieces(group,rockGeometry(21,8),looseStone,rubbleOf(ground,seed+5,{count:22}),{name:'Rubble'})
    const felt=[...hits,...opened,...chips.map(h=>({...h,power:h.power*.6}))]
    floor.strike([...hits,...chips.filter(h=>h.at[1]<1)])
    lamps.strike(felt)
    cloths.strike(felt)
    lamp.strike(felt)
  }
  setHits(params.hits??[])
  const windows=params.brokenGlass??[]
  const shattered=glassfall(group,windows,random)

  function update(tSim=0,outcome=null,events=null,gravity=null){
    const t=Math.max(0,tSim)
    time.value=t
    floor.update(t)
    candle.value=(.35+.65*lamps.update(t))*(.95+.05*Math.sin(t*7.1)+.03*Math.sin(t*17.3))
    cloths.update(t,falls)
    lamp.update(t)
    let changed=false
    for(const [i,at] of falls){
      const gone=t>=at
      if(upper.userData[i]===gone)continue
      upper.userData[i]=gone
      upper.setMatrixAt(i,gone?none:spot[i].clone().multiply(new T.Matrix4().makeTranslation(0,BREAK,0)))
      changed=true
    }
    if(changed)upper.instanceMatrix.needsUpdate=true
    broken.update(t)
    heads?.update(t)
    stumps.update(t)
    stones.update(t)
    const shatterAt=params.ceilingShatterAt??null,age=shatterAt==null?-1:t-shatterAt
    hole.value.z=age<0?0:7.4*(1-Math.exp(-5.5*age))
    hole.value.w=age<-.5?0:3+14*ease((age+.5)/.9)
    crown.visible=age<0
    air.open(age<0?0:.34*ease((age-.15)/1.4))
    boulders.update(t,shatterAt,age,gravity)
    windows.forEach((w,i)=>{const s=t-w.t;breaks.value[i]?.set(...w.at as [number,number,number],s<0?0:w.radius*(1-Math.exp(-7*s)))})
    shattered.update(t)
  }
  const pillars=columns
  function getAnchor(name){
    if(name==='center')return [0,0,0]
    if(name==='chandelier')return [0,lamp.height,0]
    if(name==='ceiling')return [0,SPRING+RISE,0]
    const p=/^pillar_(\d+)$/.exec(name??'')
    return p&&pillars[p[1]]?[pillars[p[1]][0],0,pillars[p[1]][1]]:null
  }
  update(0)
  return {group,preset:'cathedral',setHits,getAnchor,update,
    get fractured(){return [...falls.values()].some(at=>time.value>=at)},
    get droppedChandelier(){return params.chandelierDropAt!=null&&time.value>=params.chandelierDropAt},
    get ceilingShattered(){return params.ceilingShatterAt!=null&&time.value>=params.ceilingShatterAt},
    dispose:()=>disposeTree(group)}
}

function withOwn(geo,count){
  geo.setAttribute('own',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>i*.618034%1),1))
  return geo
}
const still=(at,turn)=>resting(at,new T.Quaternion().setFromAxisAngle(up,turn))
const up=new T.Vector3(0,1,0)
function glassfall(group,windows,random){
  if(!windows.length)return {update(){}}
  const shard=new T.BufferGeometry()
  shard.setAttribute('position',new T.Float32BufferAttribute([-.5,-.4,0,.6,-.2,0,-.05,.7,0],3))
  shard.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3))
  const material=new T.MeshStandardMaterial({color:0x9fd0ff,roughness:.05,metalness:.2,emissive:0x5aa0f0,emissiveIntensity:1.3,side:T.DoubleSide,transparent:true,opacity:.82})
  const list=windows.flatMap(w=>Array.from({length:w.count??120},()=>{
    const a=random()*6.2832,r=Math.sqrt(random())*w.radius*.9,[nx,,nz]=w.normal??[0,0,1],s=.16+.62*random()**2,speed=2+9*random(),p=Math.abs(nz)>.5?[w.at[0]+Math.cos(a)*r,Math.max(1,w.at[1]+Math.sin(a)*r),w.at[2]]:[w.at[0],Math.max(1,w.at[1]+Math.sin(a)*r),w.at[2]+Math.cos(a)*r]
    return {from:w.t+r/w.radius*.16,size:[s,s,s],flight:flightOf({at:p,velocity:[nx*speed+(random()-.5)*3,(random()-.3)*4,nz*speed+(random()-.5)*3],spin:[random()*14-7,random()*14-7,random()*14-7],reach:.03,bounce:.12,gravity:8,until:6})}
  }))
  return pieces(group,shard,material,list,{shadow:false,name:'Falling glass'})
}
