export function burstFront({recipe,density,burst,chain,lod,physical,luminous,draw,billows=undefined}){
  if(burst){
    draw(1,8,`
      pos.y=.81;
      offset=position.xy*(3.25+evt*1.48);
      life.x=exp(-evt*7.9);
    `,`
      float d=length(q);
      float ray=exp(-abs(q.y)*71.-abs(q.x)*4.);
      float optics=exp(-d*6.37)+.19*ray;
      col=bright*5.4;
      alpha=fade*optics*(1.-smoothstep(.31,.94,d));
    `,{add:true,textured:false})
    if(!physical)billows('detonation',17,`
      cycle=max(0.,evt-.051*a)/(period*(.62+.31*c));
      float k=1.-exp(-cycle*9.);
      pos.xz=polar(angle)*k*(.28+1.56*b)+air*.47*cycle*cycle;
      pos.y=.41+k*(.31+1.76*(1.-b)+.77*e)+cycle*1.67;
      rad=.29+(1.27+.54*b)*k;
      fall=1.-smoothstep(.28,.92,cycle);
    `,1.15)
  }
  // Thin outer compression wave with a slower, drifting dust wake.
  if(burst&&lod<3&&recipe.heavyBurst){
    draw(1,5,`
      float cycle=sat(evt/(period*.39));
      float radius=(1.-pow(1.-cycle,3.6))*${chain?'2.64':'4.29'};
      pos=vec3(position.x*radius,.061,position.y*radius);
      pos.xz+=air*cycle*cycle*.083;
      life=vec4(smoothstep(.0,.054,cycle)*(1.-smoothstep(.16,.97,cycle)),cycle,origin,.0);
    `,`
      float d=length(q);
      if(d>1.)discard;
      vec3 p=vec3(q*4.71,s-age*2.17);
      float grains=field(p);
      float r=d-.74+.17*(grains-.5);
      float front=exp(-abs(r)*36.);
      float trail=exp(-abs(r+.13)*8.71)*smoothstep(.23,.71,grains);
      col=mix(shade*.75+tint*.36,temp(.47+.41*front),front*(1.-age));
      alpha=(.57*front+.46*trail)*fade*(1.-smoothstep(.84,1.,d));
    `)
  }
  // Shock debris carves long, broken trails into the expanding front.
  if(burst&&recipe.heavyBurst){
    draw(21*Math.sqrt(density),7,`
      float cycle=sat((evt-a*.072)*(.94+.38*b));
      float u=uv.y,front=1.-exp(-cycle*6.7);
      float stretch=front*(.16+.84*u);
      float dist=stretch*(2.24+2.35*d);
      vec3 direction=normalize(vec3(cos(c*tau),.24+1.52*e,sin(c*tau)));
      pos=vec3(0.,.47,0.)+direction*dist;
      pos.y-=dist*dist*.058*cycle;
      pos.xz+=air*cycle*cycle*.17;
      pos.xz+=polar(tau*d+u*5.7+cycle)*stretch*.097*turbulence;
      vec2 sp=(mat3(modelViewMatrix)*direction).xy;
      vec2 side=vec2(-sp.y,sp.x)/max(.15,length(sp));
      offset=side*position.x*(.08+.18*f)*(.49+.52*sin(u*3.14159))*(1.14-.76*u+cycle*.38);
      life=vec4((1.-smoothstep(.24,.98,cycle))*smoothstep(.0,.07,cycle),cycle,71.*a+origin,u);
    `,`
      if(fade<.003)discard;
      vec3 p=vec3(q.x*1.17,h*12.7-age*5.3,s);
      float grit=field(p);
      float edge=.13+grit*.71-abs(q.x+.52*(grit-.5));
      float a=smoothstep(-.1,.37,edge)*smoothstep(.01,.29,h)*(1.-smoothstep(.89,1.,h));
      float temperature=(1.-age)*.67+grit*.45-.3*abs(q.x);
      float fire=smoothstep(.22,.91,h)*(1.-smoothstep(.19,.62,age));
      col=mix(vec3(.026,.022,.021)*(grit+.5),temp(temperature),fire);
      alpha=a*fade*(.51+.39*grit);
    `,{segments:13})
    if(luminous){
      draw(1,2,`
        float spread=1.-exp(-evt*5.4);
        pos=vec3(position.x*3.14*spread,.016,position.y*3.14*spread);
        life.x=(1.-smoothstep(min(1.62,.79*period),period,evt))*smoothstep(.0,.16,evt);
      `,`
        float r=length(q);
        if(r>1.)discard;
        vec3 p=vec3(q*8.15,origin);
        float crags=field(p);
        float ash=pow(max(0.,1.-r),.64);
        float heat=1.-smoothstep(.0,1.81,evt);
        float seam=pow(1.-abs(n(p*3.36)*2.-1.),13.);
        float coals=pow(crags,3.)*heat*(.41+4.54*seam);
        col=vec3(.014,.009,.006)*crags+tint*coals;
        alpha=fade*(1.-smoothstep(.37,.88,r+.47*(crags-.5)));
      `)
    }
  }
}
