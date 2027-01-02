import {DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {clamp} from '../../../shared/meadow/motion.js'
import {elbowFor,steps,wrist} from './fan.js'

// The radial and medial bars meet across a short spring at the base.
// The two thick cross veins finish at the transverse folds. Closed fields
// get slightly different film thicknesses, not a regular decorative grid.
function network(form,line,field){
  const first=elbowFor(form)/steps,second=wrist/steps
  const soft=form==='firefly',long=form==='stagbeetle'
  const root=[0,.194],a=[.173,.094],b=[first,.114],c=[first+.085,.074]
  const d=[second-.071,soft?.084:.124],e=[second,.059],tip=[.986,.112]
  const joint=[.207,.407],bridge=[.253,.318],p=[first,.379],q=[first+.104,.344]
  const r=[second-.042,.277],node=[second,.394],fork=[.839,long?.3:.26]
  const cubitus=[.279,.641],loop=[first-.041,.604],v=[first+.118,.551]
  const arc=[.674,.677],tail=[.829,.731]
  const rim=[.529,.992],lobe=[.391,.993]
  const stop=soft?.857:.912
  field(131,a,b,p,bridge)
  field(205,b,c,d,r,q,p)
  field(64,d,e,fork,node,r)
  field(84,joint,bridge,p,loop,cubitus)
  field(179,p,q,r,node,arc,v,loop)
  field(108,cubitus,loop,v,rim,lobe)
  field(165,node,fork,tail,arc)
  line(0,2.52,root,[.097,.161],a,[.319,.075],b,c,d,e,[.841,.037],tip)
  line(0,1.98,root,[.104,.293],joint,bridge,p,q,r)
  line(0,1.51,[.086,.024],[.184,.032],[.327,.037],b)
  line(0,1.57,[.013,.418],[.143,.549],cubitus,loop,v,[.579,.594],arc,tail)
  line(0,1.39,[.057,.122],[.115,.073],a,bridge)
  line(1,1.24,joint,[.22,.526],cubitus,[.341,.808],lobe)
  line(1,1.18,b,[first+.023,.217],p,[first-.012,.468],loop)
  line(1,1.08,d,[second-.046,.199],r,node,fork,[stop,.144],tip)
  line(1,.93,e,[.791,.151],fork,[.887,.436],[.973,.634])
  line(1,1.08,p,[first+.043,.483],v,rim)
  line(1,.91,v,[.61,.829],[.652,.982])
  line(1,1.03,node,[.704,.493],arc,[.731,.961])
  line(1,.88,[.704,.493],[.774,.562],tail,[.879,.959])
  line(1,1.13,[.033,.579],[.136,.693],[.189,.851],[.215,1])
  line(1,.89,[.136,.693],[.252,.766],[.318,.993])
  if(!soft){
    line(1,.93,[.189,.851],[.252,.766],cubitus)
    line(1,.81,[.61,.829],arc)
    line(1,.82,[.774,.562],[.887,.436])
    line(1,.78,c,[first+.116,.193],q)
  }
  if(form==='rhinoceros'||form==='rosechafer'){
    line(1,.97,[.319,.075],[.35,.213],p)
    line(1,.9,[.341,.808],loop)
    line(1,.91,tail,[.973,.634])
  }
}

// Analytic distance only inside the small bounding box of a vein.
// One filtered lookup per fragment replaces a full network evaluation.
export function veinMap(form,width){
  const height=width/2,data=new Uint8Array(4*width*height)
  const scale=width/384
  const point=([x,y])=>[x*width-.5,y*height-.5]
  function stroke(channel,size,...path){
    const points=path.map(point)
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i]
      const dx=u-x,dy=v-y,len=dx*dx+dy*dy
      const margin=size*scale+2.7
      const left=Math.max(0,Math.floor(Math.min(x,u)-margin))
      const top=Math.max(0,Math.floor(Math.min(y,v)-margin))
      const right=Math.min(width-1,Math.ceil(Math.max(x,u)+margin))
      const bottom=Math.min(height-1,Math.ceil(Math.max(y,v)+margin))
      for(let j=top;j<=bottom;j++)for(let k=left;k<=right;k++){
        const a=k-x,b=j-y
        const t=clamp((a*dx+b*dy)/len)
        const dist=Math.sqrt((a-dx*t)**2+(b-dy*t)**2)
        const edge=size*scale*(1-.511*k/width)-dist
        const key=4*(j*width+k)
        data[key+channel]=Math.max(data[key+channel],255*clamp(edge+.55))
        data[key+2]=Math.max(data[key+2],255*clamp(edge+1.381*scale+.44))
      }
    }
  }
  function field(hue,...points){
    const ring=points.map(point)
    for(let y=0;y<height;y++){
      let left=width,right=0
      for(let j=0;j<ring.length;j++){
        const [a,b]=ring[j],[c,d]=ring[(j+1)%ring.length]
        if((b>y)===(d>y))continue
        const x=a+(y-b)*(c-a)/(d-b)
        left=Math.min(left,x)
        right=Math.max(right,x)
      }
      for(let x=Math.ceil(left);x<right;x++)data[4*(y*width+x)+3]=hue
    }
  }
  network(form,stroke,field)
  const map=new DataTexture(data,width,height)
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
