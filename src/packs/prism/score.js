// Share gesture timing between the renderer and the impact detector.
export function prismScore(script,tools){
  const {C,G,H,L,R,A,B,both,many,plus,ring,face,mix,path,arc,line,circle,spiral,zap,puff,solid,rock,dust,hit,fissure,burst,wall,roar,eddy,slide,sin,cos,PI,tau,random,wings,quill}=tools
  const U=[-2.86,4.35,-.3],V=[2.86,4.35,-.3]
  // Facets are born along one edge and unfold towards the opposite tip.
  const facet=(start,origin,tip,width=.48,life=37)=>rock(start,origin,tip.map((value,i)=>value-origin[i]),width,life)
  function route(t,points,dt,w=.17){
    for(let j=1;j<points.length;j++){
      line(t+(j-1)*dt,points[j-1],points[j],w,dt)
      puff(t+j*dt,points[j],[0,0,0],w*3,2,17)
    }
  }
  // Wings hang on a body, see wings.js. A plate that is born between them while
  // they are open goes with them. Who only reads contacts has neither.
  const ride=(start,tip,width)=>{if(!quill?.(start,tip,width))facet(start,C,tip,width)}
  const crown=(start,origin,radius,count,height)=>many(count,(angle,index)=>{
    const base=ring(origin,angle,radius)
    facet(start+1.5*index,base,ring(origin,angle+.18,radius*1.18,height*(index%2?.72:1)),.24)
  })
  const fire={
    A:t=>{wall(t,C,2.1,3,PI/2);route(t,[H,A,B,H],6,.21)},
    B:t=>{slide(t,A,G,10);hit(t+10,G,.88,[0,3,0])},
    C:t=>{crown(t,C,1.08,14,1.85);circle(t,C,1.21,.1,18,.21)},
    D:t=>many(4,(a,j)=>{const p=ring(G,a,2.65);line(t,p,H,.16,18);facet(t+j,p,H,.59)}),
    E:t=>roar(t,[0,2.1,-3],[0,2.28,3.8],1.53),
    F:t=>wings?.(t),
    G:t=>{burst(t,G,1.12);facet(t,G,H,.86);crown(t,G,.74,8,2.3)},
    H:t=>{for(let j=-3;j<=3;j++){line(t+j+3,plus(G,.69*j,0),plus(H,.69*j,0),.079,17,4);line(t+5,plus(L,0,.62*j),plus(R,0,.62*j),.097,17)}},
    I:t=>{facet(t,G,[0,5.51,0],.52,49);line(t,G,[0,5.9,0],.17,14);hit(t+13,H,.73)},
    J:t=>{for(let j=-2;j<=2;j++)line(t+2*Math.abs(j),plus(L,-1,.32*j),plus(R,.68,.32*j),j?.081:.46,14);hit(t+14,R,.9,[2,0,0])},
    K:t=>many(8,(a,j)=>{facet(t+j,face(C,a,.56),face(C,a+.65,2.08),.34);path(t+j,20,.14,u=>face(C,a+u*1.5,.85+u*1.31))}),
    L:t=>{route(t,[U,L,C,G,B],5,.22);many(6,(a,j)=>facet(t+j*2,plus(U,.58*j,0),plus(A,.57*j,1.6-.23*j),.36))},
    M:t=>{burst(t,G,1.27);both(s=>fissure(t+3,G,[s*3.4,.09,s*1.5],1.35))},
    N:t=>{slide(t,A,B);many(10,(a,j)=>{const p=mix(A,B,j/9);facet(t+2*j,p,plus(p,.42,.71+random()*1.27),.4)})},
    O:t=>{many(9,a=>line(t,face(C,a,2.72),C,.24,16,4));hit(t+17,C,.95)},
    P:t=>both(s=>many(4,(a,j)=>rock(t+3*j,[s*(2.45-j*.49),.07,-.44],[s*.54,3.87-.78*j,j*.2],.54))),
    Q:t=>{roar(t,R,L,.75);many(6,(a,j)=>rock(t+j*2,[2.8-j,1.87,.1],[-1.28,1.81,.16],.35))},
    R:t=>both(s=>many(3,(a,j)=>{const p=[(1.3+.64*j)*s,.1,0];rock(t+j,p,[-s*.81,1.63,.37],.37);arc(t+9+j,p,H,.7*s,.72,1,.1)})),
    S:t=>many(9,(a,j)=>{const p=ring(G,a,1.95);line(t+j,plus(p,.8,5.9),p,.17,14);hit(t+14+j,p,.39)}),
    T:t=>both(s=>{facet(t,plus(C,3*s,0),C,1.05);line(t,plus(C,3.45*s,0),C,.23)}),
    U:t=>many(26,(a,j)=>solid(t+random()*7,G,[cos(a)*4,4+random()*4,sin(a)*4],.1+.2*random(),0,39)),
    V:t=>both(s=>{route(t,[G,C,[3.5*s,4,0]],8,.3);ride(t+6,[3*s,3.3,.15],.53)}),
    W:t=>many(11,(a,j)=>{const p=face(G,.28+.26*j,3.85);facet(t+j,G,p,.27);line(t+j,G,p,.077,17)}),
    X:t=>{line(t,U,B,.39,15);line(t+4,V,A,.39,15);hit(t+10,C,.7)},
    Y:t=>{line(t,G,C,.49,9);many(5,(a,j)=>line(t+9,C,plus(H,1.42*(j-2),0),.16,12))},
    Z:t=>{zap(t,U,G,1.38);zap(t+4,G,V,1.24);zap(t+7,V,L,1.06)},
    a:t=>both(s=>spiral(t,G,H,1.81,.21,1.43,28,.2,0,s*PI/2)),
    b:t=>{facet(t,G,C,.93);facet(t,H,C,.93);route(t,[G,R,H,L,G],5,.14)},
    c:t=>eddy(t,G,3.28,1.73,-1),
    d:t=>many(32,(a,j)=>{const p=ring(H,a,2.47*random());facet(t+j*.51,p,plus(p,-.47,-1.62*random()-.64),.22,23);puff(t+j*.48,p,[-1.2,-2.62,.01],.067)}),
    e:t=>many(8,a=>zap(t+random()*9,C,face(C,a,2.63),1.11)),
    f:t=>{line(t,[-4,1.03,0],[4,1.03,0],.26,16);both(s=>line(t+3,[4*s,1.21,0],[0,1.24,0],.07,10))},
    g:t=>{hit(t,C,1.6);many(10,a=>facet(t,face(C,a,.46),face(C,a,2.11),.33,26))},
    h:t=>both(s=>{const p=plus(C,0,0,1.2*s);many(4,(a,j)=>{const v=face(p,a+PI/4,1.77);line(t+2*j,v,face(p,a+3*PI/4,1.77),.154,9);if(s<0)line(t+4,v,plus(v,0,0,2.4),.14,12)})}),
    i:t=>many(6,(a,j)=>{const p=ring(G,a,1.83);rock(t+j,p,[0,3.21,0],.44);line(t+j,p,plus(p,0,3.91),.067,11)}),
    j:t=>route(t,[A,H,B,L,V],6,.19),
    k:t=>both(s=>path(t,26,.21,u=>face(C,u*tau,1.48+u*.44,2.82*s*(.5-u)))),
    l:t=>{circle(t,C,1.94,PI/2,19,.17);many(13,a=>line(t+5,face(C,a,1.94),face(C,a+.62,.84),.13,11,4))},
    m:t=>{route(t,[B,C,U,L,R],6,.31);facet(t+9,C,U,.41)},
    n:t=>both(s=>path(t,26,.15,u=>plus(mix(L,R,u),0,s*sin(u*tau)*1.46,s*cos(u*tau)))),
    o:t=>{many(9,a=>line(t,ring(G,a,2.24),H,.109,17));spiral(t,G,H,2.24,.11,-1,22,.12)},
    p:t=>{roar(t,L,R,1.15);facet(t,L,R,.69,27)},
    q:t=>{spiral(t,H,G,.5,2.1,-1.65,23,.18);dust(t+21,G,[0,1.32,0],1.91,31)},
    r:t=>route(t,[A,U,V,B,A],5,.095),
    s:t=>{many(8,a=>line(t,ring(H,a,2.88),C,.14,16));puff(t+15,C,[0,0,0],1.62,2,25)},
    t:t=>many(7,(a,j)=>{const p=plus(A,.67*j,.53*j);line(t+j*2,p,plus(p,.69,0),.19,7);facet(t+j*2,p,plus(p,.31,.81),.34)}),
    u:t=>many(22,(a,j)=>{const p=face(C,a,.38+1.23*random());facet(t+random()*5,p,plus(p,.91*cos(a),sin(a),.73),.31,26);puff(t+j*.14,p,[3*cos(a),4*sin(a),2],.07)}),
    v:t=>{roar(t,H,G,1.07);facet(t,H,G,.87,25)},
    w:t=>many(7,(a,j)=>arc(t+j,L,B,random()*.79,1.14+random()*1.23,sin(a),.17,19,4)),
    x:t=>{slide(t,A,B);many(8,(a,j)=>fissure(t+2*j,mix(A,B,j/7),plus(mix(A,B,j/7),.76,0,2.12*(j%2?1:-1)),.9))},
    y:t=>{hit(t,H,1.02);many(8,a=>facet(t,H,ring(H,a,1.71,-.51),.21,27))},
    z:t=>{hit(t,G,1.26);spiral(t,G,G,.28,3.47,1.51,19,.19)}
  }
  for(const cue of script.split(' '))fire[cue[0]](Number(cue.slice(1)))
}
