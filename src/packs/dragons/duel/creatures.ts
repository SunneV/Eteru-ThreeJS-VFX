import type {RenderNode} from '../../../core/renderNode.js'
import {Color,Group,Quaternion,Vector3} from 'three'
import {birdFigure,birdFigureOf,birdPathOf,mouthOf,quillsOf,wingsOf} from '../../../core/formKit/index.js'
import {strokeSum} from '../../../core/formKit/birdWings.js'
import {shelf} from '../../../core/shelf.js'
import {gritTile} from '../../../core/matter/grit.js'
import {dragonAura} from '../aura.js'
import {dragonBody} from '../body.js'
import {HZ} from '../flight.js'
import {lightUniforms} from '../light.js'
import {pulse,pulsesOf} from '../pulse.js'
import {boneOf} from '../rig.js'
import {dragonTrail} from '../trail.js'
import {dragonWings} from '../wings.js'
import {BIRD_COLUMNS,BIRD_HZ,BIRD_LIVES,DRAGON_LIVES,HITS,bakeBird,bakeDragon,birdAims,birdAt,birdDoes,birdGrown,birdStrokes,dragonAt,dragonGrown,dragonStrokes,lifeAt,looks,on,spitsAt} from './flights.js'
import {DUEL,SKY,eased,struck} from './score.js'
import {eyeAt} from './shots.js'
import {COMES} from './course.js'
import {WIDE,openOf} from './gates.js'
import {lanceOf} from './lance.js'
import {DOORS} from './doors.js'
import {throughDoor} from './through.js'
import {heartAt} from './heart.js'

