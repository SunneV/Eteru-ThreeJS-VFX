import * as T from 'three'
import {stream} from '../plan.js'

// Noise for matter that has to look real. Sums of sines are smooth everywhere,
// they make wax and plastic. This one is rolled on a lattice, so it has corners,
// holes and thin places. Four independent values come out of one fetch.
const n=32
let tile
export function gritTile(){
  if(tile)return tile
  const bytes=new Uint8Array(n*n*n*4),random=stream(20261228,641)
  for(let i=0;i<bytes.length;i++)bytes[i]=random()*256
  tile=new T.Data3DTexture(bytes,n,n,n)
  tile.minFilter=tile.magFilter=T.LinearFilter
  tile.wrapS=tile.wrapT=tile.wrapR=T.RepeatWrapping
  // One tile for every spell of every scene.
  tile.userData.shared=true
  tile.needsUpdate=true
  return tile
}

export const grit=`
      uniform highp sampler3D uGrit;
      vec4 grit(vec3 p){
        vec3 i=floor(p),f=p-i;
        return textureLod(uGrit,(i+f*f*(3.-2.*f)+.5)/${n}.,0.);
      }
      // The same on a sheet.
      vec2 broken2(vec2 p){
        ivec2 base=ivec2(floor(p));
        vec2 f=fract(p);
        float near=9.,next=9.,id=0.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          vec4 r=texelFetch(uGrit,ivec3((base+ivec2(x,y))&31,5),0);
          vec2 d=vec2(float(x),float(y))+.1+.8*r.xy-f;
          float l=dot(d,d);
          if(l<near){next=near;near=l;id=r.w;}else next=min(next,l);
        }
        return vec2(sqrt(next)-sqrt(near),id);
      }
      // Broken matter: x the distance to the nearest seam, y which piece it is.
      vec2 broken(vec3 p){
        ivec3 base=ivec3(floor(p));
        vec3 f=fract(p);
        float near=9.,next=9.,id=0.;
        for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          ivec3 o=ivec3(x,y,z);
          vec4 r=texelFetch(uGrit,(base+o)&${n-1},0);
          vec3 d=vec3(o)+.1+.8*r.xyz-f;
          float l=dot(d,d);
          if(l<near){next=near;near=l;id=r.w;}else next=min(next,l);
        }
        return vec2(sqrt(next)-sqrt(near),id);
      }`

// For what is looked through. `flow` is the place in the matter itself. It is
// let go slowly and torn off fast: it creeps over the head, speeds up behind it
// and is drawn out on the way, so the eye can follow one tongue from frame to
// frame, where a pattern that is left standing in the air would only flicker.
export const airs='float hair,wisp,flow;'
export const flow=`
    float run1=x>-.7?log(1.+max(x,-.7)*.93)*1.72:-4.57;
    flow=uTime*5.2-run1;`

// Three sizes of torn noise at w, each folded by the one before it.
export const torn=`
    vec4 n1=grit(w);
    vec3 w2=w*vec3(1.7,2.35,2.35)+(n1.yzw-.5)*2.1;
    vec4 n2=grit(w2);
    vec4 n3=grit(w2*vec3(1.6,2.3,2.3)+(n2.yzw-.5)*1.6);
    grain=(n1.x-.5)+.52*(n2.x-.5)+.24*(n3.x-.5);
    hair=1.-abs(2.*n3.y-1.);wisp=n2.y;`

// One hit in the ground of a moon: a bowl with a rim. Needs nothing but itself.
export const crater=`
      float crater(vec3 g){
        vec3 i=floor(g);
        vec2 r=vec2(hash(i.xy+i.z*7.3),hash(i.yz+i.x*3.9));
        float l=length(g-i-.5-.3*vec3(r-.5,r.x*r.y-.25)),wide=.12+.24*r.y;
        return .22*exp(-pow((l-wide)*17.,2.))-.24*(1.-smoothstep(wide*.55,wide,l));
      }`
