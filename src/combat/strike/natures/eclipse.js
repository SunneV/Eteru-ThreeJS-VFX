// An eclipse takes. For a tenth of a second everything falls into the hit, a
// black sun stands there with a burning rim, then it gives all of it back.
export const eclipse={
  delay:.11,
  // Only an eclipse turns the picture inside out for two frames.
  picture:{dip:.6,early:.3,flash:.1,bloom:.3,blur:1.7,impact:1.,ink:1},
  // What a black beam feeds is a hole that grows. Its hits have a black sun
  // of their own.
  dome:{only:['beam'],black:true,grain:2.2,shell:true,look:`
        float thread=pow(1.-min(1.,abs(2.*a2.x-1.)*1.9),5.)*smoothstep(.45,.75,a1.y);
        light=uEdge*thread*1.1*power+(uEdge*1.6+uCore)*pow(1.-face,5.)*(.6+1.6*a2.y)*power+uBody*rim*.5*power;
        alpha=1.;`},
  spikes:{count:72,
    place:`
      vec3 place(float y){
        if(g_t<0.){
          // Drawn in from outside, faster and faster.
          float u=clamp(1.+g_t/.11,0.,1.),far=g_size*1.15*(1.-u*u);
          return g_point+g_dir*(far+g_size*.3*y*(1.-u*.6));
        }
        float near=g_size*(.02+.75*pow(clamp(g_life*1.1,0.,1.),2.));
        float far=max(g_size*(burst(g_t,38.)*.86+.14*burst(g_t,3.)),near+.02*g_size);
        return g_point+g_dir*mix(near,far,y);
      }`,
    fragment:`
      float outline(float x){
        float chip=noise(vec2(p.y*11.+roll.x*31.+(x<0.?3.7:0.),roll.y*57.));
        return pow(p.y+.02,.3)*pow(max(0.,1.-p.y),.72)*1.32*(.45+.75*chip)-abs(x);
      }
      vec4 paint(vec3 mask,float inside,float eaten,float hot){
        // The blade itself is black. Only its edge burns.
        float gone=smoothstep(.15,1.,life)*1.1,keep=smoothstep(gone-.04,gone+.05,eaten);
        float rim=exp(-max(0.,inside)*9.),burn=(1.-smoothstep(gone+.02,gone+.2,eaten))*step(.15,life);
        float vein=pow(1.-abs(noise(vec2(p.x*4.+roll.x*19.,p.y*7.+roll.y*13.))*2.-1.),12.);
        vec3 tone=mix(uEdge,uBody,smoothstep(.1,.9,p.y));
        vec3 col=tone*(rim*1.5+vein*.7+burn*1.3)+uCore*(rim*rim*.7+hot*.5*(1.-p.y));
        if(early>.5)return vec4(mix(uBody,uEdge,p.y)*mask.g*1.2,mask.g*.2);
        float body=max(mask.r,max(mask.g,mask.b))*keep;
        return vec4(col*mask*keep,body*.94);
      }`},
  // Soot that eats the light. Only its seams still burn, and it falls back in.
  plume:{rise:.8,sink:.75,roll:4.2,cool:1.1,dark:'vec3(.004,.002,.004)',pale:'vec3(.026,.014,.023)',cap:.8,power:3.6,lamp:5,
    // The last light creeps along its skin.
    extra:'lit+=mix(uBody,uEdge,heat)*exp(-abs(d+.012)*90.)*heat*heat*(.05+1.5*(1.-crease));',cover:1.25},
  crown:{shift:31.1,rise:1.1,dust:'mix(vec3(.004,.002,.007),uBody*.5,.08+.4*edge)',cover:1.25,rim:1.5},
  rubble:{count:90,pull:1},
  embers:{path:`
    vec3 path(vec3 from,vec3 v,float t,float drag,vec4 r){
      vec3 at=from+v*(1.-exp(-drag*t))/drag;
      at.y-=(2.+drag*.3)*t*t;
      return at;
    }`},
  scar:{mark:`
    // A hole in the floor. What glows runs inward and is gone.
    vec4 mark(vec2 q,vec2 at,float r,float a,float limit,float grain,float torn){
      float heart=limit*(.42+.1*torn),coil=a+1.9*log(.1+r);
      vec2 lane=vec2(cos(coil),sin(coil));
      float pull=noise(lane*5.+seedOf);
      float fine=noise(lane*17.+seedOf*2.),flow=.45+.9*noise(vec2(r*8.+age*4.+pull*6.,seedOf));
      float streak=pow(.6*pull+.5*fine,3.4)*3.2*flow;
      float outside=smoothstep(heart*.86,heart*1.04,r)*(1.-smoothstep(limit*.75,limit*1.15,r+.2*(torn-.5)));
      float rim=exp(-abs(r-heart)*(24.+10.*torn))*(.35+1.1*pow(torn,2.));
      float cool=exp(-age*.85);
      vec3 light=mix(uBody,uEdge,streak)*streak*outside*(.05+2.2*exp(-age*2.6))+mix(uBody,uEdge,torn)*rim*(.5+2.1*exp(-age*1.7))*cool;
      light+=uCore*rim*rim*exp(-age*3.)*1.2;
      float dark=1.-smoothstep(limit*.55,limit*1.1,r+.18*(torn-.5));
      return vec4(light,max(dark*.8,.985*smoothstep(heart*1.02,heart*.9,r)));
    }`},
  flash:{last:.85,
    // The black body itself, solid, so that mist and stones pass behind it.
    body:`(.07+.15*smoothstep(0.,.11,age))*(1.-smoothstep(.3,.58,max(0.,age-.11)))`,look:`
    vec3 look(vec2 p,float r,float a,float star,float fine){
      float in1=smoothstep(0.,.11,age),t=max(0.,age-.11);
      float size=(.07+.15*in1)*(1.-smoothstep(.3,.58,t))+.0001;
      float hair=noise(vec2(cos(a),sin(a))*9.+vec2(seed,-age*2.))*.6+fine*.5;
      if(lens>.5){
        p.y/=max(.03,1.-min(.97,p.x*p.x/(size*size)));
        r=length(p);
      }
      // Where the last ray gets past the disc it blinds, elsewhere it is a hair.
      float gem=pow(max(0.,cos(a-seed-age*1.4)),26.),wide=.18+1.5*hair*hair+2.4*gem;
      float edge=r-size*(1.+.05*(hair-.5)),crown1=exp(-max(0.,edge)*(16.-9.*hair)*(1.+t*2.))*step(0.,edge+.012);
      float power=(.35+in1)*exp(-t*3.2);
      black=smoothstep(size,size-.018,r)*step(.002,size);
      vec3 light=(uCore*exp(-abs(edge)*(90./wide))*(.5+.8*wide)+uEdge*crown1*(.1+1.5*hair*hair+gem)*1.1+uBody*exp(-max(0.,edge)*4.5)*.45)*power;
      light+=(uCore+uEdge)*pow(hair,4.)*exp(-r*2.6)*exp(-t*13.)*step(.0001,t)*2.;
      return light*(1.-black);
    }`}
}
