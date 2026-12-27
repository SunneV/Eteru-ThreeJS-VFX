import * as T from 'three'
import {breachSites} from './breachSites.js'
import {breachEye,breachInputs,breachShading,localEye} from './breachSurface.js'

const uniforms=`
uniform vec3 sunVector,planetVector,planetTint;
uniform vec3 hullSize;
uniform vec4 cabin,hearths[3];
uniform float decks;
float chipGrain(vec2 p){
  vec3 q=fract(p.xyx*vec3(.113,.097,.112));
  q+=dot(q,q.yzx+17.71);
  return fract((q.x+q.y)*q.z);
}
float patina(vec2 p){
  vec2 cell=floor(p),a=fract(p);
  a=a*a*(3.-2.*a);
  float lower=mix(chipGrain(cell),chipGrain(cell+vec2(1.,0.)),a.x);
  float upper=mix(chipGrain(cell+vec2(0.,1.)),chipGrain(cell+1.),a.x);
  return mix(lower,upper,a.y);
}
`

// Rows of lit cabins. A deck glows in long runs and leaves calm plates in
// between; below a pixel the rows fade to their average light.
const cabins=`
  if(cabin.w>0.){
    vec2 deck=vec2(facetPos.x*20.,facetPos.y*10.4);
    vec2 thin=fwidth(deck);
    vec2 berth=floor(deck),pane=abs(fract(deck)-.5);
    float run=step(1.-cabin.w*.62,chipGrain(vec2(berth.y*3.1,floor(berth.x/23.)+berth.y)));
    run*=smoothstep(.5,.7,abs(facetNormal.z))*step(length(facetPos.yz),decks)*lodging;
    float lit=step(.3,chipGrain(berth+vec2(3.7,9.1)));
    vec2 glass=1.-smoothstep(vec2(.198,.088),vec2(.198,.088)+max(thin,vec2(.02)),pane);
    float close=1.-smoothstep(.4,1.3,max(thin.x,thin.y));
    outgoingLight*=1.-.5*run*close*(1.-smoothstep(.24,.3,pane.y));
    outgoingLight+=cabin.rgb*run*mix(.025,lit*glass.x*glass.y*(.61+1.46*chipGrain(berth)),close);
  }
  for(int i=0;i<3;i++){
    vec3 ray=hearths[i].xyz-facetPos;
    float reach=dot(ray,ray)/max(.0001,hearths[i].w*hearths[i].w);
    float facing=.35+.65*clamp(dot(normalize(ray),facetNormal),0.,1.);
    outgoingLight+=cabin.rgb*(min(diffuseColor.rgb,vec3(.2))+.03)*step(.001,hearths[i].w)*facing*4.6*exp(-2.4*reach);
  }
`
const finish=`
  // Both normals and the view vector use camera space.
  vec3 sun=mat3(viewMatrix)*sunVector;
  vec3 planet=mat3(viewMatrix)*planetVector;
  vec3 sight=normalize(vViewPosition);
  float rim=1.-clamp(dot(normal,sight),0.,1.);
  float key=clamp(dot(normal,sun),0.,1.);
  float fill=clamp(dot(normal,planet),0.,1.);
  float reflection=clamp(dot(reflect(-sight,normal),sun),0.,1.);
  float sparkle=reflection*reflection;
  sparkle*=sparkle;
  sparkle*=sparkle;
  float sheen=sparkle*sparkle;
  vec3 glint=mix(vec3(1.,.86,.68),planetTint,.28);
  outgoingLight*=.79+.31*key;
  outgoingLight+=planetTint*(.024*fill*fill+.033*rim*rim);
  outgoingLight+=glint*(.065*key*rim+.075*sheen+.27*sheen*sheen*sheen)*(1.-.86*level*seam);

  /*gloss*/
`

export function temper(){
  const sites=breachSites()
  const parameters={
    sunVector:{value:new T.Vector3(0,1,0)},planetVector:{value:new T.Vector3(0,0,-1)},
    planetTint:{value:new T.Vector3(.6,.7,.9)},
    ...sites.parameters
  }
  // A finish has a gloss and says in `lodging` which parts may have windows.
  // Set once by the shipyard: extent, window light, how far from the keel
  // anybody lives and up to three hearths.
  const trim={hullSize:{value:new T.Vector3(1,1,1)},cabin:{value:new T.Vector4()},decks:{value:99},
    hearths:{value:Array.from({length:3},()=>new T.Vector4())}}
  function bind(program,gloss=''){
    Object.assign(program.uniforms,parameters,trim)
    const limit=sites.limit()
    program.vertexShader=breachEye+program.vertexShader.replace('#include <project_vertex>','$&\n'+localEye)
    const coat=finish.replace('/*gloss*/',gloss&&gloss+cabins)
    program.fragmentShader=uniforms+breachInputs(limit)+program.fragmentShader
      .replace('#include <opaque_fragment>',coat+breachShading(limit)+'\n#include <opaque_fragment>')
  }
  function prepare(world,plan,unit,packets){
    parameters.sunVector.value.copy(world.sun)
    parameters.planetVector.value.copy(world.direction)
    parameters.planetTint.value.copy(world.uniforms.air.value).normalize()
    return sites.prepare(plan,unit,packets,trim.hullSize.value)
  }
  return {bind,prepare,trim}
}
