import {wingGive,wingKept} from '../../shared/wingGive.js'
import {wingCarry,wingFlight} from '../../shared/wings/index.js'
import {gestureContacts} from './contacts.js'
import {gestureBeatWindows} from './catalog.js'

// The paths `wings` and `feathers` hang on a body. `wings` is a pair that stands
// in the air, `feathers` a pair that comes down: it falls with its feathers
// blown up over it, opens and is caught by its own heaviest stroke. A `fan` is a
// tail when it goes with one of them, on its own it is a blade and stays stiff.
const forms={
  wings:{id:2,name:'wing',lead:.78,trail:-.35,fold:1.45,high:1.25,swing:.76,loose:.6,size:3.8},
  feathers:{id:7,name:'plume',lead:1.26,trail:-.04,fold:1.5,swing:.62,loose:.85,size:3.2,low:-.25,high:1.48},
  fan:{id:5,name:'fan',lead:1.42,trail:.3,fold:1.5,swing:.5,loose:.4,size:3.4,low:.05,high:1.5}
}

// How each creature flies: slower the bigger it is, `tempo` is its own clock,
// `tail` is for its fan alone.
const hung={fold:-.6,high:1.14}
// A pair thrown farther than this turns its feathers over: they curl and kink.
const widest={wings:.78,feathers:.7}
const creatures={
  3301:{size:2.4,tempo:1.25,swing:.8},                  // Dawn Riposte
  3303:{size:3,tempo:1.2,swing:.88},                    // Falcon Dive
  // Crane's Final Flight. The tail opens when the first pair has struck.
  3310:{...hung,size:9,beats:2,swing:.86,loose:.5,tail:{opens:.34}},
  3344:{size:2.6,beats:4},                              // Spring Eddy
  3350:{size:3.4,beats:4,swing:.9,loose:.8},            // Raging Gale
  3355:{size:3},                                        // Folding Wind
  3358:{size:2,tempo:1.3,beats:4,swing:.66},            // Petal Vault
  3362:{...hung,size:4.8,swing:.84},                    // Scarlet Plumage
  3365:{size:3.4,swing:.84},                            // Flight Through Light
  3376:{size:2.8,swing:.8},                             // Ember Ribbon Flight
  3383:{size:5.6,beats:2,swing:.72},                    // Grove Awakening
  3387:{size:2.8,swing:.8},                             // Solar Carp
  3390:{size:1.5,tempo:1.5,beats:4,swing:.62},          // Winged Seeds
  3400:{size:7,beats:2,swing:.72,loose:.45}             // Horizon Awakening
}

// The heaviest stroke lands where the score strikes while the pair stands open,
// else where the next stroke of the score is at its brightest.
function blowOf(r,beats,i,hits){
  const {start,span}=beats[i],inside=at=>at>start+.26*span&&at<start+.58*span
  const hit=hits.filter(e=>inside(e.at)).sort((a,b)=>b.power-a.power)[0],next=beats[i+1]
  return hit?.at??(next?Math.min(start+.54*span,Math.max(start+.38*span,next.start+.12*next.span)):start+.45*span)
}

// One flight for each of these paths in a score.
export function gestureFlights(r){
  const beats=gestureBeatWindows(r),list=[],uniforms:Record<string,import('three').IUniform>={},plumed=r.sequence.some(s=>s==='wings'||s==='feathers')
  beats.forEach(({shape,start,span},i)=>{
    if(!Object.hasOwn(forms,shape)||list.some(f=>f.shape===shape)||shape==='fan'&&!plumed)return
    const {id,name,...rest}=forms[shape],{tempo=1,tail,...own}=creatures[r.id]??{},rate=r.duration*tempo,seconds=(span+.044)*rate
    // What a creature says of its closed wings is said of `wings` alone.
    if(shape!=='wings')for(const key of ['fold','high'])delete own[key]
    if(own.swing)own.swing=Math.min(own.swing,widest[shape])
    if(shape==='fan'){delete own.swing;Object.assign(own,tail)}
    const flight=wingFlight({name,seed:(r.seed??r.id??1)+977*i,seconds,hits:[(blowOf(r,beats,i,gestureContacts(r))-start)*rate],leaves:.62*seconds,...rest,...own})
    list.push({shape,id,name,plan:flight.plan})
    Object.assign(uniforms,flight.uniforms,{[name+'Rate']:{value:rate}})
  })
  return {list,uniforms}
}

// The resting shapes are those of pathShader.js at their brightest moment.
const rests={
  wings:`
        float rank=params.z;
        pos=vec3(s*(.19+u*(1.84+1.6*rank)),1.81+u*(rank*3.47-1.11)+sin(2.94*u)*(.61+rank),.31+.83*cos(a*.8)+.93*sin(3.77*u));
        pos.x+=s*.67*p*rank;
        pos.y+=.36*p*cos(2.1+a*.22)+.13*rank;
        const float reach=4.45;
        vec3 joint=vec3(s*.19,1.87,.31);`,
  feathers:`
        float rank=params.z,arc=1.22*rank-.06,len=(2.65+z*1.12)*u;
        pos=vec3(s*len*cos(arc+.17),2.27+len*sin(arc)+p*.72,z+p*.48);
        const float reach=3.5;
        vec3 joint=vec3(0.,2.27,.5);`,
  fan:`
        float rank=params.z,arc=1.22*rank-.06,len=(2.65+z*1.12)*u,rim=abs(2.*rank-1.);
        pos=vec3(s*(len*cos(arc+.24)+.51*p),1.62+len*sin(arc)+p*(1.17+.33*cos(5.2*rank+1.2))+u*1.1-.44*rim,z+p*.48+s*.67*sin(arc*2.7+u*2.8));
        const float reach=4.3;
        vec3 joint=vec3(0.,1.62-.44*rim,.5);`
}
// How far out a wing gets that a stroke lays flat, see wingKept().
const mosts={wings:'4.',feathers:'3.7',fan:'4.'}
// It falls faster and faster until the stroke has caught it.
const falls={wings:'',fan:'',feathers:`
        pos.y+=1.25-2.5*v*v*(1.7-.7*v);`}

// GLSL. `aloft` replaces the pose of a stroke that flies, `airOf` gives the heat
// a stroke of the wing drives to the tips, the load of the air and how far the
// pair has opened.
export function flightCode(list,fine){
  if(!list.length)return ''
  const each=line=>list.map(f=>`if(n==${f.id}){${line(f)}
      }`).join('\n      ')
  const clock=name=>`(v*weights.w+.044*weights.y)*${name}Rate`,late='.08*(1.-params.z)'
  return `
    ${list.map(({name})=>`uniform float ${name}Rate;${wingCarry(name,fine)}${wingGive(name,{bend:.7,close:.2,part:.35})}`).join('')}${wingKept}
    vec3 aloft(int n,vec3 pos,float u,float v,float a,float s,float z,float p){
      ${each(({shape,name})=>`${rests[shape]}
        pos=${name}Give(pos,joint,s,reach,min(1.,length(pos.xy-joint.xy)/reach),1.-rank,${clock(name)},${late});
        pos.xy=joint.xy+wingKept(pos.xy-joint.xy,reach,${mosts[shape]});${falls[shape]}
        pos.y=max(pos.y,.05);`)}
      return pos;
    }
    vec3 airOf(int n,float u,float v){
      float s=mod(params.w,2.)<.5?-1.:1.;
      ${each(({name})=>`
        float t=${clock(name)}-${late};
        return vec3(${name}Flush(u,t),${name}Load(s,u,t),${name}Life(t).x);`)}
      return vec3(0.,0.,1.);
    }`
}
