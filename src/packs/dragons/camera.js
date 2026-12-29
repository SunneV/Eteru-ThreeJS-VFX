import {Vector3} from 'three'
import {spline} from '../../shared/showFlight.js'
import {STORM,eased,mix} from './timing.js'

// The camera of the storm dragon, in metres of the dragon. It is always lower
// than the dragon, so that the eye feels how big it is. It waits under the cloud
// until it comes out and passes over the lens, flies along through the climb,
// falls ahead of it to the ground, and from there on stands low in the valley:
// before the wings that are thrown open, beside the breath, before the landing.
const {leaves,opens,charges,spits,widens,spent,slams,looks,roars,quiet,leaps,take}=STORM
// [second, where it flies, seen from the dragon, lens]
const air=[[0,[1.4,-1.9,8.6],38],[.9,[2.0,-2.7,9.0],40],[1.6,[4.5,-5.4,11],44],[2.2,[7.5,-8,12],50],[3.5,[1,-6.5,6.5],60],[4.0,[-7,-4.6,8],62],[4.6,[-9,-4,9.5],60],[5.2,[-8.5,-5,11],58],[5.8,[-2,-6,13],58],[6.4,[4,-6.5,13.5],54],[6.9,[7,-6.5,12],50],
  [7.4,[9,-5.5,9],50],[8.0,[9,-5.5,7.5],52],[8.6,[5,-9,9],60],[leaps,[2,-1.5,12],62],[21.6,[1,-6,13],64],[22.3,[-2,-9,16],58],[take,[-5,-12,24],46]]
// [second, place, lens, what it looks at, how far it follows the dragon]
const ground=[[0,[-1,40.5,-28],46,[0,48,-40],1],[leaves+.2,[-.6,38.4,-27.4],54,[0,48,-36],1],[4.4,[3,39,-26],60,[8,44,-26],1],
  [8.4,[3,8,-10],64,[0,16,-20],1],[9.1,[-.6,3.0,-11.4],72,[0,12,-21],.9],[9.6,[-1.4,2.8,-6.8],74,[0,10.5,-17],.85],[10.3,[-3.4,2.7,1.4],66,[0,10.5,-14],.7],[charges+.6,[-7,2.6,2.5],56,[0,12,-12],.6],[spits-.35,[-10,2.7,2.5],50,[0,10.8,-10.5],.5],
  [spits+.05,[-10.5,3.0,4.5],54,[0,8.4,-7.6],.20],[widens+.15,[-12.6,3.6,8.5],62,[0,6.8,-6.0],.12],[spent-.2,[-13.6,4.2,11.2],60,[0,7.0,-5.6],.12],[spent+.35,[-14,4.6,13],66,[0,7.4,-4],.14],
  [15.5,[-9.6,3.6,12.4],62,[0,7,-2],.5],[slams,[-5.4,3.4,11.0],66,[0,3.0,.6],.15],[looks,[-7.2,3.0,7.4],54,[-.2,2.9,1],.1],[roars-.25,[-6.8,2.9,7.0],54,[-.4,3.8,1.6],.1],
  [roars+.3,[-4.6,3.1,9.0],74,[-.1,4.7,.6],.1],[quiet-.1,[-3.0,3.3,10],72,[0,5.0,.6],.1],[leaps-.4,[-1.4,3.3,10.8],64,[0,3.6,.6],.15],[leaps+.3,[-.4,3.0,12.4],66,[0,6,.6],.7],[take,[0,3,17],60,[0,14,0],1]]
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
  const flies=Math.max(eased(3.35,4.25,T)*(1-eased(7.9,9.05,T)),eased(leaps-.05,leaps+1.0,T),1-eased(.9,2.1,T)),[ax,ay,az,lens1]=airAt(T),[x,y,z,lens2,lx,ly,lz,follow]=groundAt(T)
  place(T,p);eases(place,T)
  const eye=[mix(x*side,late.x+ax*side,flies),mix(y,late.y+ay,flies),mix(z,late.z+az,flies)]
  // In flight it looks between where it was and where it is.
  const aim=[p.x*.65+late.x*.35,p.y*.65+late.y*.35,p.z*.65+late.z*.35].map((v,i)=>mix(mix([lx*side,ly,lz][i],v,follow),v,flies))
  // It never touches the ground and is not stopped by it either.
  const low=eye[1]-2.4;eye[1]=2.4+.5*(low+Math.sqrt(low*low+.8))
  const wide=[[-4*side,6,34],[0,12,-4],62]
  const turn=.22*side*(eased(4.0,4.8,T)-eased(5.4,6.2,T))-.14*side*(eased(7.3,8.0,T)-eased(8.3,9.0,T))
  return {eye:eye.map((v,i)=>mix(wide[0][i],v,calm)),aim:aim.map((v,i)=>mix(wide[1][i],v,calm)),lens:mix(wide[2],mix(lens2,lens1,flies),calm),bank:turn*calm}
}
