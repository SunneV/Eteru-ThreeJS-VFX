// Story rail of the vault kind: authored phases, the royal prism (2733)
// with its own stage shots, the relic light.
import {vaultPhases} from './score.js'
import {vaultFrame,vaultLight} from './direction.js'

const {sin,PI,min,max}=Math
const ease=(t,a,b)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
const shots=s=>s.markStyle==='vault-prism'?[[0,'Above the core'],[1.26/5.2,'Contact'],[1.72/5.2,'Crown orbit'],
  [3.26/5.2,'Blade pursuit'],[3.9/5.2,'Explosion view']]:
  (s.phases??vaultPhases(s.variant,s.loop)).map(([at],i)=>[at,['Establish','Track','Focus','Withdraw'][i]])
function move(s,result,p,travel,gate,sign,reach){
  if(s.markStyle!=='vault-prism')return
  const t=p*5.2,prism=ease(t,.87,1.6)*(1-ease(t,3.26,3.94))
  result.yaw+=.34*reach*sin(PI*ease(t,1.26,3.26))
  result.aim+=.71*reach*prism
  result.zoom-=.16*reach*prism
  result.rush=.46*reach*sin(PI*ease(t,3.26,3.9))
}
function push(s,local,drift,smooth,cutoff){
  if(s.markStyle!=='vault-prism')return null
  const lock=smooth(cutoff(local,0,1.26))*(1-smooth(cutoff(local,3.26,4.35)))
  return {zoom:.121*drift*lock,yaw:.05*drift*lock}
}
export const vaultCamera={story:true,rail:true,shots,frame:vaultFrame,light:vaultLight,move,push}
