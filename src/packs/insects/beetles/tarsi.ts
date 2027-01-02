import {model} from '../model.js'

// All six copies use the same four bone intervals. Teeth are attached to
// the widening tibia, and a pair of opposed hooks ends the leaning pads.
export function tarsi(detail){
  const m=model(detail)
  m.line(0,[[0,0,0],[.021,.39,.042],[0,1,0]],
    u=>.038+.043*Math.sin(3.13*u)**.82,detail.pick(15,9,5),detail.pick(12,8,5))
  m.oval(0,[0,.06,0],[.057,.196,.054],0,0,detail.pick(13,9,5))
  m.line(1,[[0,0,0],[-.028,.45,.023],[0,1,0]],
    u=>.044+.022*u+.011*Math.sin(u*6.37),detail.pick(16,9,6),detail.pick(11,7,5))
  m.oval(1,[0,0,0],[.069,.128,.071],0,0,detail.pick(12,8,5))
  for(let i=0;i<5;i++){
    const u=.246+i*.142
    m.line(1,[[-.024,u,.03],[-.049,u+.054,.061],[-.067,u+.14,.114+.008*i]],
      q=>.036-.034*q,detail.pick(6,4,3),detail.pick(6,5,4))
    if(detail.level===0)m.line(1,[[.031,u,.019],[.056,u+.113,.043],[.082,u+.163,.031]],
      q=>.009-.008*q,4,4)
  }
  m.line(2,[[0,0,0],[.019,.546,.003],[0,1,0]],u=>.03+.009*Math.sin(u*11.06))
  for(let i=0;i<4;i++)m.oval(2,[.013,i*.251,0],[.041,.124,.049],.112,0,detail.pick(9,7,5))
  m.line(3,[[0,0,0],[.006,.49,0],[0,.824,0]],q=>.031-.009*q,detail.pick(7,5,4))
  for(const s of [-1,1])m.line(3,[[0,.44,0],[.023,.659,.041*s],[.019,.887,.046*s],[0,1,.021*s]],
    q=>.021-.018*q,detail.pick(8,6,4))
  return m.finish()
}
