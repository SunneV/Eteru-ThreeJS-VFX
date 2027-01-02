import {leaf,lot,skin} from './botany.js'

// Small spore-bearing stalks cluster on damp patches of bark. Their capsules
// bend away from the wing stroke, then catch the blue reflected by the nuts.
export function sporophytes(s,oak){
  const filaments=lot(s,s.loose(383,71),(i,m)=>[(i+.5)*1.98/m-.99,0,0,0])
  const stalk=oak+`
  vec3 surface(vec2 q){
    float k=seat.x,v=q.y;
    vec3 b=limbAt(k);
    b.z+=.24*(trait.w-.5);
    b.y+=.13-.075*k;
    float angle=trait.z*turn;
    float tuft=.27+.73*pow(max(0.,sin(15.*k+uPattern)),2.);
    float height=.047+.36*tuft*(.49+.51*trait.y);
    float gale=gust(length(b))+.89*downwash(length(b.xz));
    height*=1.-.62*bell(k*5.)*outAt(uLaunch+.18,uLaunch+.68,uT);
    vec2 spread=unitAt(angle)*v*v*(.071+.073*trait.y);
    spread+=v*v*(b.xz*.063*gale+.024*unitAt(k*6.+uT*1.77));
    float capsule=.005+.027*bell((v-.83)*9.1);
    float side=capsule*(2.*q.x-1.);
    return b+above(spread+unitAt(angle+1.57)*side,height*v*(1.-.33*gale));
  }
  `
  const spore=leaf+`
  vec4 paint(Hit h){
    float tip=bell((h.uv.y-.84)*11.);
    float lit=bell((uT-uReturn-.67)*6.);
    vec3 dye=mix(vec3(.029,.121,.013),vec3(.39,.31,.043),tip);
    dye*=.36+.56*h.trait.w+.38*keyed(h.normal);
    dye+=vec3(.047,.29,.86)*tip*lit;
    return pigment(h,dye,.079,.26);
  }
  `
  skin(s,'Moss spore capsules',[3,2,2],[9,7,5],filaments,stalk,spore)
}
