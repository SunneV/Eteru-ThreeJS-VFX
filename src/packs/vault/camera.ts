// Story rail of the vault kind: authored phases, the royal prism (2733)
// with its own stage shots, the relic light.
import {vaultPhases} from './score.js'
import {vaultFrame,vaultLight} from './direction.js'

const {sin,PI,min,max}=Math
const ease=(t,a,b)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
const prismDuration=5.2
const shots=s=>s.markStyle==='vault-prism'?[[0,'Above the core'],[1.26/prismDuration,'Contact'],[1.72/prismDuration,'Crown orbit'],
  [3.26/prismDuration,'Blade pursuit'],[3.9/prismDuration,'Explosion view']]:
  (s.phases??vaultPhases(s.variant,s.loop)).map(([at],i)=>[at,['Establish','Track','Focus','Withdraw'][i]])

function trackPrism(frame,time,reach){
  const lock=ease(time,.87,1.6)*(1-ease(time,3.26,3.94))
  frame.yaw+=.34*reach*sin(PI*ease(time,1.26,3.26))
  frame.aim+=.71*reach*lock
  frame.zoom-=.16*reach*lock
  frame.rush=.46*reach*sin(PI*ease(time,3.26,3.9))
}
// Camera hooks receive normalized phase. The prism score is in seconds.
function move(state,frame,phase,_travel,_gate,_sign,reach){
  if(state.markStyle==='vault-prism')trackPrism(frame,phase*prismDuration,reach)
}
function push(s,local,drift,smooth,cutoff){
  if(s.markStyle!=='vault-prism')return null
  const lock=smooth(cutoff(local,0,1.26))*(1-smooth(cutoff(local,3.26,4.35)))
  return {zoom:.121*drift*lock,yaw:.05*drift*lock}
}
export const vaultCamera={story:true,rail:true,shots,frame:vaultFrame,light:vaultLight,move,push}
