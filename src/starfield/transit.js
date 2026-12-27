// The camera, jet animation and sound all count down to helm control at zero.
export const jumpDuration=3.8
export const jumpBeat={focus:.135,impact:.18,crossing:.245,open:.43,reveal:.76,fade:.88}
// The first pressure peak in both engine samples follows their onset.
export const jumpCue=jumpDuration*(1-jumpBeat.impact)+.064
export const ignitionLead=.78
export const plumeLead=.61

// The destination title follows the iris, including a held or paused jump.
export function arrivalOpacity(left){
  const t=1-left/jumpDuration
  const p=Math.max(0,Math.min(1,(t-jumpBeat.open)/.13,(1-t)/.16))
  return p*p*(3-2*p)
}
