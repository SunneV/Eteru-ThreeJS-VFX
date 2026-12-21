// Portal of Doom has three bass hits before the main phrase. The first
// arrives 160 ms into the recording, followed by two bars at 169 BPM.
export const scoreLead=1.08
export const tearAt=scoreLead+.16
export const roarAt=scoreLead+3.03
export const arrivalTime=scoreLead+5.86

// Retime the existing gate, camera and falcon wing choreography together.
// The clock used by fire, mist and the audio graph stays in real seconds.
export const roarFrame=2.39
export const lastFrame=4.18
export function shotTime(t){
  if(t<=tearAt)return .18*Math.max(0,t-scoreLead)/.16
  if(t<=roarAt)return .18+(roarFrame-.18)*(t-tearAt)/(roarAt-tearAt)
  return roarFrame+(lastFrame-roarFrame)*(t-roarAt)/(arrivalTime-roarAt)
}
