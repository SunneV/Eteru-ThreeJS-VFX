export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export const smooth=(x)=>{const u=clamp(x,0,1);return u*u*(3-2*u)}

// First positive contact time for y(t) = height + speed*t - gravity*t*t/2.
export function landingTime(height,speed,groundY,gravity){
  return (speed+Math.sqrt(speed**2+2*gravity*(height-groundY)))/gravity
}
