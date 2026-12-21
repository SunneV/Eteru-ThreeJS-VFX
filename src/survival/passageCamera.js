import {MathUtils} from 'three'
import {beat} from './cinematic.js'
import {hallYaw} from './passage.js'
const {lerp}=MathUtils
const {cos,sin,max,min,PI}=Math

// Let each move start while the previous one settles. The close push ends
// just before the glance, the lens follows the turn late, then overtakes
// the last stride and swings around the far shoulder into a low reverse.
export function chapterShot(c,eye,aim,aspect,portraitRadius,tilt,follow){
  const t=c.age
  const stare=beat(t,.025,.79,.78)
  const shoulder=beat(t,1.015,2.13,1.14)
  const push=beat(t,1.97,3.69,1.34)
  const arc=beat(t,3.62,5.04,.94)
  const face=beat(t,4.18,5.52,.88)
  const check=beat(t,4.05,4.79,.81)*(1-beat(t,5.19,6.41,1.27))
  const portrait=min(2.4,max(1,.82/aspect))
  const away=lerp(portraitRadius,1.79*portrait,stare)
  const back=lerp(away,(3.94-1.42*push)*min(1.16,max(1,.72/aspect)),shoulder)
  const yaw=hallYaw-.18*stare+.25*shoulder-.71*sin(shoulder*PI)
    +.145*sin(PI*push)-.07*push-PI*arc+.51*check+.083*sin(PI*c.lift)
  const side=sin(arc*PI)
  const orbit=lerp(back,3.24*portrait,face)+1.08*side+.43*check*(1-face)
  const reach=lerp(orbit,follow,c.lift)
  const followTilt=beat(t,5.56,6.87,1.22)
  const low=lerp(lerp(tilt,.012,stare),.14-.083*push,shoulder)
  const pitch=lerp(low-(.195*side+.142*face)/portrait,.615,followTilt)
  const h=lerp(lerp(lerp(lerp(1.1,1.756,stare),1.21,shoulder),1.29,face),.78,c.lift)
  // Shrink the lateral offset before crossing, keeping the optical axis
  // inside the moving slit, even at the narrowest field of view.
  const bias=(.24*sin(PI*shoulder)+.39*sin(PI*push)+.51*check)/portrait
  const sx=sin(yaw),sz=cos(yaw)
  aim.set(c.x+sz*bias,h,c.z-sx*bias)
  eye.set(sx*cos(pitch),sin(pitch),sz*cos(pitch)).multiplyScalar(reach).add(aim)
  return lerp(34-3.1*stare+17.1*shoulder+9*push-15.5*face+7*(portrait-1)*shoulder*(1-face),34,c.lift)
}

export function chapterBank(c){
  return -.035*sin(PI*c.turn)+.055*sin(PI*beat(c.age,3.64,4.97,.94))-.021*sin(PI*c.lift)
}
