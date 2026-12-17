// Perceptual lightness ramp, with binary search to stay inside the sRGB gamut.
export function swatch(L,C,h){
  const rad=h*Math.PI/180
  function channels(c){
    const a=c*Math.cos(rad), b=c*Math.sin(rad)
    const l=(L+.3963377774*a+.2158037573*b)**3
    const m=(L-.1055613458*a-.0638541728*b)**3
    const s=(L-.0894841775*a-1.291485548*b)**3
    return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
  }
  let lo=0,hi=C
  for(let i=0;i<11;i++){
    const c=(lo+hi)*.5
    if(channels(c).some(v=>v<0||v>1))hi=c
    else lo=c
  }
  return '#'+channels(lo).map(v=>Math.round(255*Math.max(0,Math.min(1,v<.0031308?v*12.92:1.055*v**(1/2.4)-.055))).toString(16).padStart(2,'0')).join('')
}
export function hueOf(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4)
  const l=Math.cbrt(.41222*r+.53633*g+.05145*b),m=Math.cbrt(.21190*r+.68070*g+.10740*b),s=Math.cbrt(.08830*r+.28172*g+.62998*b)
  return Math.round(Math.atan2(.025904*l+.782772*m-.808676*s,1.977998*l-2.428592*m+.450594*s)*180/Math.PI+360)%360
}
export const chords={analog:[-39,0,42],complement:[180,0,12],triad:[-120,0,120],split:[-150,0,150],mono:[0,0,0]}
export const colorWheel='conic-gradient('+Array.from({length:73},(_,i)=>swatch(.72,.19,i*5)).join(',')+')'
export function harmonize(h,key){
  const angles=chords[key]||chords.analog
  return [swatch(.365,.165,h+angles[0]),swatch(.703,.199,h),swatch(.928,.122,h+angles[2])]
}
