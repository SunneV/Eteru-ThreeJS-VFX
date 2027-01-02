import {AdditiveBlending,Vector3,Vector4} from 'three'
import {shaderMain} from '../../../core/glsl/envelope.js'
import {hiddenCode} from './hidden.js'

// One who comes through a door. As long as it is behind it, it is only seen
// where the look goes through the opening, and the deeper it still is, the more
// of the other world's air lies before it. Everything else of the creature stays
// as it was made. `burns`: how much brighter it is in there. Returns the opening in the space of the creature: middle and
// radius, and `way`, out of it. A radius of 0 ends it. `blaze`: a colour it burns up in, and how far it has. `home`: where its own space lies in the world, and how great it is.
// `again`: the haze of a valley and the rays of the moon are drawn over what is
// solid, and what is black turns pale in them before a dark sky. At this place in
// the order, right after both, it is drawn once more as it is. Its depth stays
// where it was, so a flame behind it stays behind it.
export function throughDoor(group,air,burns=0,{uStorm,uFoot,uWhirlT}:Record<string,import('three').IUniform>={},again=0){
  const pane={value:new Vector4(0,0,0,0)},way={value:new Vector3(0,0,1)},blaze={value:new Vector4(0,0,0,0)},home={value:new Vector4(0,0,0,1)},own=[]
  group.traverse(mesh=>{
    const m=mesh.material
    if(!m?.isShaderMaterial||!m.fragmentShader.includes('vEye'))return
    const glows=m.blending===AdditiveBlending
    m.uniforms={...m.uniforms,uPane:pane,uPaneWay:way,uBlaze:blaze,uDoorAir:{value:air},...m.transparent&&uStorm?{uHome:home,uStorm,uFoot,uWhirlT}:{}}
    // What is solid was there before the vapour, which is drawn over it.
    const hides=m.transparent&&uStorm
    m.fragmentShader='uniform vec4 uPane,uBlaze,uHome;\nuniform vec3 uPaneWay,uDoorAir;\n'+(hides?hiddenCode:'')+m.fragmentShader.replace(shaderMain,'void inTheOpen()')+`
void main(){
  float behind=uPane.w>0.?dot(uPane.xyz-vPos,uPaneWay):-1.;
  if(behind>0.){
    vec3 go=vPos-vEye;float s=dot(uPane.xyz-vEye,uPaneWay)/dot(go,uPaneWay);
    if(s<0.||s>1.||length(vEye+go*s-uPane.xyz)>uPane.w)discard;
  }
  inTheOpen();
  if(behind>0.){float clear=exp(-behind*.0060);gl_FragColor.rgb*=1.+${burns.toFixed(2)}*(1.-exp(-behind*.05));gl_FragColor.rgb=${glows?'gl_FragColor.rgb*clear':'mix(uDoorAir*gl_FragColor.a,gl_FragColor.rgb,clear)'};}
  if(uBlaze.w>0.){float y=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));gl_FragColor.rgb=mix(gl_FragColor.rgb,uBlaze.rgb*(.22+1.3*y/(.5+y))*gl_FragColor.a,.88*uBlaze.w);}${hides?'\n  gl_FragColor*=1.-behindWhirl(uHome.xyz+vEye*uHome.w,uHome.xyz+vPos*uHome.w);':''}
}`
    m.needsUpdate=true
    // What is solid is drawn before the door, which would then cover it.
    if(!m.transparent)own.push([mesh,m,mesh.renderOrder])
  })
  const twins=again?own.map(([mesh,m])=>{const twin=mesh.clone(),bare=m.clone();bare.uniforms=m.uniforms;bare.transparent=true;twin.material=bare;twin.renderOrder=again;mesh.parent.add(twin);return twin}):[]
  let late=false
  return {pane:pane.value,way:way.value,blaze:blaze.value,home:home.value,after(on){if(on===late)return;late=on;for(const [mesh,m,order] of own){m.transparent=on;mesh.renderOrder=on?2.9:order}for(const twin of twins)twin.visible=!on}}
}
