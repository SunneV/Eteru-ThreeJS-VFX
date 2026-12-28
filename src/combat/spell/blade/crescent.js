import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {painter,painterChunks} from '../matter.js'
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

// The face itself, and faces it leaves standing where it has been.
export function createCrescents(group,table,tilt,tones,skin,{compact=false,ghosts=2,every=.09,last=.3,order=6}={}){
  const per=1+(compact?Math.min(1,ghosts):ghosts)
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
        float n=floor(aOrder*${per}.),tau=min(uTime,when.z);
        gone=clamp((uTime-when.z)/.2,0.,1.);
        if(n>.5){
          tau=when.x+n*${every.toFixed(3)}*(when.y-when.x);
          gone=(uTime-tau)/${last.toFixed(3)};
          if(tau>=when.y-.03){nowhere();return;}
          gone=.32+.68*gone;
        }
        if(uTime<=when.x||uTime<tau||gone>=1.){nowhere();return;}
        float x=position.x,taper=pow(max(0.,1.-x*x),.63),R=cell(row,1.).x*uMood[k].x*uTilt[k].w;
        vec3 way,span,thick,at=edgeAt(k,row,when,tau,x,way,span,thick);
        sd=when.w+n*3.7;
        float ripple=.07*sin(x*4.+uTime*8.+sd)*taper,long1=R*${depth[skin].toFixed(2)}*taper*(1.+.25*sin(x*7.+sd));
        // The trailing side sags out of the plane, so it is never a flat card.
        at+=thick*R*(ripple+.16*position.y*position.y*sin(x*3.+sd))-way*position.y*long1;
        above=at.y;
        q=vec2(x*R,position.y*long1);down=position.y;rim=position.y;horn=taper;
        heat=uMood[k].y*(n>.5?.55:1.);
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

// What the edge combs out of itself: ribbons rooted along it that follow the
// way it really flew.
const hairs={fire:{count:44,span:[.05,.15],width:[.085,.13]},ice:{count:22,span:[.04,.09],width:[.07,.1]},
  wind:{count:22,span:[.07,.12],width:[.1,.12]},light:{count:21,span:[.09,.04],width:[.03,.012],as:'thread'},
  lunar:{count:12,span:[.1,.13],width:[.26,.3]},eclipse:{count:34,span:[.05,.15],width:[.06,.11],solid:.3}}
export function createComb(group,table,tilt,tones,skin,{compact=false,share=1,order=5}={}){
  const g=hairs[skin],count=Math.max(5,Math.round(g.count*share*(compact?.5:1)))
  const material=fxMaterial({...premultiplied,...solid(skin),uniforms:{...table.uniforms,uTilt:tilt,...tones},fragmentChunks:painterChunks,
    vertex:tableChunk(table.slots)+frame(table.slots)+`
      attribute float aOrder;
      varying vec2 p;
      varying vec4 roll;
      varying float run,life,heat,above;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.),r=dice(aSeed,when.w),q=dice(aSeed.zwxy,when.w+17.);
        float x=${skin==='light'?'aOrder*2.-1.':'clamp(aOrder*2.-1.+(r.x-.5)*.12,-.98,.98)'},taper=pow(max(0.,1.-x*x),.5),f=1.-position.y;
        float span=(${g.span[0].toFixed(3)}+${g.span[1].toFixed(3)}*r.y)*(.3+.7*taper)${skin==='light'?'*mix(1.,.55,mod(floor(aOrder*'+count+'.),2.))':''};
        float whole=min(span,uTime-when.x),tau=min(uTime-f*whole,when.z),age=uTime-tau;
        life=clamp((uTime-when.z)/(span+.05),0.,1.);
        if(uTime<=when.x||life>=1.){nowhere();return;}
        vec3 way,side,thick,at=edgeAt(k,row,when,tau,x,way,side,thick);
        float R=cell(row,1.).x*uMood[k].x*uTilt[k].w;
        at+=thick*R*(r.z-.5)*(.16+${skin==='wind'?'.9':'.4'}*f)+side*x*R*(${skin==='wind'||skin==='lunar'?'2.4':'.9'}*age)-way*R*.05*f;
        ${skin==='fire'?'at.y+=R*(1.4*age+7.*age*age);':''}
        ${skin==='lunar'?'at.y-=R*.5*age;':''}
        vec3 face=normalize(cross(way,normalize(cameraPosition-at))+vec3(0.,.00001,0.));
        float wide=R*(${g.width[0].toFixed(3)}+${g.width[1].toFixed(3)}*r.w)*(.35+.65*taper)${skin==='lunar'?'*(.25+.75*pow(1.-f,.6))*smoothstep(-.02,.16,f)':''};
        at+=face*position.x*max(wide,.0013*distance(cameraPosition,at)*step(.001,wide));
        above=at.y;
        p=vec2(position.x*(r.z>.5?1.:-1.),f);roll=q;
        run=flown(row,when,tau).w*.8/max(.3,R)-uTime*2.;
        heat=(1.-.85*smoothstep(0.,.6,f))*uMood[k].y;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:painter(g.as??skin)+`
      varying vec2 p;
      varying vec4 roll;
      varying float run,life,heat,above;
      void main(){
        if(above<.012)discard;
        vec4 c=matter(p,run,roll,life,heat);
        if(c.a<${(g.solid??.004).toFixed(3)})discard;
        gl_FragColor=c;
      }`})
  return layer(group,'Blade comb',dealt(new T.PlaneGeometry(2,1,1,compact?7:12).translate(0,.5,0),count,table.slots,41),material,order)
}
