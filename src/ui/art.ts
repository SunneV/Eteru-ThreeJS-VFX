// Vector artwork at a shared 64-unit scale, with no external sprites or paint IDs.
const ink='#442e23', gold='#ffc54b', honey='#c77a25', glow='#fff4a8', white='#fffbee';
const shape=(d,fill,stroke=ink,w=2.65)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const paint=(d,c)=>shape(d,c,'none',0);
const line=(d,c=ink,w=1.65)=>shape(d,'none',c,w);
const oval=(x,y,radiusX,radiusY,fill,{stroke=ink,width=2}={})=>
  '<ellipse cx="'+x+'" cy="'+y+'" rx="'+radiusX+'" ry="'+radiusY+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const dot=(x,y,radius,fill=white)=>oval(x,y,radius,radius,fill,{stroke:'none',width:0});
const group=(tf,s)=>'<g transform="'+tf+'">'+s+'</g>';
const glint=(x,y,scale,fill=gold,stroke=ink)=>group('translate('+x+' '+y+') scale('+scale+')',
  shape('M0-10Q1-2 8 0Q1 2 0 10Q-1 2-8 0Q-1-2 0-10Z',fill,stroke,1.9)+paint('M-3 0L0-6V0Z',white));
const star=(x,y,s)=>group('translate('+x+' '+y+') scale('+s+')',
  shape('M0-16 5-6 16-5 8 3 10 14 0 9-10 14-8 3-16-5-5-6Z',gold)+
  paint('M0-13 0 0-5-5ZM-14-4 0 0-7 3ZM0 0 8 11 0 7Z',glow)+
  paint('M0 0 14-4 7 3ZM0 0 0 7-8 11Z',honey)+
  paint('M-5-4-1-5 0-9 1-3 7-3 0-1-4 4-3-1-8-3Z',white));
const stone=(x,y,s)=>group('translate('+x+' '+y+') scale('+s+')',
  shape('M-11 5-9-3-3-9 5-8 11 0 9 6 1 9-7 8Z','#858890',ink,2.4)+
  paint('M-8-3-3-8 4-7 0-2-5 0Z','#e7dfc9')+paint('M0-2 4-7 10 0 8 5 1 8Z','#59616f')+
  paint('M-9 4-5 1 1 7-6 7Z','#aaa99f'));
