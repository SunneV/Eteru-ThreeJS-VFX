import * as T from 'three'
import {seats,frame,skin} from './skin.js'
import {detail,partLook,partSpace,sheets} from './parts.js'

// Scarab Mail: scales that lie folded into nothing. The hit knocks the first
// one flat, it knocks over its neighbours, and the wave of landing plates
// closes the mail around the hull.
const vertex=partSpace+`
  attribute vec4 seat,dice;
  uniform vec3 nose;
  void main(){
    vec3 n=seat.xyz;
    vec3 aft=normalize(n*dot(n,nose)-nose+vec3(.0003,.0001,.0002)),side=cross(n,aft);
    vec3 part=openAt(n,.108,.05*dice.x,.16);
    float open=max(max(part.x,rouse),bare)*raised(n);
    // The plate swings past its seat once and settles.
    float swing=part.z<0.?0.:exp(-7.*part.z)*sin(part.z*24.)*.7;
    float angle=1.9*(1.-smoothstep(0.,.9,open))-swing*step(.4,open)+.09+.06*dice.y;
    vec3 along=aft*cos(angle)+n*sin(angle),face=n*cos(angle)-aft*sin(angle);
    float v=position.y,width=.66*pow(max(0.,1.-pow(max(v,.0001),2.8)),.6)*(.72+.42*v);
    float size=seat.w*(.35+.65*sqrt(max(0.,open)));
    vec3 local=side*position.x*width+along*(v-.18)*1.36+face*(.17*(1.-position.x*position.x)*(1.-.5*v)+.09*v);
    float away=loose(n,dice.z),loss=smoothstep(0.,1.15,away);
    float spin=away*(4.+9.*dice.w);
    local=local*cos(spin)+cross(normalize(side+n*.4),local)*sin(spin);
    vec3 p=n*(1.004+.02*dice.y)+local*size*(1.-.6*loss)+thrown(n,away,dice.z);
    place(p,face);
    sheet=vec4(position.xy,dice.x,dice.w);
    state=vec4(sat(open)*(1.-loss),part.y,dot(normalMatrix*(n/radii),vEye)<0.?1.:.42,part.z);
  }
`
const pixel=partLook+`
  void main(){
    float view=abs(dot(normalize(vNormal),normalize(vEye)));
    float x=abs(sheet.x),v=sheet.y;
    float edge=max(smoothstep(.72,1.,x),smoothstep(.84,1.,v))*smoothstep(.0,.2,v);
    float keel=ridge(sheet.x,11.)*smoothstep(.05,.4,v)*(1.-.6*v);
    float growth=pow(.5+.5*sin(26.*length(vec2(sheet.x*.6,v*1.1))),6.);
    float sheen=.5+.5*sin(6.2831853*(1.35*view+.3*sheet.z+.25*v));
    vec3 color=mix(ink,hue,sat(.15+.95*sheen));
    float f=.05+.1*sheen+.26*(1.-view)+.62*edge+.3*keel+.13*growth;
    float flash=state.y*(.5+.7*edge+.5*keel);
    color=mix(color,pearl,sat(.5*edge*sheen+.25*keel+1.1*flash));
    gl_FragColor=vec4(color,min(1.,f*state.x+flash)*state.z*strength*.92);
  }
`
export function scales(fx,rng){
  const level=detail(fx),count=Math.round([430,250,130][level]*(.8+.4*rng()))
  const nose=new T.Vector3(-.85+.5*rng(),(rng()-.5)*.9,(rng()-.5)*.9).normalize()
  frame(fx.uniforms,{nose})
  const size=3.15/Math.sqrt(count),places=seats(count,rng,.12)
  // The spiral of the places runs around the nose, as on a cone of a pine.
  const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),nose),p=new T.Vector3()
  const seat=places.map(row=>[...p.fromArray(row).applyQuaternion(turn).toArray(),size*(.9+.24*rng())])
  const plates=fx.add('Folding scales',sheets(level===2?2:4,level===2?3:5,{seat,dice:seat.map(()=>[rng(),rng(),rng(),rng()])}),vertex,pixel,9)
  skin(fx,'Sleeping mail')
  return [plates]
}
