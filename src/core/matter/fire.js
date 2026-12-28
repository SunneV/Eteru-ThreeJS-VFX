// The colour of a heat, in the three colours of an effect: soot, dark red, its
// own colour, white.
export const heat=`
uniform vec3 deep,body,glow;
vec3 heated(float h){
  vec3 c=mix(vec3(.004,.0016,.0014),deep*vec3(.42,.3,.3),smoothstep(.04,.27,h));
  c=mix(c,mix(deep,body,.28),smoothstep(.24,.5,h));
  c=mix(c,body*1.15,smoothstep(.48,.74,h));
  c=mix(c,glow*1.5,smoothstep(.74,1.08,h));
  return mix(c,mix(glow,vec3(1.),.45)*2.3,smoothstep(1.08,1.5,h));
}
`
// How fire looks in `dome.js` and in `plume.js`.
// A piece of the sun: cells that boil, dark where they sink.
export const sunBall={grain:2.6,shell:true,look:`
        float cell=fold*.5+small*.32+fine*.18,hot=(1.5-1.25*cell)*power*(.62+.75*deep);
        light=mix(uShade*.5,uBody,smoothstep(.1,.4,hot));
        light=mix(light,uEdge*1.5,smoothstep(.35,.75,hot));
        light=mix(light,uCore*2.2,smoothstep(.8,1.35,hot));
        alpha=mix(.86,1.,back)*smoothstep(0.,.3,face);light*=alpha;`}
// The same under a crust: plates of black slag drift on it, the light stands in
// the seams between them, and they are pushed apart until nothing holds it in.
export const slagBall={...sunBall,grain:2.1,look:`
        vec3 q=n*2.3+seed+(a1.xyz-.5)*1.5+(a2.yzw-.5)*.55;
        vec2 slab=broken(q);
        float wide=max(.004,mix(.03,.66,smoothstep(0.,.34,t))*(.25+1.6*a1.y)+.16*(a3.x-.5)),seam=1.-smoothstep(wide*.35,wide,slab.x),cell=fold*.5+small*.32+fine*.18;
        float hot=(1.22-1.15*cell)*(.42+.62*deep)*(.74+.2*power);
        vec3 melt=mix(uShade*.6,uBody,smoothstep(.1,.42,hot));
        melt=mix(melt,uEdge*1.45,smoothstep(.36,.74,hot));
        melt=mix(melt,uCore*2.3,smoothstep(.76,1.2,hot));
        // The slag is lit by the seam beside it and is cracked itself.
        vec2 chip=broken(q*2.6+a2.xyz*.4+3.);
        float thin=1.-smoothstep(.01,.05+.10*a2.y,chip.x);
        vec3 slag=vec3(.011,.009,.0095)*(.35+2.2*small*fold)+mix(uBody,uEdge,.25)*(exp(-slab.x*8.)*(.24+.3*fine)+thin*(.12+.5*smoothstep(0.,.3,t))*a1.z);
        light=mix(slag,melt*(.70+.45*power),seam)+uBody*rim*.45*power;
        alpha=mix(mix(1.,.9,seam),1.,back)*smoothstep(0.,.3,face);light*=alpha;`}
// Black smoke with the fire still inside it.
export const soot={rise:1.25,dark:'vec3(.008,.007,.0085)',pale:'vec3(.036,.031,.032)',cap:1,power:4.1,char:2.9,lamp:5,cool:1.7,cover:1.6,puffs:8,throw:1.12}
