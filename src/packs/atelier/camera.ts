const {sin,PI,min,max}=Math
const ease=(t,a,b)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}

function stages(s){
  if(s.variant===0)return [[0,'Needle Draw'],[0.28,'Harmonic Corset'],[0.74,'Seam Snap'],[0.90,'Golden Afterglow']]
  if(s.variant===1)return [[0,'Armillary Spin'],[0.26,'Frozen Shards'],[0.70,'Temporal Rewind'],[0.92,'Singularity']]
  if(s.variant===2)return [[0,'Hyphae Network'],[0.28,'Chalice Canopy'],[0.56,'Medusa Spores'],[0.82,'Forest Breath']]
  return [[0,'Magnetic Dipole'],[0.28,'Rosensweig Spikes'],[0.56,'Slag Bombardment'],[0.82,'Forge Ricochet']]
}

function move(state,frame,phase,travel,gate,sign,reach){
  const push=min(1.1,travel/0.75)*gate
  const variant=state.variant
  if(variant===0){
    const snap=ease(phase,0.68,0.82)
    frame.yaw+=sign*reach*(0.45-0.85*ease(phase,0.08,0.88))
    frame.zoom+=push*(0.24*ease(phase,0.2,0.68)-0.32*snap)
    frame.rush=0.22*reach*sin(PI*snap)
  }else if(variant===1){
    const hold=ease(phase,0.22,0.32)*(1-ease(phase,0.68,0.78))
    frame.yaw+=sign*reach*(0.65*ease(phase,0.24,0.72))
    frame.lift+=push*0.85*hold
    frame.zoom+=push*(0.18*hold-0.25*ease(phase,0.72,0.95))
  }else if(variant===2){
    frame.lift+=push*(1.15-0.65*ease(phase,0.25,0.85))
    frame.aim-=push*0.35
    frame.yaw+=sign*reach*0.38*sin(PI*phase)
  }else{
    const blast=ease(phase,0.52,0.68)
    frame.lift+=push*(0.6+1.1*blast)
    frame.zoom-=push*0.28*blast
    frame.rush=0.26*reach*sin(PI*blast)
  }
}

export const atelierCamera={rig:'orbit',stages,move}
