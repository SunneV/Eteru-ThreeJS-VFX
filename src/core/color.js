export const isPalette=p=>Array.isArray(p)&&p.length===3&&p.every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))

// Perceptual lightness ramp, with binary search to stay inside the sRGB gamut.
export function swatch(L,C,h){
  const rad=h*Math.PI/180,cosine=Math.cos(rad),sine=Math.sin(rad)
  const rgb=[0,0,0]
  function channels(c){
    const a=c*cosine, b=c*sine
    const l=(L+.3963377774*a+.2158037573*b)**3
    const m=(L-.1055613458*a-.0638541728*b)**3
    const s=(L-.0894841775*a-1.291485548*b)**3
    rgb[0]=4.0767416621*l-3.3077115913*m+.2309699292*s
    rgb[1]=-1.2684380046*l+2.6097574011*m-.3413193965*s
    rgb[2]=-.0041960863*l-.7034186147*m+1.707614701*s
    return rgb
  }
  let lo=0,hi=C
  for(let i=0;i<11;i++){
    const c=(lo+hi)*.5
    channels(c)
    if(rgb[0]<0||rgb[0]>1||rgb[1]<0||rgb[1]>1||rgb[2]<0||rgb[2]>1)hi=c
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
export function harmonize(h,key){
  const angles=chords[key]||chords.analog
  return [swatch(.365,.165,h+angles[0]),swatch(.703,.199,h),swatch(.928,.122,h+angles[2])]
}

const srgbToLin=c=>c<.04045?c*.0773993808:(c*.9478672986+.0521327014)**2.4
const linToSrgb=c=>c<.0031308?c*12.92:1.055*c**.41666-.055
const hexByte=c=>Math.max(0,Math.min(255,Math.round(c*255))).toString(16).padStart(2,'0')
const parseHex=hex=>{const n=parseInt(hex.replace('#',''),16);return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]}
function rgbToHsl(r,g,b){
  const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(min+max)/2
  let h=0,s=0
  if(min!==max){
    const d=max-min
    s=l<=.5?d/(max+min):d/(2-max-min)
    h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4
    h/=6
  }
  return [h,s,l]
}
function hue2rgb(p,q,t){
  if(t<0)t+=1;if(t>1)t-=1
  if(t<1/6)return p+(q-p)*6*t
  if(t<.5)return q
  if(t<2/3)return p+(q-p)*(2/3-t)*6
  return p
}
function hslToRgb(h,s,l){
  h=((h%1)+1)%1;s=Math.max(0,Math.min(1,s));l=Math.max(0,Math.min(1,l))
  if(s===0)return [l,l,l]
  const q=l<=.5?l*(1+s):l+s-l*s,p=2*l-q
  return [hue2rgb(p,q,h+1/3),hue2rgb(p,q,h),hue2rgb(p,q,h-1/3)]
}
export function shiftColorHslSrgb(hex,fn){
  const [r0,g0,b0]=parseHex(hex).map(srgbToLin).map(linToSrgb)
  const [h,s,l]=rgbToHsl(r0,g0,b0)
  const [nh,ns,nl]=fn(h,s,l)
  const [r,g,b]=hslToRgb(nh,ns,nl).map(srgbToLin).map(linToSrgb)
  return '#'+hexByte(r)+hexByte(g)+hexByte(b)
}
export function scaleOffsetHsl(hex,scalar,dh,ds,dl){
  const [sr,sg,sb]=parseHex(hex)
  let r=srgbToLin(sr)*scalar,g=srgbToLin(sg)*scalar,b=srgbToLin(sb)*scalar
  const [h,s,l]=rgbToHsl(r,g,b)
  ;[r,g,b]=hslToRgb(h+dh,s+ds,l+dl)
  return '#'+hexByte(linToSrgb(r))+hexByte(linToSrgb(g))+hexByte(linToSrgb(b))
}

