// All distances are in wing coordinates. Keep the integrated width of
// unresolved cross veins, otherwise the mesh flashes white in a bank.
const lines=`
float vein(float d,float radius){
  float px=max(.0001,fwidth(d));
  float width=radius+.27*px;
  return (1.-smoothstep(max(.0,width-.57*px),width+.57*px,abs(d)))*min(1.,radius*1.67/px+.199);
}
float chain(float lane,float radius){
  float px=max(.0001,fwidth(lane));
  float d=abs(fract(lane+.5)-.5);
  float cover=1.-smoothstep(max(.0,radius-.51*px),radius+.51*px,d);
  return mix(cover*min(1.,radius*1.65/px),radius*2.,smoothstep(.26,.77,px));
}
float link(vec2 p,vec2 a,vec2 b,float radius){
  vec2 ab=b-a;
  vec2 distance=p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
  return vein(length(distance),radius);
}
// Two interleaved rows make the small polygonal cells between branches.
float meshCells(vec2 grid){
  vec2 spacing=vec2(1.,1.732);
  vec2 a=mod(grid,spacing)-.5*spacing;
  vec2 b=mod(grid+.5*spacing,spacing)-.5*spacing;
  vec2 p=abs(dot(a,a)<dot(b,b)?a:b);
  float d=.5-max(p.x,dot(p,vec2(.5,.866)));
  float px=max(.001,length(fwidth(grid)));
  float ridge=1.-smoothstep(max(.0,.045-.36*px),.045+.36*px,d);
  return mix(ridge*min(1.,.139/px),.164,smoothstep(.35,1.08,px));
}
`

// A sloping arculus braces the swollen root. The subcosta ends at a
// distinct nodus. The radial sectors branch towards the trailing edge.
const odonata=`
vec3 veins(vec2 q,float hind,float grain){
  float s=q.x,v=q.y;
  float node=nodeAt.x+hind*nodeAt.y;
  float outer=smoothstep(node-.049,node+.024,s);
  float costa=vein(v,.014+.013*(1.-s));
  float edge=vein(1.-v,.01);
  float sc=.127-.076*s-.069*outer;
  float r=radiusAt(s,hind);
  float sub=vein(v-sc,.008)*(1.-outer);
  float radius=vein(v-r,.011);
  float nodus=vein(s-node+.038*v,.0035)*(1.-smoothstep(.108,.214,v));
  float rib=max(costa,max(radius,max(sub,nodus)));
  float braces=chain((s+.005*grain)*struts-.33*v,.063)*(1.-outer);
  float distal=chain((s-node)*46.-.74*v+.076*grain,.051)*outer;
  float steps=chain(s*33.+1.13*v+grain*.049,.048);
  float crossBars=mix(max(braces,distal),steps*(1.-outer),step(sc,v));
  float base=.059*hind*bell((s-.219)*4.);
  float radial=.39-.161*sin(s*3.93)-base;
  float middle=.52-.127*sin(s*4.74)-base+.63*smoothstep(.371,.956,s);
  float cubitus=.725-.048*sin(s*8.15)-base+.45*smoothstep(.206,.777,s);
  float branch=max(vein(v-radial,.011),max(vein(v-middle,.008),vein(v-cubitus,.009)));
  float fork=vein(v-radial-.531*smoothstep(.384,.952,s),.007)*smoothstep(.312,.428,s);
  float fork2=vein(v-radial-.173*smoothstep(node,.974,s),.006)*outer;
  float hook=vein(v-middle-.214*smoothstep(.25,.645,s),.006)*smoothstep(.16,.29,s);
  float fan=vein(v-.783-.404*smoothstep(.058,.325,s),.008)*hind;
  float region=smoothstep(.098,.199,s);
  float skew=s-.078*v*v+.017*sin(6.7*s+3.1*v)+.002*grain;
  float row=(v+.163*sin(s*4.94)*sin(3.14159*v))*(6.61+2.486*region+hind*2.091);
  float rowPhase=floor(row)*.397;
  float ladder=max(chain(row,.048),chain(skew*41.+rowPhase+.063*grain,.039));
  vec2 grid=vec2(skew*51.,(v+.083*sin(7.*s+v))*10.3);
  float cells=meshCells(grid+vec2(.074*grain,.067*grain));
  float area=mix(ladder,cells,smoothstep(.45,.82,v+.16*s));
  float net=mix(crossBars,area,smoothstep(r-.007,r+.006,v));
  float spars=max(max(fork,fork2),max(hook,max(fan,branch)));
  vec2 p=q*vec2(3.4,1.);
  vec2 a=vec2(.458,.466)-vec2(.065,base)*hind;
  vec2 b=a+vec2(.085,.254),c=a+vec2(.426,.123);
  float triangle=max(link(p,a,b,.012),max(link(p,a,c,.009),link(p,b,c,.009)));
  float arch=link(p,vec2(.335,.209),a,.012);
  float brace=mix(triangle,link(p,b,c+vec2(.124,.114),.009),demoiselle);
  float lines=max(edge,max(.82*spars,max(arch,brace)));
  return vec3(rib,lines,net);
}
`

// The lacewing has a wide costal ladder, two oblique gradate series
// and much larger cells than either odonate.
const silk=`
vec3 veins(vec2 q,float hind,float grain){
  float s=q.x,v=q.y;
  float sc=subcosta(s,hind);
  float r=radiusAt(s,hind);
  float radius=vein(v-r,.009);
  float rib=max(vein(v,.017),max(radius,vein(v-sc,.009)));
  float median=.529-.129*sin(4.8*s)+.487*smoothstep(.38,.93,s);
  float sector=.43-.146*s+.19*smoothstep(.611,.998,s);
  float lower=vein(v-.614-.47*smoothstep(.024,.557,s),.009);
  float longVein=max(lower,max(vein(v-sector,.009),vein(v-median,.01)));
  float gradates=chain((s+.213*v+.223*v*v+.004*grain)*14.,.041);
  float costal=chain((s-.147*v+.004*grain)*22.,.048);
  float mesh=chain((s-.184*v+.003*grain)*13.,.039);
  float net=mix(costal,mesh,smoothstep(sc-.01,sc+.01,v));
  net=mix(net,gradates,smoothstep(sector-.006,sector+.006,v));
  float branch=vein(v-.855+.301*s-.032*sin(43.*s),.006)*smoothstep(.2,.52,s);
  float edge=vein(v-1.,.012);
  return vec3(rib,max(edge,max(branch,longVein)),net);
}
`

// The same centreline carries the raised spar and the ink on the film.
export function radiusAt(form){
  if(form==='lacewing')return `
float subcosta(float s,float hind){
  return .204*(1.-.221*hind)-.118*s+.061*sin(4.27*s);
}
float radiusAt(float s,float hind){
  return subcosta(s,hind)+.097-.049*s;
}
`
  const node=form==='emperor'?'vec2(.544,-.115)':'vec2(.393,-.016)'
  return `
const vec2 nodeAt=${node};
float radiusAt(float s,float hind){
  float node=nodeAt.x+hind*nodeAt.y;
  float outer=smoothstep(node-.049,node+.024,s);
  return .216-.11*s-.018*outer+.107*smoothstep(.812,.998,s);
}
`
}

export function pattern(form){
  const grid=lines+radiusAt(form)
  if(form==='lacewing')return grid+silk
  const constants=form==='emperor'?
    'const float struts=33.,demoiselle=0.;':'const float struts=68.,demoiselle=1.;'
  return grid+constants+odonata
}
