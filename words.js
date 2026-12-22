/* How to say every phrase, written for an English speaker.
   kh = the ch in loch.  ey = between "may" and "my".  uy = "ow" with your lips pushed forward.
   eu = "ay" with rounded lips.  ew = "ee" with rounded lips.  aa = a long "ah". Capitals are the stressed part. */
const SAY = {
  'hallo': 'HAH-loh', 'hoi': 'hoy', 'goedemorgen': 'khoo-duh-MOR-khuh', 'goedemiddag': 'khoo-duh-MID-dahkh', 'goedenavond': 'khoo-duh-NAA-font', 'doei': 'DOO-ee', 'tot ziens': 'tot ZEENS', 'dank je wel': 'DAHNK yuh vehl', 'alsjeblieft': 'ahls-yuh-BLEEFT',
  'ja': 'yaa', 'nee': 'nay', 'Ik heet {name}': 'ik HAYT {name}', 'Hoe heet jij?': 'hoo HAYT yey', 'Ik kom uit Ierland': 'ik kom uyt EER-lahnt', 'Waar kom jij vandaan?': 'vaar kom yey fahn-DAAN', 'Ik woon in Amsterdam': 'ik VOHN in ahm-stuhr-DAHM', 'Leuk je te ontmoeten': 'LEUK yuh tuh ont-MOO-tuh',
  'goed': 'khoot', 'acht': 'ahkht', 'huis': 'huyss', 'mijn': 'meyn', 'klein': 'kleyn', 'leuk': 'leuk',
  'sorry': 'SOR-ree', 'Ik begrijp het niet': 'ik buh-KHREYP uht NEET', 'Kun je dat herhalen?': 'kuhn yuh daht hehr-HAA-luh', 'Kun je wat langzamer praten?': 'kuhn yuh vaht LAHNG-zaa-muhr PRAA-tuh', 'Wat betekent dat?': 'vaht buh-TAY-kuhnt daht', 'Spreek je Engels?': 'sprayk yuh EHNG-uhls', 'Ik spreek een beetje Nederlands': 'ik sprayk uhn BAY-tyuh NAY-duhr-lahnts', 'Ik leer Nederlands': 'ik LAYR NAY-duhr-lahnts',
  'nul': 'nuhl', 'één': 'ayn', 'twee': 'tvay', 'drie': 'dree', 'vier': 'feer', 'vijf': 'feyf', 'zes': 'zehss', 'zeven': 'ZAY-fuh', 'negen': 'NAY-khuh', 'tien': 'teen',
  'elf': 'ehlf', 'twaalf': 'tvaalf', 'dertien': 'DEHR-teen', 'veertien': 'FAYR-teen', 'vijftien': 'FEYF-teen', 'zestien': 'ZEHSS-teen', 'zeventien': 'ZAY-fuhn-teen', 'achttien': 'AHKH-teen', 'negentien': 'NAY-khuhn-teen', 'twintig': 'TVIN-tuhkh',
  'ik ben': 'ik BEHN', 'jij bent': 'yey BEHNT', 'hij is': 'hey ISS', 'zij is': 'zey ISS', 'moe': 'moo', 'blij': 'bley', 'Iers': 'eerss', 'Hoe oud ben jij?': 'hoo OWT behn yey', 'Ik ben {age} jaar': 'ik behn {ageSay} YAAR',
  'ik heb': 'ik HEHP', 'jij hebt': 'yey HEHPT', 'hij heeft': 'hey HAYFT', 'zij heeft': 'zey HAYFT', 'Ik heb twee zussen': 'ik hehp tvay ZUHSS-uh', 'Ik heb twee katten': 'ik hehp tvay KAHT-uh', 'Ze heten Albert en Milly': 'zuh HAY-tuh AHL-buhrt ehn MIL-lee', 'Heb jij huisdieren?': 'hehp yey HUYSS-deer-uh', 'Ik heb het druk': 'ik hehp uht DRUHK',
  'mijn familie': 'meyn fah-MEE-lee', 'mijn moeder': 'meyn MOO-duhr', 'mijn vader': 'meyn FAA-duhr', 'mijn zus': 'meyn ZUHSS', 'mijn broer': 'meyn BROOR', 'mijn vriend': 'meyn FREENT', 'mijn vriendin': 'meyn freen-DIN',
  'maandag': 'MAAN-dahkh', 'dinsdag': 'DINSS-dahkh', 'woensdag': 'VOONSS-dahkh', 'donderdag': 'DON-duhr-dahkh', 'vrijdag': 'FREY-dahkh', 'zaterdag': 'ZAA-tuhr-dahkh', 'zondag': 'ZON-dahkh', 'vandaag': 'fahn-DAAKH', 'morgen': 'MOR-khuh', 'het weekend': 'uht VEE-kehnt',
  'de koffie': 'duh KOF-fee', 'de thee': 'duh TAY', 'het water': 'uht VAA-tuhr', 'het bier': 'uht BEER', 'de wijn': 'duh VEYN', 'het brood': 'uht BROHT', 'de kaas': 'duh KAASS', 'Ik drink koffie': 'ik drink KOF-fee', 'Ik eet brood': 'ik ayt BROHT',
  'Mag ik een koffie?': 'mahkh ik uhn KOF-fee', 'met melk': 'meht MEHLK', 'Ik wil graag een thee': 'ik vil KHRAAKH uhn TAY', 'Hoeveel kost het?': 'hoo-FAYL KOST uht', 'Kan ik pinnen?': 'kahn ik PIN-uh', 'Mag ik afrekenen?': 'mahkh ik AHF-ray-kuh-nuh', 'Dat was het': 'daht VAHSS uht',
  'Hoe laat is het?': 'hoo LAAT iss uht', 'Het is drie uur': 'uht iss DREE ewr', 'Het is half vier': 'uht iss hahlf FEER', 'om vijf uur': 'om FEYF ewr', 'nu': 'new', 'straks': 'strahkss',
  'Waar is het station?': 'vaar iss uht staa-SHON', 'de tram': 'duh TREHM', 'de fiets': 'duh FEETSS', 'links': 'linkss', 'rechts': 'rehkhtss', 'rechtdoor': 'rehkht-DOHR', 'Ik ga met de fiets': 'ik KHAA meht duh FEETSS',
  'Heeft u een Bonuskaart?': 'hayft ew uhn BOH-nuhss-kaart', 'Heeft u een tasje nodig?': 'hayft ew uhn TAHSH-uh NOH-duhkh', 'Nee, dank u': 'nay, DAHNK ew', 'Pinnen of contant?': 'PIN-uh of kon-TAHNT', 'Wilt u de bon?': 'vilt ew duh BON', 'twee euro vijftig': 'tvay EU-roh FEYF-tuhkh',
  'Ik vind het leuk': 'ik fint uht LEUK', 'Ik vind het niet leuk': 'ik fint uht NEET leuk', 'lekker': 'LEHK-uhr', 'Dat is lekker': 'daht iss LEHK-uhr', 'Ik hou van kaas': 'ik HOW fahn KAASS', 'Wat vind jij leuk?': 'vaht fint yey LEUK',
  'wat': 'vaht', 'wie': 'vee', 'waar': 'vaar', 'wanneer': 'vah-NAYR', 'hoe': 'hoo', 'waarom': 'vaa-ROM',
  'Het regent': 'uht RAY-khuhnt', 'Het is koud': 'uht iss KOWT', 'Het is warm': 'uht iss VAHR-uhm', 'Het waait': 'uht VAAYT', 'Mooi weer vandaag': 'MOHY vayr fahn-DAAKH', 'Wat een weer!': 'vaht uhn VAYR',
  'Ik werk': 'ik VEHR-uhk', 'Ik werk van negen tot zes': 'ik vehrk fahn NAY-khuh tot ZEHSS', 'Ik ga naar mijn werk': 'ik khaa naar meyn VEHRK', 'Ik ga naar huis': 'ik khaa naar HUYSS', 'Ik kook': 'ik KOHK', 'Ik slaap': 'ik SLAAP'
};
/* Five NGT signs a week, from the Dutch Learning Plan: [dutch, english, how to say it, page number in the Gebarencentrum dictionary] */
const SIGNS = [
  [['eten', 'eat', 'AY-tuh', 1695], ['drinken', 'drink', 'DRINK-uh', 1705], ['slapen', 'sleep', 'SLAA-puh', 2079], ['kat', 'cat', 'kaht', 2144992526], ['huis', 'house', 'huyss', 1596]],
  [['hallo', 'hello', 'HAH-loh', 2144993371], ['dank je wel', 'thank you', 'DAHNK yuh vehl', 1640], ['ja', 'yes', 'yaa', 2189], ['nee', 'no', 'nay', 2223], ['sorry', 'sorry', 'SOR-ree', -1199906307]],
  [['moeder', 'mother', 'MOO-duhr', 1420], ['vader', 'father', 'FAA-duhr', 1419], ['zus', 'sister', 'zuhss', 1427], ['broer', 'brother', 'broor', 1426], ['vriend', 'friend', 'freent', -1907275383]],
  [['koffie', 'coffee', 'KOF-fee', 1708], ['thee', 'tea', 'tay', 1709], ['water', 'water', 'VAA-tuhr', 1706], ['brood', 'bread', 'broht', 661], ['melk', 'milk', 'mehlk', 1707]]
];
const signUrl = id => 'https://ow.gebarencentrum.nl/gloss/' + id;
