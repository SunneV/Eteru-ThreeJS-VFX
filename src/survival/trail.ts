// Side of a district. The centre lines of adjacent districts always connect.
export const RUIN_SPACING=24

// An old processional path survives through an otherwise open meadow.
// Keep the minimap and both ground shaders on the same centre line.
export const TRAIL_REPEAT=3*RUIN_SPACING
const bends=[[.94,.163],[.63,.081],[.22,.397]]
export function trailX(z){
  let x=0
  for(const [amplitude,rate] of bends)x+=amplitude*Math.sin(rate*z)
  return x
}
export function trailDistance(x,z){
  const u=x-trailX(z)
  return Math.abs(u-Math.round(u/TRAIL_REPEAT)*TRAIL_REPEAT)
}

export const districtGround=`
  float trailDistance(vec2 p){
    float bend=${bends.map(([a,r])=>a+'*sin('+r+'*p.y)').join('+')};
    float band=${TRAIL_REPEAT.toFixed(1)};
    return abs(mod(p.x-bend+.5*band,band)-.5*band);
  }
  float meadowCover(vec2 p,float path,float relief,float grit){
    float wear=(relief-.5)*.98+(grit-.5)*.67;
    float width=.89+.16*cos(p.y*.57)+.14*sin(p.y*.31);
    float edge=smoothstep(width-.48,width+.66,path+wear);
    float gaps=.53*smoothstep(.52,.81,relief*.66+grit*.34);
    float court=smoothstep(1.76,2.38,length(p)+.42*wear);
    return max(gaps,edge)*court;
  }
`
