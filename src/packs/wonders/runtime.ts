import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {travelGain} from '../../engine/impactMotion.js'
import {flightOf} from './flight.js'
import {forms} from './forms/index.js'
import {render as unwrap,wonderOf as wonderInside} from './gift/index.js'
import {LAST,OPEN,wayInto} from './gift/timing.js'
import {wonders} from './list.js'
import * as clock from './midnight/clock.js'
import * as rocket from './midnight/rocket.js'
import * as title from './midnight/title.js'
import * as year from './midnight/year.js'

const wonderOf=s=>wonders[s.variant]??wonders[0]
const smooth=u=>u*u*(3-2*u),mix=(a,b,k)=>a+(b-a)*k

function render(group,recipe){
  const reach=recipe.spellReach??1
  group.scale.setScalar(reach)
  return forms[wonderOf(recipe).form](group,recipe)
}

// On a narrow screen the camera keeps its place and takes a wider lens: behind
// it stand mountains. `fit` is the width a wonder needs against its height.
// The camera runs through the marks of a wonder: phase, eye, aim, lens. A
// wonder with a `flight` never stops at one. The calm view stands where it
// sees everything.
const flights=new Map(wonders.filter(w=>w.flight).map(w=>[w,flightOf(w.flight)]))
function frameOf(wonder,s,p){
  const {camera,fit=1}=wonder,flight=flights.get(wonder)?.(p*wonder.duration),calm=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
  let i=1
  while(i<camera.length-1&&camera[i][0]<p)i++
  const [a,b]=[camera[i-1],camera[i]],u=smooth(Math.min(1,Math.max(0,(p-a[0])/(b[0]-a[0]))))
  const wide=camera.reduce((far,k)=>Math.hypot(...k[1])>Math.hypot(...far[1])?k:far),far=(s.spellReach??1)*(s.girth??1)
  const part=n=>a[n].map((x,j)=>mix(wide[n][j],flight?flight[n-1][j]:mix(x,b[n][j],u),calm)*far),eye=part(1),aim=part(2),lens=mix(wide[3],flight?.[2]??mix(a[3],b[3],u),calm)
  return {eye,aim,lens,fitLens:fit}
}
const shotOf=({eye,aim,lens,fitLens})=>({eye,aim,lens,fitLens,bank:0,rush:0,half:Math.hypot(...eye.map((x,j)=>x-aim[j]))*Math.tan(lens*Math.PI/360)})
const frame=(s,p)=>shotOf(frameOf(wonderOf(s),s,p))
const camera={story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},0),shots:s=>s.phases??[[0,'Gather']],cuts:()=>[]}

// A gift is watched from close by. When it opens the camera backs away with
// the light and takes the place from which its wonder is seen.
// It never goes farther than to where the tree still counts.
const BACK=1.35,FAR=8.8
function closer({eye,aim,lens,fitLens}){
  const way=eye.map((x,j)=>x-aim[j]),d=Math.hypot(...way),k=Math.min(1,FAR/d)
  return {eye:way.map((x,j)=>Math.max(aim[j]+x*k,j===1?1.2:-99)),aim,lens:Math.atan(Math.tan(lens*Math.PI/360)*(.35+.65/k))*360/Math.PI,fitLens:Math.min(.92,fitLens)}
}
function giftFrame(s,p){
  const within=wonderInside(s),t=p*LAST,far=s.spellReach??1,wide=closer(frameOf(within,s,s.viewMode==='normal'?0:wayInto(within)(t)/within.duration))
  if(s.viewMode==='normal')return shotOf(wide)
  const k=smooth(Math.min(1,Math.max(0,(t-OPEN+.06)/BACK))),push=smooth(Math.min(1,t/OPEN)),calm=1-Math.min(1,travelGain(s))
  const near={eye:[mix(.95,.62,push),mix(1.55,1.30,push),mix(4.5,3.55,push)].map(x=>x*far),aim:[0,mix(.72,.62,push)*far,0],lens:mix(40,36,push),fitLens:1.05},go=mix(k,1,calm)
  const blend=(a,b)=>Array.isArray(a)?a.map((x,j)=>mix(x,b[j],go)):mix(a,b,go)
  return shotOf(Object.fromEntries(Object.keys(near).map(key=>[key,blend(near[key],wide[key])])) as Parameters<typeof shotOf>[0])
}
const giftCamera={...camera,frame:giftFrame,overview:s=>giftFrame({...s,viewMode:'normal'},0)}

// The parts of the New Year show bring their own marks for the camera.
// A page of words is as wide as its words, so its marks follow the text.
const watched=part=>{const frame=(s,p)=>shotOf(frameOf(typeof part.camera==='function'?{camera:part.camera(s)}:part,s,p));return {...camera,frame,overview:s=>frame({...s,viewMode:'normal'},0)}}
const look={glow:2,light:6}
export default definePackRuntime({key:'wonders',kinds:[
  defineRuntime({kind:'wonder',render,camera,look,loopRestart:true}),
  defineRuntime({kind:'gift',render:unwrap,camera:giftCamera,look,loopRestart:true}),
  ...Object.entries({midnight:clock,wish:rocket,yearfire:year,firewords:title}).map(([kind,part])=>defineRuntime({kind,render:part.render,camera:watched(part),look,loopRestart:true}))
]})