const baseIcons={
  book:
    shape('M7 21 25 21 32 27 48 21 57 21 62 49 58 53Q42 51 35 58H29Q23 52 6 53L2 49Z','#136158')+
    shape('M7 20Q24 20 32 26Q42 17 57 20L61 48Q40 46 35 55H29Q22 47 3 48Z','#329284',ink,2)+
    shape('M4 40 10 47H3ZM60 40 54 47H61Z',gold,ink,1.5)+
    shape('M10 19 31 25 54 19 58 44Q42 42 32 51Q21 42 6 44Z','#deb47b',ink,1.9)+
    shape('M11 16Q22 15 32 24Q41 15 53 16L56 40Q41 39 32 48Q23 39 8 40Z','#ffedb9',ink,2.5)+
    paint('M12 17Q21 16 31 25L31 31Q25 23 11 22ZM34 25Q42 18 52 17L53 22Q43 21 34 31Z',white)+
    paint('M27 23 32 26 37 23 35 44 32 47 29 44Z','#dfb57c')+
    line('M32 27V47',ink,1.5)+
    line('M14 26Q20 26 25 30M14 31Q20 31 25 35M14 36 20 37M40 30Q44 27 49 26M40 35Q45 32 50 32M45 37 50 36','#a37445',1.8)+
    shape('M40 40Q43 38 47 38L49 54 44 52 41 57Z','#d55532',ink,1.6)+
    paint('M41 41 43 40 44 50 42 53Z','#ff9f4d')+
    glint(32,15.2,1.24)+glint(17,9,.53,glow)+glint(46,8,.47,glow),
  fire:
    shape('M29 60C32 52 18 51 19 43Q19 40 24 37Q16 38 10 31C14 31 18 29 20 26C11 26 4 22 5 14Q11 20 20 15C24 13 25 8 22 5Q33 6 33 14C41 11 44 6 42 2Q54 7 51 17Q55 17 60 11C61 23 55 29 46 33Q51 33 54 30C54 44 31 42 33 51Q34 56 29 60Z','#ef461b')+
    paint('M12 20Q22 21 29 12L27 19Q40 17 47 9Q47 16 42 20Q53 20 57 16Q55 26 41 30Q27 33 23 38L32 35Q39 35 48 34C41 42 24 41 30 55C20 48 19 43 26 38Q19 38 15 32Q24 32 30 24Q14 26 12 20Z','#ff951d')+
    paint('M26 50C18 40 38 40 44 35Q27 38 27 34C31 29 48 28 51 21Q39 24 43 15Q37 21 23 22Q39 24 21 33Q32 33 22 42Q21 47 26 50Z','#ffdb39')+
    paint('M25 42Q28 39 37 36L29 37Q29 33 39 30L29 32Q30 28 43 24L33 25Q34 23 36 22Q31 23 31 26Q29 29 23 32L28 32Q30 35 25 38L30 38Z','#fff8b3')+
    line('M13 26Q31 28 45 21M19 38Q30 34 41 34Q48 34 52 31','#8c3119',1.85)+
    shape('M8 23Q12 25 22 24Q15 29 8 23ZM36 47Q47 42 50 42Q49 47 36 47Z','#ffba1f',ink,1.55)+
    shape('M12 9 16 4 17 11 14 13ZM9 41 12 39 16 45 11 45ZM40 52 45 50 43 55Z',gold,ink,1.55),
  sliders:[0,1,2].map((n)=>{
    const x=14+n*18,y=[36,20,42][n];
    return group('translate('+x+' 0)',
      shape('M-4 11Q-4 6 0 6T4 11V53Q4 58 0 58T-4 53Z',honey)+
      paint('M-2.7 11Q-2.7 7 1 8L1 55Q-2.7 56-2.7 52Z',gold)+
      line('M-1 12V49',glow,1.65)+
      line('M-3 13H3M-3 51H3','#945522',1.5)+
      group('translate(0 '+y+')',
        shape('M-9-3-6-7H6L9-3V4L5 8H-5L-9 4Z','#a0652a',ink,2.35)+
        shape('M-9-4-6-8H6L9-4V3L5 6H-5L-9 3Z',gold,ink,1.9)+
        paint('M-8-3-5-7H5L7-5-6-3-7 3Z',glow)+
        shape('M-6-2-4-5H4L6-2V1L4 3H-4L-6 1Z','#218378',ink,1.6)+
        paint('M-5-2-3-4H3L5-2 1 0-5 0Z','#68ddbb')+
        line('M-3-2H0',white,1.4)));
  }).join(''),
  palette:
    shape('M46 9C33 1 10 12 5 29C0 46 14 58 27 58Q36 58 37 51Q37 46 33 41Q29 35 36 33C54 34 60 19 46 9Z','#9e5a31')+
    shape('M46 8C32-1 9 11 5 27C0 43 13 54 27 54Q36 54 36 48Q36 45 32 40Q27 32 36 30C55 30 59 16 46 8Z','#dba463',ink,2.4)+
    paint('M7 28Q10 10 34 7Q47 5 50 16Q42 5 26 12Q14 16 7 28Z','#ffe7a4')+
    paint('M8 35Q12 47 26 48L34 47Q34 55 20 51Q10 47 8 35Z','#c27e49')+
    oval(25,41,4,5,'#fff2ce',{width:1.9})+line('M22 40Q23 35 27 38','#9b632f',1.5)+
    ([[13,35,'#527dcc'],[17,23,'#66ad51'],[28,15,'#ffcb36'],[41,18,'#e94d32']] as const).map(([x,y,c])=>
      oval(x,y,5.25,4.95,c,{width:1.8})+dot(x-1.6,y-1.8,1.35)).join('')+
    group('translate(48 32) rotate(23)',
      shape('M-3-2Q-4-15-2-26Q0-31 2-26Q4-15 3-2Z','#a04929',ink,2.3)+
      line('M-1-22V-6','#fcac52',1.65)+
      shape('M-4-3H4L5 8H-5Z','#8a9b9d',ink,2.1)+
      paint('M-3-2H0V7H-4Z','#e9faf0')+line('M-4 1H4M-4 5H4',ink,1.2)+
      shape('M-4 8Q-9 10-7 17Q-5 22-10 26Q11 25 4 8Z','#7d452a',ink,2.35)+
      shape('M-6 14Q-2 17 0 12Q4 16 6 14Q8 25-10 26Q-5 23-6 14Z','#199b97',ink,1.8)+
      paint('M-4 17-1 18Q-1 22-6 24Q-3 21-4 17Z','#7bf3dd')),
  wind:
    shape('M3 28Q10 17 29 19C42 21 43 12 37 12Q33 12 34 17Q25 16 29 9C35 0 52 4 49 17C47 27 35 29 24 26Q11 23 3 28Z','#61c2e0')+
    paint('M6 25Q14 18 29 21Q39 22 41 16Q41 22 33 23Q17 21 6 25ZM30 12Q33 3 44 8Q34 6 30 12Z','#edfdf5')+
    shape('M5 33Q12 25 26 29C38 32 46 29 51 23Q57 16 61 19Q58 20 57 25Q54 38 36 38Q23 37 18 34Q12 32 5 33Z','#5cafd9')+
    paint('M11 31Q18 28 26 31C42 35 49 28 54 23C47 35 34 35 25 33Q16 30 11 31Z','#e8fbff')+
    shape('M18 37Q28 40 36 41C47 42 52 50 46 56C40 62 31 57 32 52Q34 47 39 50Q36 53 40 53Q44 53 42 50Q41 47 32 46Q21 44 18 37Z','#80cbe3',ink,2.35)+
    paint('M23 41Q28 42 34 42Q46 43 46 50Q44 45 34 44Q28 44 23 41Z',white)+
    group('translate(15 49) rotate(30) scale(.8)',
      shape('M-13 5Q-11-8 3-9L14-12Q13 8 0 11Q-10 12-13 5Z','#79ac40',ink,3)+
      paint('M-11 4Q-9-7 11-9Q6-3-11 4Z','#b6dd56')+
      line('M-16 9Q-7 1 2 0L9-6M3-1 1-5',ink,2.2)),
  island:
    shape('M4 42 12 53 22 54 28 60 37 59 42 55 51 53 60 42 57 37 9 36Z','#895634')+
    paint('M9 43 21 47 24 53 13 51ZM27 46 39 46 35 58 29 58 26 52Z','#cf9565')+
    paint('M39 46 57 42 50 52 40 54 35 58Z','#684032')+
    line('M18 45 22 53M27 46 29 57M40 45 36 57M49 45 46 51','#583522',1.7)+
    shape('M4 37 14 32 29 29 46 31 59 36 60 41 52 46 46 45 39 49 29 48 22 46 13 46 4 42Z','#639239',ink,2.5)+
    paint('M6 38 16 33 29 30 46 32 58 37 48 42 31 45 15 42Z','#b7d847')+
    paint('M16 39 29 34 48 36 53 39 38 43 22 42Z','#679239')+
    shape('M21 27 28 27 29 41 21 41Z','#925329',ink,2.4)+
    shape('M25 3 35 18 32 18 39 28 34 27 43 36 32 37 25 35 17 37 8 36 16 27 12 28 19 18 15 18Z','#43804a')+
    paint('M25 5 24 14 19 17ZM23 17 18 24 25 21 23 26 14 28ZM24 27 14 34 24 32Z','#98c64c')+
    paint('M27 10 33 17 30 17 37 26 31 24 40 35 33 36 26 34 30 32 26 25 29 25 25 17 29 17Z','#285c43')+
    line('M17 18 24 16 32 18M15 27 23 23 31 26 35 26',ink,1.8)+
    stone(46,36,.94)+stone(36,41,.55)+
    line('M13 42 11 39M13 42 15 39M52 41 55 38','#43652c',1.8),
  layers:
    [[13,'#287d72','#43bdaa','#90ead3'],[0,'#534580','#9c79d0','#d3c4ff'],[-13,'#286298','#54ade1','#a5edff']].map(([y,side,top,lite],i)=>
      group('translate(0 '+y+')',
        shape('M5 30 32 18 59 30V36L32 48 5 36Z',side)+
        paint('M6 32 31 42V46L6 35Z',top)+
        shape('M5 30 32 17 59 30 32 42Z',top,ink,2.35)+
        paint('M8 30 32 19 49 26 25 37Z',lite)+
        line('M8 30 32 40 56 30',white,1.45)+
        line('M32 43V46M15 36V40M49 36V40',ink,1.5)+
        (i===2?shape('M18 30 32 24 46 30 32 36Z',gold,ink,1.9)+
           paint('M20 30 32 25 32 30Z',glow)+paint('M32 30H43L32 35Z',honey):''))).join('')+
    glint(52,12,.78)+glint(11,7,.53,glow),
  wand:
    group('translate(33 30) rotate(43)',
      shape('M-4-1 4-1 3.5 31 2 36H-2L-4 31Z','#643c9e',ink,2.7)+
      paint('M-2 4H0V30L-2 32Z','#bb8be5')+
      line('M-3 14 3 10M-3 22 3 18M-3 29 3 25',gold,2.2)+
      shape('M-5-3H5V6L0 9-5 6Z',gold,ink,2.1)+
      line('M-2 1V5',glow,2)+
      shape('M-4 30H4V35L0 38-4 35Z',gold,ink,2.2)+dot(-1,32,1.4))+
    group('translate(43 20) rotate(13)',star(0,0,1.13))+
    glint(16,18,.97,'#ba84ef')+glint(46,47,.88,'#9867cb')+glint(32,55,.49)+
    dot(25,7,2.5,honey)+dot(57,36,2.1,honey)
}
const icons:typeof baseIcons & {spark?:string}=baseIcons;
Object.assign(icons,{
  snow:
    Array.from({length:6},(_,i)=>group('rotate('+(i*60)+' 32 32)',
      shape('M29 33V20L19 13 22 9 29 14V6L32 3 35 6V14L42 9 45 13 35 20V33Z','#66bcdd','#304056',2.45)+
      line('M31.3 7V26M22 12 31 18 42 12','#e8feff',2.1))).join('')+
    shape('M32 20 42 26 42 38 32 44 22 38 22 26Z','#9ae3ff','#304056',2.3)+
    shape('M32 25 38 29 38 35 32 39 26 35 26 29Z','#4a8fcb','#304056',1.8)+
    paint('M32 26 37 29 32 32 27 29Z',white),
  bolt:
    shape('M34 4H52L37 25 53 24 15 61 24 36 10 38Z','#f99f1f',ink,3.2)+
    paint('M35 6H49L31 28 45 27 20 54 28 32 14 35Z','#ffe650')+
    paint('M34 8 41 7 28 26 30 20 15 34ZM32 30 38 29 24 46Z','#fffbd1')+
    glint(13,15,.85)+glint(49,48,.75),
  drop:
    shape('M32 3C28 13 11 26 11 39C11 53 22 60 32 60C46 60 53 50 53 39C53 24 37 15 32 3Z','#2475ac',ink,2.95)+
    paint('M31 8C27 20 13 27 13 39C13 47 21 55 31 54C50 52 54 36 31 8Z','#54c1e3')+
    paint('M31 12C26 22 15 29 15 39Q19 27 39 29Z','#8ce4ef')+
    shape('M18 37Q18 32 27 25Q24 31 23 37Q20 42 18 37Z',white,'none')+
    dot(21,44,2.6)+line('M36 55Q44 54 48 46','#a5eeff',2.6)+glint(47,17,.75,'#eefaff'),
  wing:
    [0,1].map(side=>group(side?'translate(64 0) scale(-1 1)':'translate(0 0)',
      shape('M32 36C25 22 17 10 6 9Q1 28 16 35Q6 42 13 53C19 59 28 50 32 36Z','#372654',ink,2.7)+
      paint('M28 34Q14 32 10 15C20 18 24 24 28 34Z','#56dada')+
      paint('M24 33C16 33 9 28 8 22Q15 31 24 33Z','#98fbeb')+
      paint('M28 37Q14 36 14 46Q21 55 28 37Z','#ba93fc')+
      dot(19,43,3,'#554381')+dot(19,43,1.67,glow)+dot(8,13,1.56,white)+
      line('M32 29Q30 19 25 15',ink,2.3)+dot(25,15,2.1,honey))).join('')+
    oval(32,37,2.64,10,gold,{width:2.4})+dot(32,29,3.8,ink)+dot(31.3,28.5,1.5,glow),
  leaf:
    shape('M13 49Q0 24 29 17Q44 14 54 5Q64 37 43 50Q26 61 13 49Z','#548736',ink,3.05)+
    paint('M13 46Q4 27 28 19Q46 15 53 8Q46 31 13 46Z','#a0cf4e')+
    paint('M19 48Q40 35 54 14Q54 36 36 45L33 41Q28 48 19 48Z','#75b243')+
    line('M6 57Q15 45 29 37Q44 27 50 17M21 42Q20 37 23 32M31 35 31 26M30 36Q35 36 42 34M19 43 28 44','#35442b',2.65)+
    line('M16 31Q21 23 32 21','#e3efa0',3)+dot(14,36,1.7,'#e3efa0'),
  sword:
    group('translate(30 34) rotate(45)',
      shape('M0-41 8-29 6 6H-6L-8-29Z','#839aa7',ink,3)+
      paint('M0-38 0 4H-5L-6-29Z','#f3ffff')+paint('M0-37 6-29 0-23Z','#b0d7dc')+
      line('M0-29V3','#577080',1.7)+
      shape('M-3.5 9H3.5V27H-3.5Z','#994322')+line('M-3 15 3 12M-3 20 3 17M-3 25 3 22',gold,1.6)+
      shape('M-5 25H5L6 29 0 34-6 29Z',gold)+
      shape('M-17 1Q-11 6 0 4Q11 6 17 1L16 9 5 11 0 15-5 11-16 9Z',gold)+
      paint('M-14 5-6 6-6 8-14 7ZM14 5 6 6 6 8 14 7Z',glow)+
      shape('M0 2 6 8 0 14-6 8Z','#319a92',ink,2)+paint('M0 4 0 8-4 8Z',white))+
    glint(25,11,.72),
  gem:
    shape('M10 19 23 8 42 9 56 21 57 29 31 57 6 29Z','#65419e',ink,3)+
    paint('M11 20 24 10 41 11 55 22 56 28 8 28Z','#dcacfb')+
    paint('M23 27 32 12 41 27ZM9 28 22 28 31 54Z','#af75e1')+
    paint('M25 29H40L31 54Z','#8e5cda')+paint('M41 27 32 12 49 19ZM18 17 28 13 22 25Z','#fef1ff')+
    line('M8 28H55M32 10 23 28 31 55 41 28 32 10M13 18 23 28M51 18 41 28','#502d67',1.85)+
    glint(47,15,.97,glow)+glint(14,44,.53),
  smoke:
    shape('M8 57Q14 46 28 45Q6 42 9 29Q11 21 19 21Q14 9 29 6Q40 3 44 14Q56 12 57 24Q59 34 47 37Q53 51 35 53Q22 52 8 57Z','#73788a')+
    paint('M13 35Q8 23 23 24Q15 10 30 8Q42 7 42 19Q55 13 55 25Q50 19 45 26Q42 29 43 34Q38 28 32 31Q24 34 27 41Q19 40 13 35Z','#b1b8c5')+
    paint('M22 19Q20 12 28 10Q38 9 39 17Q32 14 30 22Q27 18 22 19ZM14 32Q12 25 21 26Q15 27 14 32Z','#e7e8e1')+
    line('M23 24Q18 22 19 17M44 14Q47 21 39 23M47 37Q41 29 34 35','#554653',2)+
    oval(8,16,4.2,4.2,'#a4a8bc')+oval(54,48,3.4,3.4,'#afb4c3'),
  spark:
    glint(26,34,2.65,gold)+glint(49,15,1.18,'#ffb934')+glint(49,49,.92,'#ff9b43')+
    oval(11,14,3,3,glow)+dot(27,34,4),
  portal:
    group('rotate(19 32 31)',
       oval(32,32,21,29,'#694485',{width:2.8})+
       oval(32,32,17,25,'#b37de7',{width:1.85})+
       oval(32,32,13.2,21,'#2f265d',{stroke:'#fadaff',width:2.8})+
       paint('M25 46Q16 32 30 17Q25 23 30 31Q37 41 41 24Q45 44 30 50Q35 40 28 38Z','#7950c4')+
       line('M37 18Q44 31 34 36M22 31Q21 38 26 42','#b27dff',2.5)+
       dot(33,23,1.8)+dot(38,40,1.4)+dot(30,33,1.6))+
    glint(48,41,1.1)+glint(16,16,.91,glow),
  shield:
    shape('M32 4Q40 11 56 11L54 33Q52 49 32 60Q12 50 10 33L8 11Q21 11 32 4Z','#c2822e',ink,3)+
    paint('M32 6Q39 12 54 13L50 34Q47 45 32 55Q16 47 13 33L10 13Q23 13 32 6Z',gold)+
    shape('M32 11Q40 16 49 17L47 33Q45 43 32 51Q19 43 17 33L15 17Q25 16 32 11Z','#1b7371',ink,2.2)+
    paint('M17 18 32 13V49Q19 39 19 31Z','#45b4b1')+
    paint('M17 18 32 13 47 18 32 19 19 25Z','#95ece0')+
    glint(32,30,1.4)+dot(12,15,1.4)+dot(52,15,1.4),
  heart:
    shape('M32 56Q4 38 4 24C4 7 22 3 32 17C42 3 60 7 60 24Q60 38 32 56Z','#ac2b43',ink,3)+
    paint('M32 49Q6 34 6 23C7 8 23 6 32 21C42 6 55 9 57 23Q54 36 32 49Z','#ea4953')+
    paint('M10 26Q9 11 21 13Q28 14 30 21Q20 15 10 26ZM36 20Q49 3 55 22Q49 15 36 20Z','#ff9382')+
    line('M13 22Q14 17 20 16',white,3.3)+dot(13,28,2.2),
  moon:
    shape('M35 5C2 4-6 51 29 58Q48 62 58 41Q33 49 26 30Q21 16 35 5Z','#e59f2a',ink,3)+
    paint('M30 7C3 11 3 51 32 54Q46 54 54 44Q31 54 21 33Q15 15 30 7Z','#ffdc4c')+
    line('M12 30Q12 18 24 12',glow,3.5)+dot(13,36,2,glow)+
    glint(42,22,1.38,'#a9b5fc')+glint(55,12,.55)+glint(52,33,.52,glow),
  stones:stone(34,23,2.1)+stone(19,41,1.5)+stone(46,45,1.32)+stone(32,53,.71),
  sun:
    Array.from({length:8},(_,i)=>group('rotate('+(i*45)+' 32 32)',
        shape('M32 3 38 16H26Z',gold,ink,2.45))).join('')+
    oval(32,32,18,18,'#ed8c28',{width:2.75})+oval(31,30,15,15,'#ffcf41',{stroke:'none'})+
    line('M20 31Q21 21 31 20',glow,3.5)+dot(21,36,2,glow)
});
export function art(name) {
  const drawing=Object.hasOwn(icons,name)?icons[name]:icons.spark;
  return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 64 64" stroke-linecap="round" stroke-linejoin="round">'+drawing+'</svg>';
}
