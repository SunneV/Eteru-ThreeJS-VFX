import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {dealt,layer,premultiplied} from '../table.js'
import {laneChunk} from './lanes.js'

// The air that a wide beam breaks through. Where its front passes a ring of
// torn air springs off the beam, opens and thins out, one after another.
export function createCollars(group,uniforms,tones,count,{compact=false,order=6}={}){
  const each=compact?3:6
  const material=fxMaterial({...premultiplied,side:T.DoubleSide,uniforms:{...uniforms,...tones},fragmentChunks:['hash21_a','noise2d'],
    vertex:laneChunk(count)+`
      varying vec2 p;
      varying float life,seed;
      void main(){
        int k=int(aSlot);
        vec4 a=uFrom[k],b=uTo[k],m=uBeam[k];
        vec3 axis=b.xyz-a.xyz,s,u;
        float far=length(axis);axis/=max(.001,far);across(axis,s,u);
        // The front runs ever faster, so the last rings follow each other close.
        float share=(aOrder+.12)*.92,born=uWide[k].z*sqrt(share);
        life=(uWide[k].w-born)/(.34+.12*aSeed.x);
        if(m.x<0.||life<=0.||life>=1.||a.w<.05){nowhere();return;}
        float open=1.-exp(-life*4.2),size=max(.5,uWide[k].y)*(1.25+2.5*open)*(.8+.4*aSeed.y);
        p=position.xy;seed=aSeed.z*37.+b.w;
        vec3 at=a.xyz+axis*(far*share+.9*life)+(s*position.x+u*position.y)*size+axis*(-.35*size*open*(1.-dot(p,p)));
        at.y=max(.03,at.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore;
      varying vec2 p;
      varying float life,seed;
      void main(){
        float r=length(p),a=atan(p.y,p.x);
        vec2 way=p/max(.001,r);
        float torn=noise(way*4.+seed)*.6+noise(way*11.-seed)*.4;
        float lip=.86-.1*torn,edge=r-lip;
        // Vapour that trails inwards from a torn lip, combed by the speed.
        float comb=noise(way*23.+seed)*.65+noise(way*51.-seed)*.35;
        float ring=exp(-max(0.,edge)*38.)*exp(-max(0.,-edge)*mix(4.5,11.,life)/(.35+comb))*step(r,1.);
        ring*=smoothstep(life*.95-.15,life*.95+.3,torn)*(1.-life)*(1.-life)*(.25+1.1*comb*comb);
        vec3 c=mix(uBody*.8,uEdge,ring)*ring*.85+uCore*pow(ring,5.)*.5*(1.-life);
        gl_FragColor=vec4(c,ring*.3);
        if(ring<.004)discard;
      }`})
  return layer(group,'Beam collars',dealt(new T.PlaneGeometry(2,2,4,4),each,count,37),material,order)
}
