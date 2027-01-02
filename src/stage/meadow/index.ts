// The valley of the second duel: a flowering field below a Roman aqueduct at
// sundown. The place answers to the fight. Wind of a hit runs through the
// grass, fire eats it from the inside out, the aqueduct comes down stone by
// stone, and what is left at the end is ash with one flower in it. Every state
// is a function of the time and of the hits.
import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {lcg} from '../../core/rng.js'
import {clamp,smooth} from '../stageProgress.js'
import {pieces,rockGeometry,rubbleOf} from '../ruin.js'
import {cutStone} from '../stone.js'
import {createAir} from './air.js'
import {createAqueduct} from './aqueduct.js'
import {createFinale} from './finale.js'
import {plantMeadow} from './grass.js'
import {createGround} from './ground.js'
import {createLand,landChunk} from './land.js'
import {createForest,createRays,createSky,SUN_AT} from './sky.js'

const pulse=(t,from,to,ease=1)=>smooth((t-from)/ease)*(1-smooth((t-to)/ease))

export function createMeadowAqueduct(params:{seed?:number,archCount?:number,flowerPos?:number[],furrow?:number,rushes?:unknown[],hits?:unknown[],keepGrass?:boolean}={},opts:{seed?:number,quality?:string,lod?:number}={}){
  const seed=(params.seed??opts.seed??4042)>>>0,eco=opts.quality==='eco'||opts.lod>1
  const num=(key,fallback)=>Number(params[key]??fallback)
  const radius=num('fieldRadius',165),arches=Math.max(3,Math.min(11,Math.round(params.archCount??7))),span=num('archSpan',9),height=num('archHeight',14),X=num('aqueductX',7.5),Z=num('aqueductZ',-21)
  const furrowAt=num('furrowAt',4.75),skyShiftAt=num('skyShiftAt',7.2),archBreakAt=num('archBreakAt',8.6),pillarBlastAt=num('pillarBlastAt',15),scorchAt=num('scorchAt',17.6),fullBlastAt=num('fullBlastAt',36.2),cloudPartAt=num('cloudPartAt',40.5),ashAt=num('ashAt',43.5),greenAt=num('greenAt',57)
  const flowerPos=Array.isArray(params.flowerPos)?params.flowerPos:[18,0,16],wind=[-.94,.34]
  const group=new T.Group()
  group.name='stage_meadow_aqueduct'
  const fill=new T.HemisphereLight(0xb8b4d6,0x6a5a34,.95),low=new T.DirectionalLight(0xffb266,2.3),cool=new T.DirectionalLight(0x9fb4e8,.55)
  low.position.set(SUN_AT[0]*40,16,SUN_AT[2]*40)
  cool.position.set(-12,18,20)
  group.add(fill,low,cool)

  const land=createLand({ashAt,trench:{line:params.furrow??[2.2,2.05,-9.6,1.8],at:furrowAt,span:.34}})
  // Its own two great fires, whatever else the scene lets fall here.
  const own=[{t:scorchAt,at:[4.5,0,-13.5],radius:10,power:1.9,heat:1,burn:30,speed:15,deep:.75},{t:fullBlastAt,at:[-1,0,-5],radius:15,power:2.7,heat:1,burn:74,speed:44,deep:.95}]
  land.setHits(own,params.rushes)
  const {mood}=createSky(group,{radius,seed,eco,now:land.uniforms.now})
  createRays(group,{seed,eco,mood,now:land.uniforms.now})
  createGround(group,land,{radius,eco,heart:[-1,-5,fullBlastAt,74]})
  createForest(group,land,{seed,eco})
  const plants=plantMeadow(group,land,{seed,eco,flowerAt:flowerPos,wind})
  const masonry=createAqueduct(group,land,{seed,arches,span,height,x:X,z:Z,flowerAt:flowerPos,
    times:{cut:archBreakAt-.62,break:archBreakAt,pillar:pillarBlastAt,scorch:scorchAt,full:fullBlastAt}})
  const air=createAir(group,land,{seed,eco,wind})
  const finale=createFinale(group,land,{at:flowerPos,seed,greenAt})

  // Clods of turf and stone out of the ground.
  const material=(key,color)=>cutStone({color,key,rough:.97,metal:0,dirt:0,moving:true,family:'meadow',uniforms:land.uniforms,light:landChunk,
    extra:'{vec3 b=burnt(vPlace.xz,.5);diffuseColor.rgb*=1.-.72*b.x*(1.-.7*ash);}'}),sod=material('sod',0x5a4428),flint=material('flint',0x8a8072)
  let clods=[]
  function setHits(list){
    const all=[...own,...list]
    land.setHits(all,params.rushes)
    for(const lot of clods)lot.mesh?.removeFromParent(),lot.mesh?.geometry.dispose()
    const near=all.filter(h=>h.at[1]<3.5&&h.power>.5&&h.digs!==false),away=item=>!(item.size[2]>.16&&masonry.inTheWay(item.flight.last))&&Math.hypot(item.flight.last[0]-flowerPos[0],item.flight.last[2]-flowerPos[2])>2.2
    const make=(seedOf,count,tone,mat,name)=>pieces(group,rockGeometry(seedOf,7),mat,rubbleOf(near,seed+seedOf,{count,tone,ground:(x,z)=>land.heightAt(x,z)}).filter(away),{name})
    clods=[make(5,eco?18:46,.62,sod,'meadow_clods'),make(8,eco?10:24,1,flint,'meadow_stones')]
  }
  setHits(params.hits??[])

  const fireLights=[{color:'#ff6e24',position:[-3,3.2,-3.2],intensity:7.2,distance:24},{color:'#ffb46e',position:[-2.5,2.2,4.2],intensity:3.6,distance:16}]
  const ashLights=[{color:'#ffd9ac',position:[-22,16,-30],intensity:3.4,distance:95},{color:'#ffdca8',position:[flowerPos[0]-1.3,2.1,flowerPos[2]-1.5],intensity:0,distance:7.5}]
  const sunLights=[{color:'#ffba74',position:[-18,12,-24],intensity:3.6,distance:85},{color:'#ffe6c4',position:[6,5,16],intensity:2.1,distance:45}]
  const tint=new T.Color(),warm={fill:new T.Color(0xb8b4d6),low:new T.Color(0xffb266)},red={fill:new T.Color(0xb0707c),low:new T.Color(0xff5a26)},grey={fill:new T.Color(0xaeb6d2),low:new T.Color(0xffc98e)},clear={fill:new T.Color(0xaec6f0),low:new T.Color(0xffeccc)}
  let haze=0,archBroken=false,scorched=false,blasted=false,cloudsParted=false,curLights,snapshot
  function getLights(options?){
    // Rendering borrows the current frame. The public view remains stable
    // when a caller keeps it across subsequent updates or a backwards seek.
    if(options?.live)return curLights
    return snapshot??=curLights.map(light=>({...light,position:light.position.slice()}))
  }
  function update(tSec=0){
    const t=Math.max(0,tSec)
    archBroken=t>=archBreakAt;scorched=t>=scorchAt;blasted=t>=fullBlastAt;cloudsParted=t>=cloudPartAt
    land.update(t)
    const ash=land.uniforms.ash.value,storm=Math.max(.62*pulse(t,skyShiftAt,skyShiftAt+1.2,.7),smooth((t-pillarBlastAt+.8)/3.4))*(1-smooth((t-fullBlastAt-.4)/1.4)),open=smooth((t-cloudPartAt)/2.4)
    mood.value.set(storm*.86,open*(1-.45*ash),ash,open)
    fill.intensity=.95-.25*storm+.10*ash
    low.intensity=2.3-.5*storm-.35*ash+.5*open*(1-ash)
    for(const [light,key] of [[fill,'fill'],[low,'low']] as const)light.color.copy(warm[key]).lerp(red[key],storm*.8).lerp(clear[key],open*.7).lerp(grey[key],ash)
    // Smoke of the burnt field lies down and stays.
    haze=ash*(1-.45*smooth((t-greenAt+2)/4))
    const burnt=scorched?smooth((t-scorchAt)/2):0,embers=burnt*(1-smooth((t-fullBlastAt-6)/4))
    air.mood.value.set((1-burnt)*(eco?.8:.55),embers*.42,.9*ash)
    const gust=pulse(t,furrowAt-.6,furrowAt+1.6,.35),dying=1-smooth((t-ashAt)/3)*.55
    plants.breeze.value.z=(.75+.9*gust+.45*storm)*dying
    plants.sunPower.value.set(tint.r=1.05-.05*storm,.80-.46*storm,.44-.30*storm,1).multiplyScalar(1-.8*ash)
    plants.show(t<fullBlastAt+4||params.keepGrass===true)
    masonry.update(t)
    for(const lot of clods)lot.update(t)
    finale.update(t,ash)
    snapshot=null
    if(t>=20.2&&t<=35.8){
      fireLights[0].intensity=7.2+.65*Math.sin(t*7.5)+.39*Math.sin(t*13.9)
      curLights=fireLights
    }else if(t>=ashAt+.75){
      ashLights[1].intensity=2.4*smooth((t-54.5)/3.5)
      curLights=ashLights
    }
    else{
      sunLights[0].color=storm>.3?'#ff5a48':'#ffba74'
      curLights=sunLights
    }
  }
  function getAnchor(name,tSample=0){
    if(name==='flower')return [flowerPos[0],.02,flowerPos[2]]
    if(name==='laser_cut'||name==='flame_pier'){
      const u=smooth((tSample-7.85)/1.02),x=name==='flame_pier'?span*1.5:span*(1.15-1.8*u),y=name==='flame_pier'?height*.3:height*(.05+.93*u),a=-.12
      return [X+x*Math.cos(a),y,Z-x*Math.sin(a)+1.15]
    }
    if(name==='aqueduct_center')return [X,height*.55,Z]
    if(name==='sky_center')return [0,22,-10]
    if(name==='parkour_boulder'){const p=masonry.evalParkourPos(tSample);return [p.x,p.y+.95,p.z]}
    return name==='center'?[0,0,0]:null
  }
  update(0)
  return {group,preset:'meadow-aqueduct',setHits,getAnchor,getLights,update,heightAt:land.heightAt,landings:masonry.landings,
    get haze(){return haze},get archBroken(){return archBroken},get scorched(){return scorched},get blasted(){return blasted},get cloudsParted(){return cloudsParted},
    dispose:()=>disposeTree(group)}
}
