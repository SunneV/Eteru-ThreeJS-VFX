import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {dealt,layer,tableChunk} from './table.js'

// A six-sided splinter with its foot in the origin and its point at y=1. The
// widest place lies low, so a cluster of them reads as grown, not as nailed.
function splinter(){
  const g=new T.CylinderGeometry(.86,.5,.62,6,1,true).translate(0,.31,0).toNonIndexed()
  const tip=new T.ConeGeometry(.86,.38,6,1,true).translate(0,.81,0).toNonIndexed()
  const out=new T.BufferGeometry(),a=g.attributes.position.array,b=tip.attributes.position.array
  const all=new Float32Array(a.length+b.length)
  all.set(a);all.set(b,a.length)
  out.setAttribute('position',new T.BufferAttribute(all,3))
  g.dispose();tip.dispose()
  return out
}

// Where the splinters stand. A spear goes ahead, the rest leans back from it.
const stands={
  heart:`
    float n=aOrder,first=step(n,.06);
    float a=n*47.1+r.x*.7+uTime*2.1,lean=mix(.55+1.75*n,.0,first);
    vec3 o=s*cos(a)+u*sin(a);
    axis=normalize(way*cos(lean)+o*sin(lean));
    tall=size*mix(.62+.62*r.y*(1.-.4*n),1.75,first);
    wide=size*mix(.09+.1*r.z,.21,first);
    foot=uHead[k].xyz-axis*size*.08+way*size*.05*first;
    float here=clamp((uMood[k].w-n*.8)*7.,0.,1.);
    grow=here*(1.+.55*(1.-here)*sin(here*9.));`,
  // Slabs of the floor, heaved up on both sides of a cut that went through.
  furrow:`
    float n=aOrder+.02*r.x,at=mix(when.x,when.y,.06+.92*n),side1=mod(floor(aOrder*BEDS),2.)*2.-1.;
    vec4 over=flown(row,when,at);
    vec3 dir=cell(row,2.).xyz,side3=cell(row,3.).xyz*side1;
    float age=uTime-at-.01,here=clamp(age*11.,0.,1.),end=clamp((uTime-when.y-.3-.6*r.w)*2.2,0.,1.);
    foot=vec3(over.x,-.03,over.z)+side3*size*(.16+.2*r.y);
    axis=normalize(side3*(.55+.7*r.z)+vec3(0.,1.,0.)+dir*(r.y-.2)*.9);
    tall=size*(.34+.62*r.x*r.x);wide=size*(.13+.15*r.w);
    grow=here*(1.+.9*(1.-here)*sin(here*7.))*(1.-end*end);`,
  // Flowers of glass that open on the ground as the seed passes over them.
  orchard:`
    float bed=floor(aOrder*BEDS),petal=fract(aOrder*BEDS);
    vec4 b=dice(vec4(bed*.137+.2,bed*.311,bed*.73,bed*.517),when.w);
    float at=when.x+(when.y-when.x)*(bed+.6+.5*b.x)/(BEDS+.4);
    vec4 over=flown(row,when,at);
    float age=uTime-at-.03-.09*petal;
    vec3 side3=cell(row,3.).xyz;
    foot=vec3(over.x,.0,over.z)+side3*(b.y-.5)*size*2.2;
    float a=petal*6.2832*2.38+b.z*6.,lean=.12+.95*petal;
    axis=normalize(vec3(cos(a)*sin(lean),cos(lean),sin(a)*sin(lean)));
    tall=size*(.95+.75*b.w)*(1.-.45*petal);wide=size*(.1+.05*r.z);
    float here=clamp(age*9.,0.,1.),end=clamp((uTime-when.y-.35-.5*b.x)*2.6,0.,1.);
    grow=here*(1.+.7*(1.-here)*sin(here*8.))*(1.-end*end);`
}

export function createCrystals(group,table,tones,{stand='heart',count=26,beds=7,order=5}={}){
  const material=fxMaterial({
    uniforms:{...table.uniforms,...tones},side:T.DoubleSide,transparent:true,depthWrite:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d'],
    vertex:tableChunk(table.slots)+`
      #define BEDS ${beds.toFixed(1)}
      attribute float aOrder;
      varying vec3 at3,local;
      varying float tone,heat;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.),body=cell(row,1.);
        ${stand==='heart'?'if(uTime>=when.z||uMood[k].x<=0.){nowhere();return;}':''}
        vec4 r=dice(aSeed,when.w);
        float size=body.x*uMood[k].x;
        vec3 way=normalize(uWay[k].xyz),s,u,axis,foot;
        across(way,s,u);
        float tall,wide,grow;
        ${stands[stand]}
        if(grow<=.001){nowhere();return;}
        vec3 a1=normalize(cross(axis,abs(axis.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),b1=cross(a1,axis);
        float spin=r.w*6.28;
        vec2 ring=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xz;
        // Two faces are broader than the others, as in a real quartz.
        ring.x*=1.35;
        local=vec3(ring,position.y);
        vec3 world=foot+axis*tall*grow*position.y+(a1*ring.x+b1*ring.y)*wide*min(1.,grow*1.6);
        at3=world;
        tone=r.w;heat=uMood[k].y;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      varying vec3 at3,local;
      varying float tone,heat;
      void main(){
        vec3 n=normalize(cross(dFdx(at3),dFdy(at3))),v=normalize(cameraPosition-at3);
        float face=abs(dot(n,v));
        // The facet decides nearly everything: dark, clear or a mirror.
        float cut=hash(floor(n.xy*3.7+n.z*5.1)+floor(tone*19.));
        float veil=noise(vec2(local.x*2.2+tone*31.,local.z*5.+tone*17.));
        float streak=smoothstep(.55,.9,noise(vec2(local.x*7.+tone*13.,local.z*1.6)));
        vec3 glass=mix(uShade*.45,uBody,.18+.62*cut*(1.-local.z*.35));
        glass=mix(glass,uEdge,smoothstep(.55,1.,cut)*.75+.35*streak);
        // Light comes up through the foot and gathers in the point.
        float root=exp(-local.z*3.4),point1=smoothstep(.86,1.,local.z);
        vec3 light=glass*(.42+.5*veil)+(uEdge*.8+uCore*.45)*root*(.35+heat)+uCore*point1*.85;
        float fresnel=(1.-face)*(1.-face)*(1.-face);
        light+=mix(uEdge,uCore,.6)*fresnel*1.15;
        vec3 h1=reflect(-v,n);
        float glint=smoothstep(.93,.985,dot(h1,normalize(vec3(.35,.8,.45))))+smoothstep(.95,.99,dot(h1,normalize(vec3(-.7,.35,.5))));
        light+=uCore*glint*1.9;
        gl_FragColor=vec4(light*(.55+.55*heat),.9);
      }`})
  return layer(group,{heart:'Spell crystals',orchard:'Glass orchard',furrow:'Furrow slabs'}[stand],dealt(splinter(),count,table.slots,11),material,order)
}
