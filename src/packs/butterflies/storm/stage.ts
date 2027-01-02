import {Vector3} from 'three'
import {play} from '../../../core/choreography/stage.js'
import {GIANT,HEART,PERCH,STORM,stormPlan} from './score.js'
import {stormFlight} from './flight.js'
import {rimRows,wingBook} from './book.js'
import {insects} from './insects.js'
import {pollen} from './pollen.js'

const eased=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
const gust=(t,at,rate)=>t<at?0:Math.exp(-(t-at)*rate)

export function renderStorm(root,recipe,record){
  const perch=new Vector3(PERCH[0],PERCH[1]+.2,PERCH[2]-1.1)
  return play(root,recipe,record,stage=>{
    const {detail,group,power,light,picture}=stage,seed=recipe.seed,own=stormPlan(seed),count=Math.max(60,detail.copies(own.count*detail.pick(1,.42,.16)))
    const flight=stormFlight({count,own,seed}),rims=rimRows(own,seed),book=wingBook({size:detail.pick(512,256,128),rims,seed})
    const uniforms={...stage.uniforms,uLamp:{value:new Vector3(...HEART)},uLit:{value:0},uFlash:{value:0}}
    // A lake under them answers the burst and both strokes of the giant.
    const strike=(t,at,wide,deep)=>t<at||t>at+7?null:[0,GIANT[2],t-at,wide,deep*power],water={waves:[],dents:[],lamp:[0,0,0,0,1,.85,.6],below:[]}
    group.userData.water=water
    const swarm=insects(group,{flight,book,rims,uniforms,detail}),dust=pollen(group,{flight,uniforms,detail,seed})
    function tick(t){
      const {bursts,wakes,gathers,stands,beats,again,leaves,stays,melts,take}=STORM,own=eased(stays-.8,stays,t)*(1-eased(melts,melts+.5,t))
      swarm.show(t>.03&&t<take-.03);dust.visible=t>bursts-.1
      // The light they sleep around, then the heart of the storm and of the giant.
      const sleep=eased(.1,1.2,t)*(.55+.12*Math.sin(t*3.1)+1.1*eased(wakes,bursts-.1,t)),storm=.62*(1-eased(bursts,bursts+1.4,t)),body=.85*eased(gathers+.8,stands,t)*(1-eased(leaves,leaves+1.3,t))
      const lit=(t<bursts?sleep:1.7*gust(t,bursts,1.5)+storm*.6)+body+2.1*gust(t,beats,2.4)+1.1*gust(t,again,2.8)+.34*own+.6*gust(t,stays,2.6)
      uniforms.uLit.value=lit*power*2.3
      uniforms.uFlash.value=power*(.62*gust(t,bursts,3.4)+.55*gust(t,beats,3.2)+.26*gust(t,again,3.6)+.3*gust(t,stays,3.4))
      const u=eased(bursts+.4,stands,t);uniforms.uLamp.value.set(0,HEART[1]+(GIANT[1]-HEART[1])*u,GIANT[2]*u+.7*u).lerp(perch,eased(leaves+.4,stays-.4,t))
      light.position[0]=0;light.position[1]=uniforms.uLamp.value.y;light.position[2]=uniforms.uLamp.value.z
      light.intensity=(5.2*lit+16*gust(t,bursts,2.2)+26*gust(t,beats,2.4))*power;light.distance=19
      water.waves=[strike(t,bursts+.02,1.5,.16),strike(t,beats+.10,2.6,.34),strike(t,again+.08,2,.16)].filter(Boolean)
      water.lamp[1]=uniforms.uLamp.value.y;water.lamp[2]=uniforms.uLamp.value.z;water.lamp[3]=2.2*lit*power
      picture.hush=.5*Math.max(eased(bursts-.6,bursts-.08,t)*(1-eased(bursts-.03,bursts+.05,t)),eased(beats-.5,beats-.1,t)*(1-eased(beats-.04,beats+.05,t)))
      picture.shaft=.16*gust(t,bursts,3)+.18*gust(t,beats,3)+.05*body;picture.blur=0
    }
    tick.dispose=()=>{book.dispose()}
    return tick
  })
}
