export const pages={
  emperor:{
    label:'Husarz',latin:'Anax imperator',mass:'Ciężar husarza',
    story:'Husarz chwyta źdźbło i obraca głowę za muszkami. W zawisie porusza obiema parami skrzydeł na przemian. Wpada w rój i zamyka kolczaste nogi pod głową.',
    phases:[[0,'Podejście'],[2.05,'Chwyt'],[2.39,'Chodzenie'],[3.72,'Obserwacja'],[4.94,'Wybicie'],[5.86,'Zawis'],[6.39,'Pościg'],[7.42,'Polowanie'],[7.84,'Wznoszenie'],[9.14,'Zakręt'],[11.12,'Odlot']],
    motions:[['Start',4.41],['Lądowanie',1.22],['Lot',5.39],['Chodzenie',2.34]],
    moments:[['Chwyt',1.87],['Kroki',2.48],['Obrót głowy',3.65],['Zawis',5.84],['Rój muszek',7.08],['Przechył',8.39]]
  },
  demoiselle:{
    label:'Świtezianka',latin:'Calopteryx virgo',mass:'Ciężar świtezianki',
    story:'Świtezianka składa granatowe skrzydła nad grzbietem. Przestępuje na turzycy, na chwilę otwiera wachlarz i znów go zamyka. Po wybiciu płynie nad kołyszącym się liściem.',
    phases:[[0,'Podejście'],[1.94,'Lądowanie'],[2.17,'Składanie skrzydeł'],[2.63,'Chodzenie'],[4.46,'Pokaz'],[5.22,'Składanie skrzydeł'],[5.83,'Przygotowanie'],[6.27,'Wybicie'],[7.34,'Ślizg'],[8.26,'Zakręt'],[11.58,'Odlot']],
    motions:[['Start',5.76],['Lądowanie',1.12],['Lot',6.72],['Chodzenie',2.59]],
    moments:[['Złożenie',2.08],['Przestępowanie',3.09],['Wachlarz',4.49],['Odbicie liścia',6.19],['Ślizg',7.21],['Nawrót',8.61]]
  },
  lacewing:{
    label:'Złotook',latin:'Chrysoperla carnea',mass:'Ciężar złotooka',
    story:'Złotook układa skrzydła w daszek i bada liść czułkami. Samica dotyka go końcem odwłoka i wyciąga cienką nitkę. Po jej odlocie na nitce zostaje jasne jajo.',
    phases:[[0,'Podejście'],[2.24,'Lądowanie'],[2.43,'Składanie skrzydeł'],[2.99,'Chodzenie'],[4.74,'Zginanie odwłoka'],[5.48,'Dotknięcie liścia'],[5.68,'Wyciąganie nitki'],[6.53,'Jajo'],[7.7,'Wybicie'],[9.17,'Zakręt'],[11.96,'Odlot']],
    motions:[['Start',7.08],['Lądowanie',1.41],['Lot',8.06],['Chodzenie',2.96]],
    moments:[['Daszek',2.37],['Czułki',3.51],['Odwłok',5.08],['Nitka',5.61],['Jajo',6.38],['Kołysanie',12.23]]
  }
}

export const tracks={
  emperor:[
    [0,1,0,0,0],[1.23,.84,.12,.17,.14],[2.04,.868,.28,.006,.08],
    [2.78,.674,.311,-.13,.124],[3.58,.801,.227,-.271,.296],[4.15,.817,.205,-.29,.17],
    [4.98,.86,.27,.12,0],[5.87,.82,0,.06,.02],[6.62,.86,0,0,.08],
    [7.39,.752,.411,.004,.148],[8.18,.88,0,.13,.06],[9.51,.91,0,.11,.08],
    [10.26,.84,0,.13,.07],[11.52,.93,0,.14,.12],[12.35,1,0,0,0]
  ],
  demoiselle:[
    [0,1,0,0,0],[1.39,.87,0,.13,.11],[2.06,.79,.08,-.09,.15],
    [2.76,.714,.124,-.21,.06],[3.51,.675,-.181,-.32,.08],[4.1,.718,.06,-.16,.11],
    [4.94,.94,.31,-.06,.08],[5.21,.93,.27,-.06,.08],[5.51,.78,.26,0,.06],[6.22,.84,.24,.11,.1],
    [7.53,.856,.008,.262,.12],[8.66,.884,.06,.147,.07],[9.65,.847,0,.249,.08],
    [10.74,.81,0,.18,.04],[11.89,.94,.06,.15,0],[12.9,1,0,0,0]
  ],
  lacewing:[
    [0,1,0,0,0],[1.48,.88,0,.16,.07],[2.31,.825,.154,.142,.11],
    [2.94,.755,-.089,.08,.04],[3.84,.716,.347,-.09,.12],[4.53,.747,.336,.01,.13],
    [5.45,.42,-.97,-.16,.12],[6.31,.39,-1.06,-.07,.15],[6.82,.51,-1.02,.04,.13],
    [7.47,.84,.13,.14,.02],[8.43,.899,.092,.146,.04],[9.67,.877,0,.272,.09],
    [10.81,.86,.11,.04,.03],[11.64,.88,.14,.12,.08],[12.47,.42,-.22,.04,.11],[13.25,1,0,0,0]
  ]
}
