import type {RenderNode} from '../../core/renderNode.js'
import * as T from 'three'
import {drydock} from './drydock.js'
import {plating} from './plating.js'
import {screenFlights} from './screenFlight.js'
import {strikePlan} from './screenShots.js'
import {screenCover} from './screenCover.js'
import {girth,isCapital} from './finale.js'
import {screenTrails} from './screenTrails.js'

// Keep the two small craft legible even when they are only a few pixels
// across. One has a swept delta silhouette, the other a pair of pincers.
function scout(left){
  const prototype=new T.Group()
  const color=left?'#53bcd8':'#ee9347',badge=left?'#22566b':'#773b32'
  const steel='#455365',metal='#252e39',coal='#101720',edge='#727f89'
  const dock=drydock(prototype,left?'Skate':'Hornet',color)
  const {loft,lights,finish}=dock
  loft(metal,[-.5,0,0,.065,.24],[-.12,.03,0,.12,.19],[.48,0,0,.031,.072],[.65,.012,0,.013,.024])
  loft(steel,[-.36,.097,0,.03,.095],[.12,.127,0,.04,.113],[.63,.023,0,.016,.027])
  loft(left?'#1c3848':'#473337',[-.118,.144,0,.03,.074],[.052,.17,0,.05,.083],[.242,.119,0,.02,.062])
  loft(coal,[-.135,.145,0,.046,.09],[-.102,.157,0,.046,.091])
  for(const s of [-1,1]){
    const {skin,flank,deck,lit}=plating(dock,s)
    if(left){
      deck(metal,[.013,-.089],.052,[-.552,.641],[-.344,.121],[.347,.138],[-.362,.641])
      deck(steel,[.065,-.089],.022,[-.53,.614],[-.312,.214],[.263,.164],[-.379,.614])
      deck(badge,[.087,-.089],.012,[-.508,.598],[-.27,.422],[-.181,.419],[-.391,.598])
      flank(coal,[.214,-.18],.043,[-.546,.299],[-.299,.066],[-.092,.075],[-.437,.277])
      flank(edge,[.257,-.18],.009,[-.539,.293],[-.477,.237],[-.39,.242],[-.444,.276])
      lit.deck(color,[.097,-.089],.009,[-.541,.631],[-.516,.602],[-.331,.602],[-.371,.631])
    }else{
      deck(coal,.011,.049,[-.51,.211],[-.12,.128],[.44,.478],[.046,.505])
      skin(metal,[-.51,.114,.211,.04,.085],[-.13,.027,.313,.068,.258],[.21,.041,.5,.049,.128],[.55,.093,.535,.013,.028])
      skin(steel,[-.24,.104,.308,.038,.16],[.09,.085,.479,.054,.1],[.51,.121,.537,.015,.034])
      skin(badge,[.001,.129,.421,.02,.095],[.087,.13,.475,.021,.081])
      flank(coal,.286,.041,[-.36,-.195],[-.28,-.192],[.14,.012],[-.167,.032])
      lit.deck(color,[.12,.031],.009,[.217,.533],[.215,.559],[.47,.554],[.47,.528])
    }
    skin(coal,[-.528,0,.178,.095,.081],[-.27,.052,.178,.11,.1],[.12,.019,.177,.045,.04])
    skin(steel,[-.481,0,.178,.103,.086],[-.423,.022,.178,.107,.095])
    skin(steel,[-.34,.116,.178,.039,.091],[-.196,.13,.178,.036,.089],[.025,.075,.178,.021,.052])
    skin(metal,[-.274,.027,.418,.061,.067],[-.056,.024,.423,.058,.053],[.073,.021,.425,.034,.036])
    flank(edge,.412,.027,[-.084,.002],[.32,.004],[.32,.036],[-.084,.042])
    lights.panel(color,.32,.021,s*.425,.045,.039,.036)
    lights.panel(color,-.539,0,s*.178,.027,.116,.128)
  }
  finish()
  return prototype.children
}

