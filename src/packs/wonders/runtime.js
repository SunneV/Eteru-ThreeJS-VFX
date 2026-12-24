import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {travelGain} from '../../engine/impactMotion.js'
import {flightOf} from './flight.js'
import {forms} from './forms/index.js'
import {wonders} from './list.js'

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
function frame(s,p){
  const wonder=wonderOf(s),{camera,fit=1}=wonder,flight=flights.get(wonder)?.(p*wonder.duration),calm=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
  let i=1
  while(i<camera.length-1&&camera[i][0]<p)i++
  const [a,b]=[camera[i-1],camera[i]],u=smooth(Math.min(1,Math.max(0,(p-a[0])/(b[0]-a[0]))))
  const wide=camera.reduce((far,k)=>Math.hypot(...k[1])>Math.hypot(...far[1])?k:far),far=(s.spellReach??1)*(s.girth??1)
  const part=n=>a[n].map((x,j)=>mix(wide[n][j],flight?flight[n-1][j]:mix(x,b[n][j],u),calm)*far),eye=part(1),aim=part(2),lens=mix(wide[3],flight?.[2]??mix(a[3],b[3],u),calm)
  return {eye,aim,lens,bank:0,rush:0,half:Math.hypot(...eye.map((x,j)=>x-aim[j]))*Math.tan(lens*Math.PI/360),fitLens:fit}
}
const camera={story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},0),shots:s=>s.phases??[[0,'Gather']],cuts:()=>[]}

export default definePackRuntime({key:'wonders',kinds:[defineRuntime({kind:'wonder',render,camera,look:{glow:2,light:6},loopRestart:true})]})
