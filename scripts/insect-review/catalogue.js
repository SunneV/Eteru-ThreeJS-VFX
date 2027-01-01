export const collection=[
  ['Pszczoły i trzmiele',['Pszczoła miodna','honeybee'],['Trzmiel ziemny'],['Murarka ogrodowa'],['Zadrzechnia fioletowa']],
  ['Chrząszcze',['Biedronka siedmiokropka','ladybird'],['Kruszczyca złotawka'],['Jelonek rogacz'],['Rohatyniec nosorożec']],
  ['Szerszenie i osy',['Szerszeń europejski','hornet'],['Szerszeń azjatycki'],['Osa dachowa'],['Klecanka']],
  ['Pozostali lotnicy',['Husarz władca'],['Świtezianka'],['Świetlik'],['Złotook']]
]

export const pages={
  honeybee:{
    label:'Pszczoła',
    latin:'Apis mellifera',mass:'Ładunek pyłku',
    story:'Pszczoła ugina chaber, zgarnia pyłek do koszyczków na tylnych nogach i wybija się w powietrze. Popatrz, jak kwiat odbija pod jej stopami.',
    phases:[[0,'Rozkwit'],[.72,'Podejście'],[2.48,'Lądowanie'],[2.64,'Chodzenie'],[3.98,'Zbieranie pyłku'],[5.98,'Przed startem'],[6.48,'Wybicie'],[7.42,'Zakręt'],[10.11,'Odlot']],
    motions:[['Start',5.75],['Lądowanie',1.64],['Lot',6.74],['Chodzenie',2.59]],
    moments:[['Dotknięcie',2.21],['Praca nóg',2.66],['Koszyczki',4.21],['Drugi ruch',5.19],['Wybicie',6.24],['Zakręt',7.62]]
  },
  ladybird:{
    label:'Biedronka',
    latin:'Coccinella septempunctata',mass:'Ciężar biedronki',
    story:'Biedronka zatrzymuje się na liściu i unosi obie pokrywy. Spod nich wychodzą złożone skrzydła. Przy wybiciu liść wyrzuca w górę krople rosy.',
    phases:[[0,'Podejście'],[1.48,'Lądowanie'],[1.77,'Składanie skrzydeł'],[3.13,'Chodzenie'],[5.38,'Zatrzymanie'],[5.63,'Pokrywy'],[6.36,'Rozwijanie'],[7.2,'Rozmach'],[7.9,'Wybicie'],[9.02,'Zakręt'],[11.71,'Odlot']],
    motions:[['Start',7.05],['Lądowanie',.61],['Lot',8.16],['Chodzenie',3.12]],
    moments:[['Składanie',1.41],['Kroki',3.51],['Pokrywy',5.52],['Skrzydła',6.28],['Krople',7.79],['Przechył',8.63]]
  },
  hornet:{
    label:'Szerszeń',latin:'Vespa crabro',mass:'Ciężar szerszenia',
    story:'Szerszeń ugina trzcinę, składa skrzydła i idzie po liściu. Po starcie zawraca nad wodę. Tylne nogi znaczą taflę dwiema smugami, a krople opadają w ślad za nim.',
    phases:[[0,'Podejście'],[1.89,'Lądowanie'],[2.226,'Chodzenie'],[3.526,'Rozłożenie skrzydeł'],[3.97,'Wybicie'],[4.62,'Zawrót'],[5.49,'Nurkowanie'],[6.69,'Ślizg'],[7.47,'Wznoszenie'],[8.48,'Zakręt'],[11.29,'Odlot']],
    motions:[['Start',3.43],['Lądowanie',1.06],['Lot',4.21],['Chodzenie',2.19]],
    moments:[['Złożenie',1.92],['Kroki',2.44],['Wybicie',3.83],['Dotyk wody',6.42],['Dwie smugi',7.19],['Wznoszenie',7.41]]
  }
}
