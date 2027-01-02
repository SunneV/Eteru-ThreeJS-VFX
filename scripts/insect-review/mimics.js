export const pages={
  mantis:{
    title:'Modliszka storczykowa',label:'Modliszka',latin:'Hymenopus coronatus',mass:'Ciężar modliszki',
    focus:{label:'Chwyt',at:6.06},
    story:'Spójrz na cztery różowe płatki. To uda młodej modliszki. Głowa śledzi muszkę, przednie nogi zamykają się wokół niej, a ugięty liść wyrzuca kroplę rosy.',
    phases:[[0,'Na storczyku'],[.76,'Dwa kroki'],[2.68,'Przelot muszki'],[3.26,'Śledzenie'],
      [5.65,'Przyczajenie'],[6.22,'Wyprost'],[6.48,'Chwyt'],[6.63,'Odbicie liścia'],[8.32,'Podciągnięcie'],[11.51,'Wygaszenie']],
    motions:[['Kroki',.71],['Śledzenie',2.55],['Wypad',5.94],['Przyciąganie',7.23]],
    moments:[['Płatki',1.22],['Oczy',3.09],['Kolce',5.71],['Chwyt',6.27],['Kropla',6.58],['Żuwaczki',9.27]]
  },
  leafinsect:{
    title:'Liściec olbrzymi',label:'Liściec',latin:'Pulchriphyllium giganteum',mass:'Ciężar liśćca',
    focus:{label:'Krok',at:5.72},
    story:'Samica kołysze się w rytm liści. Zdradza ją dopiero ruch przedniej nogi. Stopą sprawdza miękką blaszkę, ugina ją i stawia na niej drugą nogę.',
    phases:[[0,'Kamuflaż'],[1.46,'Podmuch'],[2.61,'Marsz po gałązce'],[4.97,'Badanie liścia'],
      [6.62,'Pierwsza stopa'],[7.45,'Druga stopa'],[8.13,'Przeniesienie ciężaru'],[11.34,'Ostatni krok'],[12.18,'Wygaszenie']],
    motions:[['Kołysanie',1.09],['Chodzenie',2.52],['Badanie',4.98],['Przejście',6.18]],
    moments:[['Żyłki',.97],['Plamki',1.96],['Czułki',3.66],['Stopa',5.97],['Ugięcie',6.52],['Krok',9.42]]
  }
}

export const tracks={
  mantis:[
    [0,1,0,0,0],[1.27,.617,-.226,.19,.015],[2.43,.56,.241,.311,.078],
    [3.107,.517,.627,.438,.194],[4.02,.779,.411,.329,.074],[4.876,.82,.313,.32,.113],
    [5.582,.523,.354,.259,.126],[6.109,.637,.369,.202,.156],[6.313,.69,.693,.118,.172],
    [6.464,.584,1.016,.053,.137],[6.618,.676,.923,.011,.12],[6.882,.899,.69,.067,.38],
    [7.417,.691,.403,.193,.138],[8.081,.462,.346,.204,.163],[9.24,.434,.328,.085,.19],
    [10.394,.47,.379,.111,.169],[11.68,.78,.067,.053,.19],[12.4,1,0,0,0]
  ],
  leafinsect:[
    [0,1,0,0,0],[1.16,.644,-.297,.14,.133],[2.208,.576,-.539,.049,.032],
    [3.16,.75,.22,.07,.093],[4.39,.674,.472,.014,.026],[5.16,.584,.79,.016,.024],
    [5.73,.54,.579,-.022,.117],[6.31,.506,.691,-.06,.091],[6.78,.537,.676,-.124,.13],
    [7.57,.601,.644,-.076,.086],[8.69,.713,.344,.016,.034],[9.624,.654,-.061,.137,.03],
    [10.71,.66,-.573,.04,.027],[11.693,.731,-.381,.074,.056],[13,1,0,0,0]
  ]
}
