// Normalized effect-local time. These schedules are also consumed by the GPU
// effect builders. Speed, repeats and camera-space transforms belong to the director.
const stages={
  pyre:[[0,.392],[.126,.463],[.29,.49],[.531,.469]],
  ritual:[[0,.516],[.185,.553],[.387,.505],[.627,.373]],
  mythos:[[0,.435],[.155,.485],[.338,.517],[.579,.421]]
}
export const spellSchedule=kind=>stages[kind]||stages.mythos
export function pyreHold(variant){
  return variant>=50&&variant<=59?[.365+.017*(variant-50),.21]:null
}
export const chainDelay=.23
export const gateContact=.55
