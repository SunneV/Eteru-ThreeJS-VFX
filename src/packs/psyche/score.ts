// Share gesture timing between the renderer and the impact detector.
export function psycheScore(script,tools){
  const {C,G,H,L,R,A,B,both,many,plus,ring,face,mix,path,arc,line,circle,spiral,zap,puff,solid,rock,dust,hit,fissure,burst,roar,eddy,slide,sin,cos,PI,tau,random}=tools
  // Paint a ribbon and two separate bristle marks. Offsets are measured
  // along the brush stroke, so they persist during seeking and in slow-mo.
  function brush(t,dt,w,fn){
    path(t,dt,w,fn,4,32,63)
    both(s=>path(t+1,dt,w*.19,u=>plus(fn(u),w*s*.52,w*s*(.42+.45*sin(u*6)),.03),0,29,53))
  }
  function aura(t,o,radius,radial=0){
    many(3,(a,j)=>brush(t+j*4,19,.17,u=>{
      const angle=tau*u+a,r=radius*(.79+.1*j+.061*sin(7*angle+a)+.024*cos(26*angle))
      return plus(o,r*cos(angle),r*sin(angle)*cos(radial),r*sin(angle)*sin(radial))
    }))
  }
  const raise=(start,origin,tip,width=.41,life=52)=>rock(start,origin,tip.map((value,i)=>value-origin[i]),width,life)
  const field={
    A:t=>{aura(t,C,1.87);many(12,a=>arc(t+4,ring(G,a,.94),ring(H,a,.53),.53*cos(a),0,.41*sin(a),.106,21,4))},
    B:t=>many(14,(a,j)=>{const p=ring(G,a,1.72+.43*random());rock(t+.48*j,p,[.41*cos(a),.86+1.79*random(),.43*sin(a)],.24+.27*random());dust(t+j*.51,p,[0,.4,0],.49,4)}),
    C:t=>both(s=>many(5,(a,j)=>arc(t+j,[3.79*s,1.07+j*.58,0],[.19*s,1.67+j*.3,0],-.21*s,.31,.52,.13,19))),
    D:t=>{many(6,a=>path(t,25,.15,u=>face(C,a+u*5.36,(1-u)*2.59,sin(a)*u)));puff(t+14,C,[0,0,0],1.28,4,31)},
    E:t=>{both(s=>brush(t,18,.21,u=>plus(mix(L,R,u),0,s*1.36*sin(PI*u),.6*sin(PI*u))));aura(t+5,plus(C,0,0,.63),1.01)},
    F:t=>many(9,(a,j)=>brush(t+j,20,.14,u=>plus(H,.67*(j-4)+.22*cos(6*u+a),-4.47*u,sin(a+u)))),
    G:t=>{many(10,a=>arc(t,face(C,a,2.52),C,.4*cos(a),-.25,.71,.18,14,4));hit(t+15,C,.81)},
    H:t=>{brush(t,19,.53,u=>plus(mix(L,R,u),0,.28*sin(u*11),0));hit(t+19,R,.73,[3,0,0])},
    I:t=>many(3,(a,j)=>{puff(t+5*j,C,[0,0,0],1.47+j*.78,4,29);circle(t+4*j,C,.62+.71*j,PI/2,13,.117)}),
    J:t=>{roar(t,G,H,1.02);many(6,a=>raise(t+2,ring(G,a,1.26),ring(H,a,.87,-.71),.24,29))},
    K:t=>many(4,a=>brush(t,27,.119,u=>ring(mix(G,H,u),a+u*7.58,.63+1.79*u))),
    L:t=>brush(t,28,.26,u=>plus(C,2.8*sin(tau*u),1.4*sin(2*tau*u),.98*cos(tau*u))),
    M:t=>many(15,(a,j)=>rock(t+Math.floor(j/5)*3,plus(G,.98*(j%5-2),0),[0,.62+Math.floor(j/5)*1.21,.13*sin(a)],.48,47)),
    N:t=>both(s=>path(t,22,.169,u=>plus(mix(L,R,u),0,s*(.42+.32*cos(u*21))*sin(45*u),s*.32),3,24,90)),
    O:t=>{many(13,(a,j)=>raise(t+j*.63,ring(G,a,.82),ring(C,a,2.12,.7*sin(a)),.3));circle(t+5,C,2.13,.37,23,.115)},
    P:t=>{aura(t,L,.9);roar(t+4,L,[1.34,2.24,0],1.27)},
    Q:t=>{fissure(t,A,B,1.79);both(s=>fissure(t+7,G,[1.61*s,.09,-2.62*s],1.2))},
    R:t=>{many(13,a=>arc(t,C,face(C,a,3.54),.43*sin(a),-.26*cos(a),1.24,.177,19));hit(t,C,1.19)},
    S:t=>{many(7,a=>arc(t,ring(G,a,1.96),H,.9*cos(a),.26,.9*sin(a),.149,24));hit(t+23,H,.78)},
    T:t=>many(6,(a,j)=>circle(t+j*2,plus(C,0,0,-2.96+1.09*j),1.24+.11*j,PI/2,15,.158)),
    U:t=>{many(7,a=>zap(t+random()*5,face(C,a,2.57),C,1.8));hit(t+12,C,.83)},
    V:t=>both(s=>brush(t,23,.41,u=>plus(mix(G,H,u),s*2.35*sin(PI*u),0,.53*cos(tau*u)))),
    W:t=>brush(t,24,.33,u=>face(H,PI+.21+(PI-.42)*u,3.67,.43*sin(PI*u))),
    X:t=>both(s=>brush(t+2*s,17,.29,u=>plus(mix(G,H,u),s*5.41*(.5-u),0,.63*sin(PI*u)))),
    Y:t=>many(7,(a,j)=>arc(t+j,ring(H,a,.94,.87),ring(G,a,1.76),-.7*cos(a),0,.6*sin(a),.19,16,4)),
    Z:t=>{arc(t,R,C,0,-.74,.47,.21,11);aura(t+7,C,.86);arc(t+11,C,R,0,.89,.54,.27,13)},
    a:t=>many(9,a=>path(t,23,.12,u=>ring(G,a,2.47*cos(PI*u/2),3.7*sin(PI*u/2)))),
    b:t=>both(s=>many(5,(a,j)=>rock(t+1.6*j,[2.28*s,.09,0],[s*.21*sin(a),.48+j*.86,.32*cos(a)],.44,49))),
    c:t=>{dust(t,C,[0,.19,0],1.66,35);many(9,(a,j)=>dust(t+.68*j,ring(G,a,1.8),[0,1.81,0],.59,6))},
    d:t=>{both(s=>spiral(t,C,G,2.97,.18,1.74,24,.29,4,s*PI/2));dust(t+19,G,[0,.31,0],1.34,24)},
    e:t=>{zap(t,L,H,1.37);zap(t+7,H,R,1.27);zap(t+14,R,G,1.47)},
    f:t=>many(5,(a,j)=>brush(t+2*j,17,.19,u=>plus(mix(L,R,u),-.48*cos(a),.66*(j-2)+.55*sin(6*u+a),.56*sin(a)))),
    g:t=>burst(t,G,1.35),
    h:t=>many(18,(a,j)=>raise(t+j*.55,G,face(C,a,1.78+.38*random(),random()-.5),.13+.28*random())),
    i:t=>{slide(t,A,B);many(6,(a,j)=>hit(t+3*j,mix(A,B,j/5),.69))},
    j:t=>both(s=>brush(t,26,.29,u=>ring(mix(A,R,u),u*9.46+s*PI/2,1.19,u*1.56))),
    k:t=>both(s=>path(t,23,.234,u=>ring(mix(G,H,u),u*9.36*s,1.63*Math.abs(2*u-1)+.28))),
    l:t=>many(10,a=>brush(t,19,.19,u=>face(C,a+u*1.23,.31+u*1.98,.52*sin(u*PI)))),
    m:t=>{many(5,(a,j)=>{const p=plus(A,.27*j,0,j*.43-.86);raise(t+j,p,plus(L,0,cos(a),sin(a)),.31,26);arc(t+j+6,plus(L,0,cos(a),sin(a)),B,0,1.64,.72*sin(a),.12,18)});hit(t+25,B,1.12)},
    n:t=>brush(t,27,.16,u=>plus(mix(L,R,u),0,1.18*cos(u*7*PI),sin(u*7*PI))),
    o:t=>{aura(t,plus(H,0,-.51),1.42,1.26);puff(t+6,H,[0,0,0],1.64,2,31)},
    p:t=>{hit(t,C,1.57);aura(t,C,2.11)},
    q:t=>{raise(t,G,C,1.02,44);many(3,a=>circle(t,C,1.42,a,17,.123))},
    r:t=>many(6,(a,j)=>arc(t+2*j,ring(C,a,2.8),G,.26,-1.62,.74,.19,20,4)),
    s:t=>{puff(t,C,[0,0,0],1.82,2,18);puff(t+8,C,[0,0,0],1.19,4,22);brush(t,21,.14,u=>plus(mix(L,R,u),0,1.85*sin(u*22)*Math.exp(-65*(u-.5)**2),0))},
    t:t=>both(s=>brush(t,26,.175,u=>plus(mix(G,H,u),1.52*sin(PI*3*u+s*.5),0,s*cos(u*8)))),
    u:t=>{zap(t,H,G,2.36);both(s=>brush(t+6,18,.16,u=>plus(mix(G,H,u),s*.57*sin(u*PI)+.17*cos(26*u),0)))},
    v:t=>many(16,(a,j)=>solid(t+.75*j,ring(H,a,2.11),[-1.42,random()-2,.21],.21+.19*random(),0,44)),
    w:t=>{roar(t,H,G,1.26);aura(t+14,G,2.43,PI/2)},
    x:t=>both(s=>{arc(t,[s*3.1,.07,0],C,-.81*s,.29,.12,.17);zap(t+7,C,[s*2.96,4.52,0],1.47)}),
    y:t=>many(14,a=>arc(t+random()*6,C,ring(H,a,2.55),-.38,1.11,.42,.086,23)),
    z:t=>{many(9,a=>zap(t+random()*5,ring(G,a,1.87),C,1.12));puff(t+9,C,[0,0,0],1.76,2,21)}
  }
  for(const cue of script.split(' '))field[cue[0]](Number(cue.slice(1)))
}
