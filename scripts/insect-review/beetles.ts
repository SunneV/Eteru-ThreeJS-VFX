export const pages={
  rosechafer:{
    label:'Kruszczyca',latin:'Cetonia aurata',mass:'Ciężar kruszczycy',
    story:'Kruszczyca mija płatki róży. Zobacz, jak spod zamkniętych pokryw wysuwa błoniaste skrzydła. Pierwsze mocne uderzenie podrywa płatki z liścia.',
    phases:[[0,'Podejście'],[1.41,'Lądowanie'],[1.71,'Chowanie skrzydeł'],[2.41,'Chodzenie'],[4.29,'Przystanek'],[4.95,'Boczne szczeliny'],[5.15,'Rozkładanie wachlarzy'],[6.42,'Wybicie'],[7.48,'Zakręt'],[10.49,'Odlot']],
    motions:[['Start',5.51],['Lądowanie',.56],['Lot',6.73],['Chodzenie',2.4]],
    moments:[['Pod pokrywy',1.44],['Kroki',2.85],['Złoty połysk',3.88],['Wachlarze',4.93],['Płatki róży',6.21],['Niski przelot',7.94]]
  },
  stagbeetle:{
    label:'Jelonek',latin:'Lucanus cervus',mass:'Ciężar jelonka',
    story:'Jelonek wbija pazurki w korę dębu, unosi głowę i rozwiera ogromne żuwaczki. Kiedy je zatrzaskuje, ciało kołysze się na nogach. Przy starcie ciężka głowa idzie w górę pierwsza.',
    phases:[[0,'Podejście'],[1.73,'Lądowanie'],[2.14,'Składanie skrzydeł'],[3.26,'Chodzenie'],[5.28,'Uniesienie głowy'],[6.14,'Zatrzaśnięcie'],[6.59,'Pokrywy'],[7.25,'Skrzydła'],[8.83,'Wybicie'],[10.52,'Zakręt'],[13.12,'Odlot']],
    motions:[['Start',7.73],['Lądowanie',.85],['Lot',9.17],['Chodzenie',3.23]],
    moments:[['Pazurki',1.51],['Kroki',3.61],['Poroże',5.22],['Zwarcie',5.92],['Rozpiętość',7.23],['Wznoszenie',8.73]]
  },
  rhinoceros:{
    label:'Rohatyniec',latin:'Oryctes nasicornis',mass:'Ciężar rohatyńca',
    story:'Rohatyniec opuszcza głowę, podważa rogiem odstający kawałek kory i podrzuca go. Przed lotem przysiada na tylnych nogach i rozpędza szerokie skrzydła.',
    phases:[[0,'Podejście'],[1.81,'Lądowanie'],[2.17,'Składanie skrzydeł'],[3.32,'Chodzenie'],[5.52,'Podważenie kory'],[6.12,'Podrzut'],[6.93,'Pokrywy'],[7.71,'Skrzydła'],[9.33,'Wybicie'],[10.78,'Zakręt'],[13.46,'Odlot']],
    motions:[['Start',8.22],['Lądowanie',.94],['Lot',9.61],['Chodzenie',3.31]],
    moments:[['Ugięcie gałęzi',1.66],['Kroki',3.78],['Pod rogiem',5.29],['Odprysk',5.96],['Przysiad',8.84],['Przechył',10.26]]
  },
  firefly:{
    label:'Świetlik',latin:'Photinus pyralis',mass:'Ciężar świetlika',
    story:'Samiec świetlika rozświetla od spodu koniec odwłoka. Blask przesuwa się po żyłkach liścia. W locie świetlik kreśli wznoszący się łuk i ponownie wysyła sygnał.',
    phases:[[0,'Zmierzch'],[1.64,'Lądowanie'],[2.03,'Chowanie skrzydeł'],[2.97,'Chodzenie'],[4.82,'Uniesienie odwłoka'],[5.21,'Błysk'],[5.64,'Pokrywy'],[6.16,'Skrzydła'],[7.41,'Wybicie'],[8.55,'Sygnał w locie'],[10.32,'Powrót nad liść'],[11.9,'Odlot']],
    motions:[['Start',6.41],['Lądowanie',.79],['Lot',7.63],['Chodzenie',2.96]],
    moments:[['Złożenie',1.72],['Kroki',3.43],['Latarenka',4.71],['Rozłożenie',5.88],['Wznoszący łuk',8.19],['Drugi sygnał',11.22]]
  }
}

export const tracks={
  rosechafer:[
    [0,1,0,0,0],[1.37,.82,-.11,.03,.03],[2.12,.756,-.134,.05,.02],
    [3.18,.622,-.06,-.096,.18],[4.19,.695,.012,.08,.096],[4.82,.681,.09,.04,.074],
    [5.3,.787,-.14,.08,.011],[6.36,.887,-.104,.134,.03],[7.28,.879,.136,.041,.111],
    [8.44,.881,-.19,.051,.04],[9.55,.873,.12,.19,.05],[10.49,.871,.131,.126,.05],[11.71,1,0,0,0]
  ],
  stagbeetle:[
    [0,1,0,0,0],[1.69,.872,.018,.14,.12],[2.61,.761,-.124,.068,.011],
    [3.82,.648,-.052,-.057,.23],[4.73,.711,.189,.078,.132],
    [5.43,.689,.292,.123,.082],[6.08,.665,.371,.21,.091],[6.61,.741,.131,.039,.08],
    [7.56,.862,-.11,.11,.08],[8.83,.88,-.062,.116,.18],[9.67,.831,.096,.156,.13],
    [10.81,.889,-.042,.054,.01],[11.44,.943,-.156,-.087,.041],[12.79,.881,.123,.17,.074],[14.34,1,0,0,0]
  ],
  rhinoceros:[
    [0,1,0,0,0],[1.78,.842,-.12,.138,.059],[2.91,.777,-.105,.073,.014],
    [3.99,.667,-.04,.011,.147],[4.89,.716,.112,.069,.112],[5.75,.767,.237,.063,.071],
    [6.28,.915,.164,.164,.05],[7.16,.769,.027,.093,.062],[8.06,.847,-.14,.013,.047],
    [9.28,.877,-.086,.199,.092],[9.92,.913,.137,.227,.09],[10.82,.886,.102,.017,.19],
    [11.77,.84,-.09,.12,.11],[12.54,.87,-.104,.07,.07],[13.17,.88,.133,.149,.061],[14.68,1,0,0,0]
  ],
  firefly:[
    [0,1,0,0,0],[1.61,.84,-.207,.11,.1],[2.71,.791,-.061,.012,.07],
    [3.57,.656,.158,-.047,.113],[4.51,.742,.143,.044,.061],[5.24,.768,.023,.042,.044],
    [5.88,.75,-.162,.166,.11],[6.91,.843,-.104,.082,.091],[7.63,.808,.023,.129,.15],
    [8.48,.813,.086,.146,.11],[9.23,.84,-.053,.06,.08],[10.32,.819,-.102,.081,.05],
    [11.21,.817,.021,.081,.07],[11.92,.897,.162,.13,.093],[13.12,1,0,0,0]
  ]
}
