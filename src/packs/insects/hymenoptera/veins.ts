// Main spars and cross-veins have different gauges. The free ends fade
// before the margin. The hindwing carries a reduced radial and cubital fan.
export const veins=`
uniform vec4 uCells,uPair;
float wire(vec2 p,vec2 a,vec2 b){
  vec2 ab=b-a;
  vec2 v=p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
  return dot(v,v);
}
vec2 network(vec2 uv,float hind){
  vec2 p=uv*vec2(2.68,1.);
  p.y+=.038*sin(3.141593*uv.y)*sin(p.x*3.911+.912);
  if(hind>.5){
    vec2 a=vec2(.036,.361),b=vec2(.934,.223),c=vec2(1.514,.186),d=vec2(2.333,.084);
    vec2 e=vec2(.96,.669),f=vec2(1.49,.514),g=vec2(2.027,.417);
    float spar=min(wire(p,a,b),wire(p,b,c));
    spar=min(spar,min(wire(p,c,d),wire(p,a,e)));
    spar=min(spar,min(wire(p,e,f),wire(p,f,g)));
    float crossbar=min(wire(p,b,f),wire(p,c,g));
    crossbar=min(crossbar,wire(p,c,vec2(1.826,.056)));
    crossbar=min(crossbar,wire(p,e,vec2(1.33,.977)));
    crossbar=min(crossbar,wire(p,f,vec2(1.965,.797)));
    return sqrt(vec2(spar,crossbar));
  }
  vec2 base=vec2(.031,.379),cubital=vec2(.569,.521),fork=vec2(.791,.288);
  vec2 radius=vec2(.994,.163),start=vec2(1.123,.526),end=vec2(1.977,.419);
  vec2 a=vec2(uCells.x,.212),b=vec2(uCells.y>0.?uCells.y:1.777,.183),c=vec2(2.016,.161);
  vec2 d=vec2(uCells.z,.484),e=mix(d,end,(uCells.y+.016-d.x)/(end.x-d.x));
  vec2 j=vec2(.916,.797),k=vec2(1.29,.733),l=vec2(1.619,.689);
  float spar=min(wire(p,base,fork),wire(p,fork,radius));
  spar=min(spar,min(wire(p,base,cubital),wire(p,cubital,start)));
  spar=min(spar,min(wire(p,radius,a),wire(p,a,b)));
  spar=min(spar,min(wire(p,b,c),wire(p,c,vec2(2.266,.127))));
  spar=min(spar,wire(p,vec2(2.266,.127),vec2(2.373,.014)));
  spar=min(spar,min(wire(p,radius,vec2(1.266,.031)),wire(p,start,d)));
  spar=min(spar,min(wire(p,d,end),wire(p,end,vec2(2.408,.29))));
  spar=min(spar,min(wire(p,base,j),wire(p,j,k)));
  float crossbar=min(wire(p,fork,start),wire(p,a,d));
  crossbar=min(crossbar,wire(p,a,vec2(1.384,.033)));
  if(uCells.y>0.)crossbar=min(crossbar,wire(p,b,e));
  crossbar=min(crossbar,min(wire(p,c,end),wire(p,end,vec2(2.216,.654))));
  crossbar=min(crossbar,min(wire(p,cubital,j),wire(p,start,k)));
  crossbar=min(crossbar,min(wire(p,k,l),wire(p,l,mix(d,end,.719))));
  crossbar=min(crossbar,min(wire(p,k,vec2(1.423,.971)),wire(p,l,vec2(2.093,.924))));
  return sqrt(vec2(spar,crossbar));
}
float stigma(vec2 uv,float hind){
  vec2 q=vec2((uv.x*2.68-1.307)/uCells.w,(uv.y-.049)*26.);
  return (1.-hind)*(1.-smoothstep(.548,1.,dot(q,q)));
}
float hamuli(vec2 uv,float hind){
  float u=uv.x-hind/3.,v=abs(1.-hind-uv.y);
  float margin=smoothstep(.367,.426,u)*(1.-smoothstep(.576,.648,u));
  float hooks=.5+.5*cos(turn*(u*67.1+v*1.98));
  float detail=1.-smoothstep(.003,.019,fwidth(u));
  return margin*(1.-smoothstep(.005,.049,v))*(.21+.79*hooks*hooks*detail);
}
vec3 microtrichia(vec2 uv,float hind,vec3 dye){
  float s=uv.x,v=uv.y;
  float detail=1.-smoothstep(.003,.023,length(fwidth(uv)));
  float tilt=sin(26.*v-9.*s+uPattern);
  float comb=cos(turn*(79.*s+v*3.19)+.65*tilt);
  float rim=smoothstep(.751,.985,v)*smoothstep(.097,.386,s);
  float line=detail*(.052*comb+.047*tilt);
  return dye*(.044*rim+line*rim+.288*hamuli(uv,hind));
}
`
