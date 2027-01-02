import {DataTexture,DataUtils,HalfFloatType,LinearFilter,RGBAFormat} from 'three'

// Monotone cubic interpolation in polar coordinates keeps the fan welded to
// its hinge. In particular a sharp sword tail cannot turn inside its neighbour.
function tangent(a,b){
  return a*b>0?2*a*b/(a+b):0
}

function cubic(points,i,k,x){
  const a=points[i][k],b=points[i+1][k],d=b-a
  const p=i?tangent(a-points[i-1][k],d):d
  const q=i+2<points.length?tangent(d,points[i+2][k]-b):d
  return a+x*(p+x*(3*d-2*p-q+x*(p+q-2*d)))
}

export const steps=256
// Both lobes of one wing as points in metres from the hinge: x, y of the front
// one, then x, y of the one behind it.
export function rimOf(outline,own){
  const data=new Float32Array((steps+1)*4)
  for(const [k,lobe] of [outline.fore,outline.hind].entries()){
    const points=lobe.map(([x,y])=>[Math.atan2(y,x),Math.hypot(x,y)])
    for(let n=0;n<=steps;n++){
      const v=n/steps,u=v*(points.length-1)
      const i=Math.min(Math.floor(u),points.length-2)
      const a=cubic(points,i,0,u-i)
      const r=cubic(points,i,1,u-i)
      const scallop=.5+.5*Math.cos(Math.PI*2*(v*own.count+.06*own.layout))
      const notch=outline.ruffle*scallop*scallop*Math.sin(Math.PI*v)
      const bulge=1+.035*(own.layout-1)*Math.sin(7.5*v+.4*k)
      const width=own.size*(1-notch)*bulge
      const height=(1-notch)*(1+.17*(own.path-1))
      data[4*n+2*k]=Math.cos(a)*r*width
      data[4*n+2*k+1]=Math.sin(a)*r*height
    }
  }
  return data
}

export function margin(outline,own){
  // RG and BA hold the two lobes. The wing, shed scales and downstroke wake
  // all sample the same boundary, including the last point of a narrow tail.
  const data=Uint16Array.from(rimOf(outline,own),DataUtils.toHalfFloat)
  const map=new DataTexture(data,steps+1,1,RGBAFormat,HalfFloatType)
  map.minFilter=map.magFilter=LinearFilter
  map.needsUpdate=true
  return map
}

export const boundary=`
uniform sampler2D uMargin;
vec2 tipAt(float v,float lobe){
  vec4 p=textureLod(uMargin,vec2((v*${steps}.+.5)/${steps+1}.,.5),0.);
  return mix(p.rg,p.ba,lobe);
}
`
