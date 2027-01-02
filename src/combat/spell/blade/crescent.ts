import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {dealt,layer,premultiplied,tableChunk} from '../table.js'
import {cut,cutChunks,floorOf,solid} from './cuts.js'

// The frame of a flying blade. uTilt: the lean of its span, how fast it turns
// over (per flight), how strongly it is bent, how wide it stands (radii).
const frame=slots=>`
  uniform vec4 uTilt[${slots}];
  // Where a place on the cutting edge was at a time. x runs from horn to horn.
  vec3 edgeAt(int k,float row,vec4 when,float tau,float x,out vec3 way,out vec3 span,out vec3 thick){
    vec4 lean=uTilt[k];
    vec3 at=flown(row,when,tau).xyz,side=cell(row,3.).xyz,head=cell(row,2.).xyz;
    way=flown(row,when,tau+.006).xyz-flown(row,when,tau-.006).xyz;
    way=dot(way,way)>1e-9?normalize(way):head;
    float tilt=lean.x+lean.y*clamp((tau-when.x)/max(.001,when.y-when.x),0.,1.);
    span=normalize(side*cos(tilt)+vec3(0.,1.,0.)*sin(tilt));
    thick=normalize(cross(span,way));
    float R=cell(row,1.).x*uMood[k].x*lean.w;
    return at+span*x*R-way*lean.z*x*x*R;
  }
`
const depth={fire:.62,ice:.6,wind:.74,light:.66,lunar:.7,eclipse:.72}

// The faces a turning blade leaves standing where it has been. The blade itself
// is a mass, see masses.js.
export function createCrescents(group,table,tilt,tones,skin,{compact=false,ghosts=5,every=.16,last=.5,order=6}={}){
  const per=compact?Math.min(2,ghosts):ghosts
  const material=fxMaterial({...premultiplied,...solid(skin),uniforms:{...table.uniforms,uTilt:tilt,...tones},fragmentChunks:cutChunks,
    vertex:tableChunk(table.slots)+frame(table.slots)+`
      attribute float aOrder;
      varying vec2 q;
      varying float down,rim,sd,gone,horn,heat,above;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.);
        float n=1.+floor(aOrder*${per}.),tau=when.x+n*${every.toFixed(3)}*(when.y-when.x);
        gone=(uTime-tau)/${last.toFixed(3)};
        if(tau>=when.y-.03){nowhere();return;}
        gone=.32+.68*gone;
        if(uTime<=when.x||uTime<tau||gone>=1.){nowhere();return;}
        float x=position.x,taper=pow(max(0.,1.-x*x),.63),R=cell(row,1.).x*uMood[k].x*uTilt[k].w;
        vec3 way,span,thick,at=edgeAt(k,row,when,tau,x,way,span,thick);
        sd=when.w+n*3.7;
        float ripple=.07*sin(x*4.+uTime*8.+sd)*taper,long1=R*${depth[skin].toFixed(2)}*taper*(1.+.25*sin(x*7.+sd));
        // The trailing side sags out of the plane, so it is never a flat card.
        at+=thick*R*(ripple+.16*position.y*position.y*sin(x*3.+sd))-way*position.y*long1;
        above=at.y;
        q=vec2(x*R,position.y*long1);down=position.y;rim=position.y;horn=taper;
        heat=uMood[k].y*.55;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:cut(skin)+`
      uniform float uTime;
      varying vec2 q;
      varying float down,rim,sd,gone,horn,heat,above;
      void main(){
        // What is under the floor is not seen, and not laid flat on it either.
        if(above<.012)discard;
        // The horns thin out before they end.
        vec4 c=cut(q,down,rim,sd,uTime,clamp(gone+.45*(1.-smoothstep(0.,.45,horn)),0.,1.));
        if(c.a<${floorOf(skin).toFixed(3)})discard;
        // An edge left alone would be a wire, so it breaks across as well.
        c*=smoothstep(gone-.14,gone+.06,.08+.92*noise(vec2(q.x*2.4+sd,q.y*.8)));
        gl_FragColor=vec4(c.rgb*heat,c.a);
      }`})
  const sheet=new T.PlaneGeometry(2,1,compact?20:40,4).translate(0,.5,0)
  return layer(group,'Blade face',dealt(sheet,per,table.slots,37),material,order)
}
