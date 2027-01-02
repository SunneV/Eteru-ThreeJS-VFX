import {languages,wishOf} from './words.js'

// The wheel of the wishes: six places on its upper rim, high in the night sky
// over the year, where nothing outshines them. It is laid out as the viewer
// sees it, in shares of half the picture, and every place stands at its own
// depth, so that the wheel moves in space when the camera does.
const EYE=[0,2.6,11.2],AIM=5.3,FAR=Math.hypot(EYE[2],AIM-EYE[1]),HALF=FAR*Math.tan(29*Math.PI/180)
const UP=EYE[2]/FAR,TILT=(AIM-EYE[1])/FAR
// The place that is seen `x` to the right and `y` over the middle of the
// picture, `way` metres into it. x and y are metres at the figures.
export const seen=(x,y,way)=>{const near=way/FAR,high=y*near;return [x*near,EYE[1]+TILT*way+UP*high,EYE[2]-UP*way+TILT*high]}
// Pairs of places, one to the left and one to the right: close over the
// figures, at the ends of the arch, and at its top. Right, up, depth, width.
const pairs=[[.225,.37,-1.2,.385],[.675,.525,-.4,.39],[.26,.765,1.2,.46]],HUB=[0,-.6]
const LINES=.20*HALF,EM=.108*HALF
// A pair comes every one and a half beats and stays until its place is needed
// again. The last three pairs stand until the year breaks.
export const FIRST=1.75,EVERY=.6,STAYS=1.68
export function wheelOf(order,direction){
  const texts=order.map((i,k)=>{const wish=wishOf(languages[i]),wide=pairs[(k>>1)%pairs.length][3]*HALF;return {...wish,em:Math.min(wide/wish.wide,LINES/wish.high,EM)}})
  const slotOf=k=>{const [x,y,deep]=pairs[(k>>1)%pairs.length];return [k%2?x:-x,y,deep]}
  // Where a text stands and how large one of its lines is there.
  const place=(k,turn,near=1)=>{
    const [x,y,deep]=slotOf(k),a=-direction*turn,c=Math.cos(a),s=Math.sin(a),dx=x-HUB[0],dy=y-HUB[1],way=FAR+deep
    return [...seen((HUB[0]+(dx*c-dy*s)*near)*HALF,(HUB[1]+(dx*s+dy*c)*near)*HALF,way),texts[k].em*way/FAR]
  }
  return {texts,place,born:k=>FIRST+EVERY*(k>>1)+.12*(k%2)}
}