// The two that are called: the phoenix and the storm dragon as they are in
// their own summonings, with the flights and the acting of the duel. Each flight
// is written in three maps, all of them share the same programs.
// The door one comes through, in the space of the creature. Once all of it is out
// the opening runs apart, so nothing of it appears at once.
const doorOf=(door,storm,T,at,s=1)=>{
  const u=T-(storm?dragon:bird)-(storm?.5:.42),on=u<.6,{at:mid,size,way}=DOORS[2+storm]
  door.way.copy(way);door.pane.set((mid.x-at.x)/s,(mid.y-at.y)/s,(mid.z-at.z)/s,on?Math.max(.01,WIDE*size*.985*Math.min(1,openOf(2+storm,T))*(1+Math.max(0,u)*40))/s:0)
  return on
}
const NONE=new Vector3()
const {bird,dragon,slices,first,answers,cries,sweeps,swept,duels,widens,bursts,drinks,last}=DUEL
// Three flights take a second or two to work out. The dragon's are always the
// same, those of the bird change with its wings, none with the level of detail.
type TextureHandle = Pick<import('three').Texture,'dispose'>
const birds=shelf<{bodyMap:TextureHandle,wingMap:TextureHandle}[]>(3,lives=>{for(const l of lives){l.bodyMap.dispose();l.wingMap.dispose()}}),wyrms=shelf<{map:TextureHandle,skin:TextureHandle}[]>(1,lives=>{for(const l of lives){l.map.dispose();l.skin.dispose()}})
const turned=new Quaternion(),never=900,SIZE=1.2,BEATS=6,CLOCK=90
// Her first life begins on second twenty of her own clock, where she tears
// herself out of the fire and grows her feathers.
const marks={take:CLOCK,lands:.01,rises:20.1,opens:20.28,soars:never,stops:never,bursts:never,shows:never,cries:never,leaves:never,hits:CLOCK-.5,reborn:never}
const acts={looks:'float looksAt(float T){return bodyAt(T,3).w;}',strain:'uniform float uStrain;\nfloat diveAt(float T){return uStrain;}',sunlit:'uniform float uSun;\nfloat sunlit(float T){return uSun;}',cryOf:'uniform float uCry;\nfloat cryOf(float T){return uCry;}',trails:'1.6',
  // It burns from the quill on: a long feather seen from its edge is no wider than
  // a hair, and a flame that starts behind it would fly beside the wing.
  catches:'.16',
  // From far away one orange is a flat shape. The great pair burns, from a deep
  // red arm to its golden ends, and what is behind it glows in its shadow.
  graded:`
vec3 graded(vec3 c,Hit h){
  float k=h.seat.z;
  if(k>2.5)return c;
  float arm=smoothstep(.015,.085,h.seat.w)*(1.-.45*h.seat.y),far=smoothstep(.1,1.,h.seat.y)*smoothstep(.15,.9,h.uv.y),front=k<.5?1.:k<1.5?.62:.44,low=1.-front*(1.-.62*arm);
  c*=mix(vec3(1.),vec3(.70,.24,.14),low);
  c*=1.+vec3(.45,.62,.70)*far*front;
  return c;
}`}
const figure=birdFigureOf(marks,{way:birdPathOf(marks,{from:'mapFrom',hz:BIRD_HZ,columns:BIRD_COLUMNS},true),beats:BEATS,acts})
export function duelBird(group,{plan,uniforms,detail}){
  const {roll}=plan,form={roll,count:3,layout:plan.seed%3,shape:roll.int(0,2),tails:roll.int(6,9),size:1},wings=wingsOf(form),{vane,slims,pairs,reach}=wings
  const key=JSON.stringify([pairs,reach]),lives=birds.borrow(key,()=>BIRD_LIVES.map(l=>bakeBird(l,{pairs,reach,size:SIZE,eyeAt}))),root=new Group()
  root.name='Phoenix of the duel';group.add(root)
  root.userData.warmTextures=()=>lives.flatMap(l=>[l.bodyMap,l.wingMap])
  const own={...uniforms,life:{value:0},mapFrom:{value:20},uStrain:{value:0},uSun:{value:0},uCry:{value:0},uGrit:{value:gritTile()},lively:{value:.6},pace:{value:4},slender:{value:slims[0]},second:{value:CLOCK},torn:{value:vane.torn*.8},point:{value:vane.point},heading:{value:1},prey:{value:new Vector3()},tall:{value:SIZE},grow:{value:0},
    strokes:{value:Array.from({length:BEATS},()=>new Vector3(-9,-8,0))},bodyMap:{value:lives[0].bodyMap},wingMap:{value:lives[0].wingMap}}
  birdFigure(root,{figure,roll,uniforms:own,detail,quills:quillsOf(form,wings,detail.level).filter(([seat])=>seat[2]<7.5),tails:form.tails,hides:true})
  // Her body lies in the same air as her wings: the haze of the valley is drawn
  // over what is solid, and a breast that turns pale between burning wings is wrong.
  root.traverse((m:RenderNode)=>{if(m.material&&!m.material.transparent){m.material.transparent=true;m.renderOrder=2.9}})
  const door=throughDoor(root,new Color(.34,.075,.012),2.1,uniforms)
  const q=new Vector3()
  return {group:root,
    tick(T){
      const i=lifeAt(BIRD_LIVES,T),{from,to,at}=BIRD_LIVES[i],t=T-from+at
      root.visible=T>bird-COMES+.12&&T<to-.04&&birdAt(T,q).y>-15
      if(!root.visible)return
      doorOf(door,0,T,NONE);door.blaze.set(2.9,1.35,.36,lanceOf(0,T))
      own.life.value=t/CLOCK;own.mapFrom.value=at;own.bodyMap.value=lives[i].bodyMap;own.wingMap.value=lives[i].wingMap
      const does=birdDoes(T);own.uStrain.value=does.strain;own.uSun.value=does.sun;own.uCry.value=does.cries
      // Only the strokes of this moment.
      const last1=birdStrokes.findLastIndex(b=>b[0]<=T)
      own.strokes.value.forEach((v,k)=>{const b=birdStrokes[last1-k+1];if(b)v.set((b[0]-from+at)/CLOCK,(b[0]+b[1]-from+at)/CLOCK,b[2]);else v.set(-9,-8,0)})
    },
    // Its mouth: the flame comes out of it.
    beak(T,out){
      lives[lifeAt(BIRD_LIVES,T)].turn(T,turned)
      return mouthOf({aim:birdAims(T),...birdDoes(T),looks:looks(T),spits:spitsAt(T,turned,SIZE)},out).multiplyScalar(SIZE*birdGrown(T)).applyQuaternion(turned).add(birdAt(T,q))
    },
    dispose(){birds.giveBack(key)}}
}
// Vapour wherever it is fast: the faster, the more is torn off.
const chest=boneOf.chest*2+1
const story={shade:.55,born:[.1,.2],stops:never,flung:'0.',
  gives:`float f1=max(4.,min(t,uT)*${HZ.toFixed(1)});vec3 w1=(then(${chest},f1)-then(${chest},f1-4.)).xyz*${(HZ/4).toFixed(1)};float race=smoothstep(22.,66.,length(w1));
  return seat.x<1.5?.08+.26*race:.05+.38*race;`}
