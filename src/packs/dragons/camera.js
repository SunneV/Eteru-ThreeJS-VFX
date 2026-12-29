import {Vector3} from 'three'
import {spline} from '../../shared/showFlight.js'
import {STORM,eased,mix} from './timing.js'

// The camera of the storm dragon, in metres of the dragon. In the air it flies
// along, a little late, so that the mountains run past and the dragon moves in
// the picture. On the ground it stands low in front of the landing, walks along
// the body while it charges and is blown back by the roar.
const {slams,roars,leaps,take}=STORM
// [second, where it flies, seen from the dragon, lens]
const air=[[0,[9,-15,25],50],[1.2,[3,-15,23],48],[2.2,[-3,-11,18],48],[2.9,[-5,-8,14.5],54],[3.6,[-10,-3.5,13.5],60],[4.15,[-7.5,-5.5,15.5],64],[4.75,[3,-4.6,17],64],[5.4,[6,-3.2,16.5],58],[5.95,[3.5,-3,15],56],
  [6.6,[-2.5,-7,16.5],58],[7.3,[-3,-8.5,14],56],[7.9,[-3.6,-8.6,13],52],[8.5,[-4,-6.5,13],58],[9.1,[-4,-8.4,14.4],64],
  [16.9,[1.5,-1,14],60],[17.4,[-1,-4,15.5],62],[18.1,[-3.4,3.6,13.2],60],[18.9,[-3.6,3.4,15.6],54],[take,[-3,-5,25],46]]
// [second, place, lens, what it looks at, how far it follows the dragon]
const ground=[[8.4,[-1.6,3.0,15.4],66,[0,8,0],.75],[9.2,[-1.8,3.0,15.0],66,[0,7,0],.60],[slams,[-2.6,3.0,12.2],62,[0,3.2,1],.12],
  [10.5,[-4.6,3.0,11.2],56,[-.4,3.2,1],.1],[11.3,[-8.4,3.3,3.0],54,[-.4,2.6,-.6],.1],[12.2,[-7.6,3.0,6.6],52,[-.6,2.7,1.4],.1],[roars-.15,[-5.6,2.9,9.8],54,[-.6,4.0,1.4],.1],
  [roars+.35,[-4.6,3.0,14.2],67,[-.1,5.2,.6],.1],[14.3,[-3.4,3.0,14.0],66,[-.1,5.2,.6],.1],[14.9,[-3.0,3.0,14.8],72,[1.2,7.6,.6],.1],[15.7,[-1.2,3.0,13.6],64,[.6,5.6,.4],.1],[16.4,[.8,3.0,11.8],58,[0,3.6,.6],.1],[leaps,[1.6,3.0,13.0],60,[0,4,.6],.45],[17.6,[1.8,3.0,16],62,[0,9,.6],.8]]
const over=(marks,parts)=>{
  const times=marks.map(m=>m[0]),ways=parts.map(of=>spline(times,marks.map(of)))
  return T=>{const s=Math.min(times.at(-1),Math.max(times[0],T));let i=0;while(i<times.length-2&&times[i+1]<s)i++;return ways.map(way=>way(i,s))}
}
const airAt=over(air,[m=>m[1][0],m=>m[1][1],m=>m[1][2],m=>m[2]]),groundAt=over(ground,[m=>m[1][0],m=>m[1][1],m=>m[1][2],m=>m[2],m=>m[3][0],m=>m[3][1],m=>m[3][2],m=>m[4]])
const p=new Vector3(),late=new Vector3(),q=new Vector3()
// Where the dragon was a moment ago, without its shortest swings.
const eases=(place,T)=>{late.set(0,0,0);for(const [back,w] of [[.02,.3],[.12,.4],[.24,.3]])late.addScaledVector(place(Math.max(0,T-back),q),w);return late}
// place(T,out): where the dragon is, side: 1 or -1, calm: 0 to 1.
export function frameOf(place,side,T,calm){
  const flies=Math.max(1-eased(8.45,9.15,T),eased(leaps+.05,17.7,T)),[ax,ay,az,lens1]=airAt(T),[x,y,z,lens2,lx,ly,lz,follow]=groundAt(T)
  place(T,p);eases(place,T)
  const eye=[mix(x*side,late.x+ax*side,flies),mix(y,late.y+ay,flies),mix(z,late.z+az,flies)]
  // In flight it looks between where it was and where it is.
  const aim=[p.x*.65+late.x*.35,p.y*.65+late.y*.35,p.z*.65+late.z*.35].map((v,i)=>mix(mix([lx*side,ly,lz][i],v,follow),v,flies))
  eye[1]=Math.max(3-.8*flies,eye[1])
  const wide=[[-4*side,6,34],[0,12,-4],62]
  const turn=.20*side*(eased(4.2,4.9,T)-eased(5.3,6.0,T))-.12*side*(eased(7.3,7.9,T)-eased(8.2,8.8,T))
  return {eye:eye.map((v,i)=>mix(wide[0][i],v,calm)),aim:aim.map((v,i)=>mix(wide[1][i],v,calm)),lens:mix(wide[2],mix(lens2,lens1,flies),calm),bank:turn*calm}
}
