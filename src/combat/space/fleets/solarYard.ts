import {curve,sweep,tube} from './forms.js'

// Solari. Pale ceramic skins close over dark pressurized sections.
// Bronze is confined to the loaded edges and the ring's internal frame.
export const ivory='#b3b0a2',shade='#787a74',mist='#d1cbb9',gold='#987348',bronze='#60492d'
export const night='#182431',glass='#152936',iron='#394953',warm='#e6ac64',pale='#b4d7d4'
export const both=[-1,1]
export function drives(d,small,detail=16){
  return (x,y,z,r)=>d.nozzle(x,y,z,r,()=>{
    const side=small?Math.min(8,Math.ceil(detail*.5)):detail
    const at=(u,h)=>[x+r*u,y,z,r*h,r*h]
    tube(d,night,{sides:side},at(0,1.12),at(.8,1.31),at(2.2,1.11))
    if(small)return
    tube(d,bronze,{sides:side},at(.28,1.21),at(.45,1.31))
    tube(d,shade,{sides:side},at(.93,1.38),at(1.39,1.33))
  })
}

// A hollow-section wing. Each station sets the two edges along the keel,
// the span, the height of the camber and the depth of the spar.
export function foil(d,color,sign,vertical,steps,...stations){
  const list=steps?curve(stations,steps):stations
  const profile=[[0,0],[.12,.74],[.52,1],[.91,.54],[1,0],[.82,-.73],[.31,-.85]]
  const xyz=([a,b,r,y,h],u,v)=>{
    const x=a+(b-a)*u,c=y+h*v
    return vertical?[x,sign*r,c]:[x,c,sign*r]
  }
  // A thin leading edge can point opposite the averaged normal of its
  // neighbours. Winding follows the span direction even on steep banks.
  const stations3d=list.map(p=>profile.map(([u,v])=>xyz(p,u,v)))
  const vertices=[],flip=vertical?sign<0:sign>0
  function triangle(a,b,c){vertices.push(a,flip?c:b,flip?b:c)}
  for(let i=1;i<stations3d.length;i++){
    const a=stations3d[i-1],b=stations3d[i]
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      triangle(a[j],a[k],b[j])
      triangle(b[j],a[k],b[k])
      if(i===1)triangle(xyz(list[0],.5,0),a[k],a[j])
      if(i===list.length-1)triangle(xyz(list[i],.5,0),b[j],b[k])
    }
  }
  d.facets(color,vertices,null)
}

export const porcelain='#989a93'

// The gun opening sits flush with its fairing. The bearing and the
// narrow optical slit follow the same radial axis.
export function port(d,small,x,y,z,r,dy,dz){
  const at=(k,h)=>[x+.19*r*k,y+dy*r*k,z+dz*r*k,h*r,h*r]
  sweep(d,bronze,{sides:small?5:10,up:[1,0,0]},at(-.67,1),at(.14,.86),at(.46,.51))
  sweep(d.lights,warm,{sides:small?4:8,up:[1,0,0]},at(.45,.32),at(.49,.29))
}