export function duelDragon(group,{plan,uniforms,detail}){
  const lives=wyrms.borrow('all',()=>DRAGON_LIVES.map(bakeDragon)),root=new Group(),{roll}=plan,p=new Vector3()
  root.name='Dragon of the duel';group.add(root)
  root.userData.warmTextures=()=>lives.flatMap(l=>[l.map,l.skin])
  const own={...uniforms,...lightUniforms(),uPose:{value:lives[0].map},uSkin:{value:lives[0].skin},uFrame:{value:0},uSpark:{value:0}},HEAD=new Vector3(),heart=new Vector3(),mouth=new Vector3(0,-.14,4.72)
  dragonBody(root,{uniforms:own,detail})
  dragonWings(root,{roll,uniforms:own,detail})
  dragonAura(root,{roll,uniforms:own,detail})
  dragonTrail(root,{roll,uniforms:own,detail,story})
  const door=throughDoor(root,new Color(.020,.038,.075),2.6,uniforms,1.65),beats=pulsesOf(dragonStrokes,dragon-2.6,last+2)
  // It grows round its own breast.
  const grown=(T,v)=>{const s=dragonGrown(T);return s>1?v.sub(dragonAt(T,p)).multiplyScalar(s).add(p):v}
  const life=T=>lifeAt(DRAGON_LIVES,T),joint=(w,j,T,out)=>{const i=life(T);return grown(T,lives[i].joint(w,j,T-DRAGON_LIVES[i].from,out))}
  const shoots=[[slices-.05,first,.8,.2],[answers-.05,answers+1.3,.5,.2],[sweeps-.05,swept,.5,.2],[widens-.1,bursts,3.5,.25,1.3],...[0,2,4,6].map(k=>[duels+.8*k,duels+.8*k+.5,.35,.15])]
  return {group:root,uniforms:own,joint,
    head(T,out){const i=life(T);return grown(T,lives[i].point('head',mouth,T-DRAGON_LIVES[i].from,out))},
    tick(T,flash){
      const i=life(T),{from,to}=DRAGON_LIVES[i],t=T-from,s=dragonGrown(T),flight=lives[i]
      root.visible=t>.12&&T<to-.05&&dragonAt(T,p).y>-20
      if(!root.visible)return
      dragonAt(T,p);root.scale.setScalar(s);root.position.copy(p).multiplyScalar(1-s)
      door.after(doorOf(door,1,T,root.position,s));door.blaze.set(.75,1.55,2.9,lanceOf(1,T));door.home.set(root.position.x,root.position.y,root.position.z,s)
      own.uPose.value=flight.map;own.uSkin.value=flight.skin
      own.uT.value=t;own.uFrame.value=Math.min(flight.count-1.001,Math.max(0,t)*HZ)
      own.uFlash.value.splice(0,4,(flash.x-root.position.x)/s,(flash.y-root.position.y)/s,(flash.z-root.position.z)/s,flash.w/(s*s))
      const glows=heartAt(T,heart);own.uHeart.value.splice(0,4,(heart.x-root.position.x)/s,(heart.y-root.position.y)/s,(heart.z-root.position.z)/s,.85*glows)
      // Its seams fill with light from the tail to the head before it breathes.
      const fires=on(shoots,T),storm=on([[drinks,last,.6,.1]],T),hit=HITS.reduce((n,[h,k])=>Math.max(n,k*struck(h,.35,T)),0)
      own.uCharge.value=fires>0?Math.min(1,fires+.0):1
      own.uBurn.value=Math.max(.90*on([[dragon-.1,dragon+2.6,.25,1.0]],T),.75*on([[cries+1.4,cries+2.7,.4,.5]],T),(.35+.9*fires)*Math.min(1,fires*4),.6*hit,.75*storm)
      pulse(beats,T,own)
      const beat=t>0?Math.max(0,strokeSum(dragonStrokes,T)[2]):0
      own.uSpark.value=Math.min(1,.18+beat*.8+flash.w*.03+.6*Math.max(struck(dragon,.6,T),struck(dragon+SKY.brakes,.6,T))+.8*fires+.6*storm+.9*hit)
      this.head(T,HEAD);HEAD.sub(root.position).divideScalar(s);own.uLamp.value.splice(0,4,HEAD.x,HEAD.y,HEAD.z,own.uBurn.value*own.uCharge.value*(1.2+3*Math.min(1,fires)))
    },
    dispose(){wyrms.giveBack('all')}}
}
