// How the pieces answer. In scope: home (seat), arm (turn), grow (scale),
// n (the way a piece faces), away (from the blow, in the sheet), dist (how
// far), late (seconds since the front came here), here (light), kick (push),
// after a blow only: on is 1.
export const moves={
  // Heavy pieces are driven in, their neighbours are squeezed out and up.
  // They grind back into their places one after another.
  shove:`
    float in1=exp(-dist*dist*11.),out1=exp(-(dist-.42)*(dist-.42)*16.),hold1=on*(1.-exp(-late*46.))*(1.-smoothstep(.25,.95,late-dice.x*.35));
    home+=vec3(away*(.05*out1+.03*in1),(-.26*in1*(.6+.7*dice.y)+.13*out1*dice.z))*hold1;
    arm=spin3(normalize(vec3(-away.y,away.x,.2*(dice.w-.5))),hold1*(.55*out1+.35*in1)*(dice.z-.25))*arm;`,
  // Plates ring: fast shiver, each on its own note.
  ring:`
    float amp=on*exp(-late*4.2)*(1.-smoothstep(.2,1.3,dist));
    arm=spin3(normalize(vec3(-away.y+.01,away.x,0.)),amp*.34*sin(late*(52.+26.*dice.x))+on*exp(-late*2.4)*exp(-dist*dist*9.)*.5)*arm;
    home.z-=.20*on*exp(-late*5.)*exp(-dist*dist*9.);`,
  // Fingers close over the blow and hold it.
  clench:`
    float grip=on*(1.-exp(-late*17.))*(1.-smoothstep(.55,1.25,late))*exp(-abs(home.y-strikes[0].y)*1.9);
    arm=arm*spin3(vec3(0.,1.,0.),-sign(size.x)*grip*.42);
    arm=spin3(vec3(0.,0.,1.),grip*.5*(strikes[0].y-home.y)*sign(-size.x))*arm;
    home.z+=.12*grip+.03*on*exp(-late*5.)*sin(late*48.+dice.x*6.);`,
  // Growth where it was hurt: longer, thicker, bristling at the attacker.
  sprout:`
    float grown=on*(1.-exp(-max(0.,late-.03*dice.x)*15.))*(1.-smoothstep(.75,1.6,late))*exp(-dist*dist*2.6);
    grow*=vec3(1.+.7*grown,.80+(.95+1.2*dice.y)*grown,1.+.7*grown);
    arm=spin3(normalize(vec3(-away.y+.01,away.x,0.)),grown*.35*(dice.z-.6)+on*exp(-late*6.)*sin(late*40.)*.12)*arm;`,
  // Petals close over the place, the outer ones first, then open again.
  fold:`
    float close1=on*(1.-exp(-late*(9.+5.*dice.x)))*(1.-smoothstep(.55,1.35,late-.2*dice.y))*exp(-dist*1.15);
    vec3 to=strikes[0].xyz+vec3(0.,0.,.22)-home;
    vec3 ax=cross(arm*vec3(0.,1.,0.),normalize(to+vec3(.001,.002,.003)));
    arm=spin3(normalize(ax+vec3(.0001,0.,0.)),close1*min(1.5,asin(min(.99,length(ax)))*.85+.15))*arm;
    arm=arm*spin3(vec3(1.,0.,0.),-.55*on*exp(-late*6.)*(1.-smoothstep(.1,1.2,dist))+.05*sin(clock*1.7+dice.x*9.));
    arm=arm*spin3(vec3(0.,1.,0.),.30*on*exp(-late*3.)*sin(late*27.+dice.y*6.)*exp(-dist));`,
  // Every mirror turns its face to the blow, holds the flash, swings back.
  face:`
    float look=on*(1.-exp(-late*20.))*(1.-smoothstep(.5,1.2,late));
    vec3 to=normalize(strikes[0].xyz+vec3(0.,0.,.45)-home),ax=cross(n,to);
    arm=spin3(normalize(ax+vec3(.0001,0.,0.)),look*min(1.1,length(ax)*1.15)+on*exp(-late*4.)*sin(late*30.+dice.x*6.)*.22)*arm;
    home.z+=.12*look*exp(-dist*2.)-.18*on*exp(-late*7.)*exp(-dist*dist*8.);
    arm=arm*spin3(vec3(0.,1.,0.),.10*sin(clock*1.1+dice.y*20.));`,
  // They leave their course, crowd in front of the blow and fly home.
  gather:`
    float pull=on*(1.-exp(-late*(13.+7.*dice.x)))*(1.-smoothstep(.45,1.15,late-.12*dice.y));
    pull*=exp(-dist*(.9+.8*dice.z));
    vec3 spot1=strikes[0].xyz+vec3(-away.y,away.x,0.)*(dice.x-.5)*.42+vec3(away*(.10+.26*dice.w),.10+.16*dice.z);
    home=mix(home,spot1,pull)+vec3(0.,0.,.16*sin(pull*3.1416));
    float tip=on*exp(-late*5.)*sin(late*34.+dice.y*6.)*.35*pull;
    arm=mix3(arm,flat3(away,dice.z),pull);
    arm=arm*spin3(vec3(0.,1.,0.),tip+.12*sin(clock*1.3+dice.x*7.));`,
  // Points turn against the attacker and jab once.
  thrust:`
    float jab=on*exp(-late*5.5)*(1.-exp(-late*60.)),aim=on*(1.-exp(-late*16.))*(1.-smoothstep(.5,1.2,late))*exp(-dist*1.1);
    arm=arm*spin3(vec3(1.,0.,0.),.42*aim+.05*sin(late*50.)*jab);
    grow.y*=1.+.22*jab+.12*aim;
    arm=spin3(vec3(0.,0.,1.),aim*.30*(home.x-strikes[0].x))*arm;`,
  // Loose blocks: thrown out, hanging in the air, pulled back in order.
  scatter:`
    float thrown=on*(1.-exp(-late*13.))*(1.-smoothstep(.30,.95,late-.30*dice.x))*exp(-dist*dist*3.2);
    home+=vec3(away*(.20+.60*dice.y),(.20+.85*dice.z*dice.z)*(dice.w>.22?1.:-.5))*thrown;
    arm=spin3(normalize(dice.xyz-.5),thrown*(3.*dice.w+.6))*arm;
    grow*=1.-.25*thrown*dice.x;`,
  // Blades of a shutter swing over the wound and lock.
  iris:`
    float shut=.34+.10*sin(clock*.8)+on*.72*(1.-exp(-late*15.))*(1.-smoothstep(.65,1.35,late))+on*.07*exp(-late*7.)*sin(late*46.);
    arm=arm*spin3(vec3(0.,0.,1.),.62-shut*.62);
    home.xy*=1.-.20*(shut-.34);
    home.z-=.10*on*exp(-late*6.)*exp(-dist*dist*3.);`,
  // Wing cases lift, one row after the other, light comes from under them.
  lift:`
    float up1=on*exp(-late*2.6)*(1.-exp(-late*34.))*(1.-smoothstep(.15,1.15,dist));
    arm=arm*spin3(vec3(1.,0.,0.),-up1*(.65+.7*dice.x)*(1.-.75*exp(-dist*dist*14.)));
    home.z+=.10*up1-.16*on*exp(-late*6.)*exp(-dist*dist*14.);`,
  // Cloth: it takes the blow, swells and flaps until it is full again.
  billow:`
    float gust1=on*exp(-late*2.1)*(1.-exp(-late*28.));
    arm=arm*spin3(vec3(1.,0.,0.),-.55*gust1*exp(-dist*.8)+.10*gust1*sin(late*19.+dice.x*6.)+.03*sin(clock*2.+home.x*3.));
    grow.z*=1.+1.6*gust1*sin(late*14.+.6);`
}

export const moveGLSL=/* glsl */`
  mat3 spin3(vec3 k,float a){
    float c=cos(a),s=sin(a);
    vec3 q=k*(1.-c);
    return mat3(q.x*k.x+c,q.x*k.y+s*k.z,q.x*k.z-s*k.y,q.y*k.x-s*k.z,q.y*k.y+c,q.y*k.z+s*k.x,q.z*k.x+s*k.y,q.z*k.y-s*k.x,q.z*k.z+c);
  }
  // Between two turns: not exact on the way, straightened so nothing shears.
  mat3 mix3(mat3 a,mat3 b,float k){
    vec3 y=normalize(mix(a[1],b[1],k)+vec3(.0001,0.,0.)),z=normalize(mix(a[2],b[2],k)+vec3(0.,.0001,0.));
    vec3 x=normalize(cross(y,z));
    return mat3(x,y,cross(x,y));
  }
  mat3 flat3(vec2 way,float k){
    vec2 u=normalize(way+vec2(.001,.002));
    vec3 z=normalize(vec3(u*(.35+.3*k),1.)),x=normalize(cross(vec3(0.,1.,0.),z));
    return mat3(x,cross(z,x),z);
  }
`
