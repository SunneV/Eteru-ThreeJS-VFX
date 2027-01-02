import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// The glory of a baroque altar: flat rays of beaten gold round the star, long
// and short in turns, each with a lit and a shaded side. They slide out one
// after another until the figure is whole, and then turn against each other.
export const glory=`
  // q in units of the outermost tip, made: how much of it stands already.
  vec4 glory(vec2 q,float seed,float made,float spin,float heat){
    float r=length(q);
    if(r>1.)return vec4(0.);
    float fold=8.+2.*floor(fract(seed*.317)*3.),a=atan(q.y,q.x)+spin;
    vec4 sum=vec4(0.);
    for(int i=0;i<2;i++){
      float k=float(i),n=fold*(1.+k),s=a*n/6.2832+.25*k,id=floor(s),x=(fract(s)-.5)*2.;
      float odd=mod(id,2.),from=k<.5?.3:.24;
      float tall=k<.5?mix(1.,.72,odd):mix(.5,.4,odd);
      // One after another round the circle, each a little too far at first.
      float turn=fract(id/n+.13*k),here=clamp((made*1.5-turn-.12*k)*5.,0.,1.);
      tall=mix(from,tall,here*(1.+.35*(1.-here)*sin(here*6.)));
      float y=(r-from)/max(.001,tall-from);
      if(y<=0.||y>=1.)continue;
      float wide=(1.-y)*(k<.5?.62:.7)*from/max(r,.05)*(.55+1.1*y*(1.-y)*2.);
      float d=wide-abs(x),soft=fwidth(x)*1.2+.01;
      float in1=smoothstep(0.,soft,d);
      // Lit from one side only: that makes metal out of a yellow triangle.
      float lit=mix(.26,1.,step(0.,x*(odd<.5?1.:-1.)));
      float rim=1.-smoothstep(0.,soft+.09,d),groove=smoothstep(.0,soft+.03,abs(x));
      float glint=pow(max(0.,sin(y*3.1-heat*2.+id*1.7+spin*5.)),16.);
      vec3 c=uBody*(.28+.75*lit)*(.6+.6*y)+uEdge*(rim*.65+lit*.3)*(.4+.6*groove)+uCore*(glint*lit*.9+rim*.25*lit);
      sum+=(1.-sum.a)*vec4(c*in1,in1*.92);
    }
    // Pearls where the rays begin.
    float beads=fold*2.,b=(fract(a*beads/6.2832)-.5)*6.2832/beads*r;
    float pearl=length(vec2(b,r-.225))/.017;
    float on=(1.-smoothstep(.8,1.05,pearl))*step(fract(a/6.2832),made*1.2);
    sum=mix(sum,vec4(mix(uBody,uCore,.75-.5*pearl),1.),on);
    return sum;
  }`

export function createAureole(group,table,tones,{compact=false,order=5}={}){
  const count=compact?1:2
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},
    vertex:tableChunk(table.slots)+`
      attribute float aOrder;
      varying vec2 q;
      varying float seed,made,spin,heat;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.||uTime>=cell(row,0.).z||uMood[k].x<=0.){nowhere();return;}
        vec4 when=cell(row,0.);
        float n=floor(aOrder*${count}.),size=cell(row,1.).x*uMood[k].x;
        vec3 way=normalize(uWay[k].xyz),s,u;across(way,s,u);
        // The wheels stand one behind another, smaller and later each time.
        way=normalize(way+s*.12*sin(uTime*2.3+n)+u*.1*cos(uTime*1.9+n*2.));
        across(way,s,u);
        q=position.xy;
        float reach=size*(n<.5?2.05:1.4);
        vec3 world=uHead[k].xyz-way*size*(.12+.95*n)*smoothstep(0.,.3,uTime-when.x)+(s*q.x+u*q.y)*reach;
        seed=when.w+n*1.7;made=clamp(uMood[k].w*1.15-.16*n,0.,1.);
        spin=uTime*(n==1.?-1.5:.95)+n;heat=uMood[k].y;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore;
      varying vec2 q;
      varying float seed,made,spin,heat;
      ${glory}
      void main(){
        vec4 c=glory(q,seed,made,spin,heat);
        if(c.a<.01)discard;
        gl_FragColor=vec4(c.rgb*(.5+.65*heat),c.a);
      }`})
  return layer(group,'Spell aureole',dealt(new T.PlaneGeometry(2,2),count,table.slots,17),material,order)
}