// Screen-door fading preserves the opaque depth pass and the metal shader.
// Use the instance centre so a close pass clears the lens as a whole.
function nearCamera(shader){
  const varying='varying float craftVisibility;\n'
  shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    craftVisibility=smoothstep(.71,1.76,-(modelViewMatrix*instanceMatrix[3]).z);
  `)
  shader.fragmentShader=varying+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(1.>craftVisibility&&rand(gl_FragCoord.xy)>=craftVisibility)discard;
  `)
}

function squadron(group,pilots,left){
  const wing=pilots.filter(pilot=>pilot.left===left)
  if(!wing.length)return null
  const hull=scout(left)
  for(const pilot of wing)pilot.armor=hull[0]
  const batches=hull.map((source:RenderNode)=>{
    source.material.onBeforeCompile=nearCamera
    const mesh=new T.InstancedMesh(source.geometry,source.material,wing.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.name=source.name
    group.add(mesh)
    return mesh
  })
  const lamps=batches[1],tint=new T.Color()
  const p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4()
  return t=>{
    let live=0
    for(const pilot of wing){
      if(t<pilot.launch)continue
      pilot.sample(t,p,q)
      matrix.compose(p,q,scale.setScalar(pilot.scale))
      for(const mesh of batches)mesh.setMatrixAt(live,matrix)
      lamps.setColorAt(live,tint.setScalar(pilot.throttle(t)))
      live++
    }
    if(live)lamps.instanceColor.needsUpdate=true
    for(const mesh of batches){
      mesh.count=live
      mesh.visible=live>0
      mesh.instanceMatrix.needsUpdate=live>0
    }
  }
}

// A dying reactor throws every fighter that its pressure ring reaches off
// its course. The craft rolls, then flies back onto the baked path.
function shockwave(plan,actors,pilots){
  const blasts=actors.filter(a=>a.unit.core<Infinity&&isCapital(a.unit.key))
    .map(({unit,flight})=>({at:flight.at.bind(flight),core:unit.core,size:girth(unit.key),heart:new T.Vector3()}))
  if(!blasts.length)return
  const away=new T.Vector3(),roll=new T.Quaternion(),axis=new T.Vector3(1,0,0)
  for(const blast of blasts)blast.at(blast.core,blast.heart)
  for(const pilot of pilots){
    const course=pilot.sample,origin=new T.Vector3(),hand=pilot.lane
    const hits=blasts.map(blast=>{
      course(blast.core,origin)
      const range=origin.distanceTo(blast.heart)
      return {...blast,range,power:Math.max(0,1-range/(4.2*blast.size))}
    }).filter(hit=>hit.power>0)
    if(!hits.length)continue
    pilot.sample=(t,p,q)=>{
      course(t,p,q)
      for(const {core,heart,range,power,size} of hits){
        const age=(t-core)*plan.rate-range/(3.4*size)
        if(age<=0)continue
        const push=power*size*1.5*age*Math.exp(1-2.1*age)
        p.addScaledVector(away.subVectors(p,heart).normalize(),push)
        if(q)q.multiply(roll.setFromAxisAngle(axis,hand*7*power*(1-Math.exp(-1.8*age))*Math.exp(-.7*age)))
      }
    }
  }
}

export function fighterScreen(group,plan,actors,secondary=[]):((time:number)=>void)&{pilots?:ReturnType<typeof screenFlights>}{
  const pilots=screenFlights(plan,actors)
  if(!pilots.length){
    if(secondary.length)return screenTrails(group,[],secondary,plan.config.compact,plan.rate)
    return ()=>{}
  }
  shockwave(plan,actors,pilots)
  const wing=new T.Group()
  wing.name='Fighter screen'
  group.add(wing)
  const blue=squadron(wing,pilots,true),red=squadron(wing,pilots,false)
  const events=strikePlan(plan,actors,pilots)
  events.push(...secondary)
  const cover=screenCover(plan,actors,pilots,events)
  const wake=screenTrails(wing,pilots,events,plan.config.compact,plan.rate)
  const first=Math.min(...pilots.map(p=>p.launch),...secondary.map(shot=>shot.launch))
  return Object.assign(t=>{
    wing.visible=t>=first
    blue?.(t)
    red?.(t)
    if(wing.visible){
      cover(t)
      wake(t)
    }
  },{pilots})
}
