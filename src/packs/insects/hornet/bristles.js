import {DoubleSide} from 'three'
import {bodies} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {light} from '../cuticle.js'
import {strands} from '../filaments.js'
import {sections,jointPose,observing} from './body.js'
import {images,reflected} from './mirror.js'

const silk=light+reflected+`
vec4 paint(Hit h){
  float shell=step(10.,h.part);
  float silk=fract(h.part)*2.56;
  float edge=fresnel(h.normal,h.view,2.1);
  float gloss=keyed(h.normal);
  vec3 c=mix(umber(),mix(uBody,uGlow,.721*shell+.17*silk),.091+silk*silk*.54);
  c*=vec3(.39,.26,.23)+vec3(.841,.734,.672)*gloss;
  c+=mix(vec3(.441,.736,.819),uGlow,.78)*edge*(.311+.543*backlit(h.normal));
  return finishImage(h,vec4(c,1.));
}
`

export function bristles({group,recipe,detail,own,uniforms},study){
  const rng=dice(recipe.seed,991),{tuft,finish}=strands(rng,detail)
  for(const head of [false,true]){
    const count=Math.round((head?detail.pick(632,286,84):detail.pick(1560,715,238))*(study?.coat??1))
    for(let i=0;i<count;i++){
      const a=rng.next()*Math.PI*2,u=rng.range(-1,1),r=Math.sqrt(1-u*u)
      const v=r*Math.cos(a),w=r*Math.sin(a)
      if(head){
        if(u>.02&&Math.abs(w)>.39)continue
        tuft(.589+.298*u,.032+.349*v,.362*w,u,v,w,.032,3)
      }else{
        tuft(-.044+.429*u,.049+.341*v,.375*w,u,v,w,.047+.028*Math.max(0,v),0)
      }
    }
  }
  for(const [x,y,a,b,c] of (study?.sections??sections).slice(3,8)){
    const count=detail.pick(103,46,15)
    for(let i=0;i<count;i++){
      const phi=rng.next()*2*Math.PI,v=Math.cos(phi),w=Math.sin(phi)
      tuft(-.409+(x+.423)*own.length,y+(v>0?b:c)*v*own.girth,a*w*own.girth,-.74,v,w,rng.range(.017,.036),11)
    }
  }
  bodies(group,{name:study?'Sensory hairs and tergite fringe':'Hornet · fine thoracic bristles and fringes',detail,uniforms,
    side:DoubleSide,pose:study?observing:jointPose,geometry:finish(),paint:study?.silk??silk,copies:images(1,()=>[0,0,0,0])})
}
