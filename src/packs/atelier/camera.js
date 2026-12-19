const {sin,PI,min,max}=Math
const ease=(t,a,b)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}

function stages(s){
  if(s.variant===0)return [[0,'Needle Draw'],[0.28,'Harmonic Corset'],[0.74,'Seam Snap'],[0.90,'Golden Afterglow']]
  if(s.variant===1)return [[0,'Armillary Spin'],[0.26,'Frozen Shards'],[0.70,'Temporal Rewind'],[0.92,'Singularity']]
  if(s.variant===2)return [[0,'Hyphae Network'],[0.28,'Chalice Canopy'],[0.56,'Medusa Spores'],[0.82,'Forest Breath']]
  return [[0,'Magnetic Dipole'],[0.28,'Rosensweig Spikes'],[0.56,'Slag Bombardment'],[0.82,'Forge Ricochet']]
}

function move(s,result,p,travel,gate,sign,reach){
  const push=min(1.1,travel/0.75)*gate
  if(s.variant===0){
    const snap=ease(p,0.68,0.82)
    result.yaw+=sign*reach*(0.45-0.85*ease(p,0.08,0.88))
    result.zoom+=push*(0.24*ease(p,0.2,0.68)-0.32*snap)
    result.rush=0.22*reach*sin(PI*snap)
  }else if(s.variant===1){
    const hold=ease(p,0.22,0.32)*(1-ease(p,0.68,0.78))
    result.yaw+=sign*reach*(0.65*ease(p,0.24,0.72))
    result.lift+=push*0.85*hold
    result.zoom+=push*(0.18*hold-0.25*ease(p,0.72,0.95))
  }else if(s.variant===2){
    result.lift+=push*(1.15-0.65*ease(p,0.25,0.85))
    result.aim-=push*0.35
    result.yaw+=sign*reach*0.38*sin(PI*p)
  }else{
    const blast=ease(p,0.52,0.68)
    result.lift+=push*(0.6+1.1*blast)
    result.zoom-=push*0.28*blast
    result.rush=0.26*reach*sin(PI*blast)
  }
}

export const atelierCamera={rig:'orbit',stages,move}
