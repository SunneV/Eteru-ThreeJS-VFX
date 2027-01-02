// Render two short resonators once per audio context. The same voice
// scheduler handles them and the decoded bank, even during a magnet sweep.
function strike(buffer,hz,start,attack,decay,gain,partials){
  const sr=buffer.sampleRate,data=buffer.getChannelData(0)
  const offset=Math.round(sr*start),tail=sr*.018
  for(const [ratio,weight,damping] of partials){
    const frequency=hz*ratio
    if(frequency>=sr*.46)continue
    const angular=2*Math.PI*frequency/sr
    const attackStep=1/(sr*attack),fall=Math.exp(-damping/(sr*decay))
    let level=weight*gain
    for(let i=offset;i<data.length;i++){
      const n=i-offset
      const u=Math.min(1,n*attackStep,(data.length-1-i)/tail)
      data[i]+=Math.sin(n*angular)*level*u*u*(3-2*u)
      level*=fall
    }
  }
}

export function pickupSounds(ctx,add){
  const make=duration=>ctx.createBuffer(1,Math.ceil(duration*ctx.sampleRate),ctx.sampleRate)
  // Soft glass, with an octave and a quickly vanishing upper partial.
  const xp=make(.157)
  strike(xp,523.25,0,.0055,.047,1,[[1,.85,1],[2.003,.24,1.42],[3,.1,2.25]])
  add('xp_glass',xp)
  // Two contacts of one coin. Keep the high metal modes in the attack.
  const coin=make(.205)
  const alloy=[[1,.72,1],[1.999,.24,1.38],[2.71,.12,3.54],[3.86,.075,4.2]]
  strike(coin,783.99,0,.0028,.032,.87,alloy)
  strike(coin,1174.66,.038,.0037,.055,1,alloy)
  add('coin_pair',coin)
}

// Count audible notes, not pickup objects. A simultaneous stack cannot jump
// directly to the top note. The ceiling is a major third above the root.
export function createPickupPhrase(){
  let last=-Infinity,step=0
  function next(t){
    const gap=t-last
    step=gap<.64?Math.min(8,step+1):gap<.95?Math.max(0,step-3):0
    last=t
    return 2**(step/24)
  }
  return {next,reset(){last=-Infinity;step=0}}
}
