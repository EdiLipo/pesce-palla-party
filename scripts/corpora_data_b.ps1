# Pesce Palla Party — Corpora + Wikidata builders (Part B: NATURA +7, GEOGRAFIA +3, MUSICA +5, SPORT +3)

function Build-CorporaNatura {
  $out = New-Object System.Collections.Generic.List[object]

  # 1. venti_mondo (geography/winds.json + Wikidata Q1074759)
  $out.Add((Build-HybridCategory `
    -Id 'venti_mondo' -Group 'NATURA' `
    -Prompt 'Nomina un vento (Maestrale, Scirocco, Bora, Tramontana, ecc.)' `
    -Icon '💨' `
    -CorporaPath 'geography/winds.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q1074759 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 6)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Maestrale|Mistral', 'Scirocco', 'Bora', 'Tramontana', 'Libeccio', 'Grecale', 'Ostro|Mezzogiorno',
      'Ponente', 'Levante', 'Favonio|Föhn|Fohn', 'Alisei|Aliseo', 'Monsone', 'Zefiro|Zeffiro',
      'Ghibli', 'Khamsin', 'Harmattan', 'Chinook', 'Santa Ana', 'Sirocco', 'Marin', 'Autan',
      'Etesi|Meltemi', 'Garbino', 'Buran', 'Blizzard', 'Pampero', 'Zonda', 'Simun', 'Calima',
      'Leveche', 'Tramontane', 'Bise', 'Sarmiento', 'Shamal', 'Koshava', 'Vardarac', 'Gregale',
      'Sciroccone', 'Brezza marina|Brezza di mare', 'Brezza di terra', 'Brezza di monte',
      'Brezza di valle', 'Vento catabatico', 'Vento anabatico', 'Corrente a getto|Jet stream',
      'Vento solare', 'Aliseo di nord-est', 'Contraliseo', 'Fremantle Doctor', 'Roaring Forties'
    ) -MaxItems 100))

  # 2. piante_velenose (plants/toxic_plants.json + Wikidata)
  $out.Add((Build-HybridCategory `
    -Id 'piante_velenose' -Group 'NATURA' `
    -Prompt 'Nomina una pianta o bacca velenosa o tossica' `
    -Icon '☠️' `
    -CorporaPath 'plants/toxic_plants.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q16521 .
  { ?item wdt:P366 wd:Q40867 . } UNION { ?item wdt:P2283 wd:Q40867 . }
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 12)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 100
'@ `
    -CoreSeeds @(
      'Oleandro', 'Cicuta|Cicuta maggiore', 'Belladonna|Atropa belladonna', 'Edera|Edera comune',
      'Vischio', 'Agrifoglio', 'Tasso|Albero della morte', 'Stramonio|Erba del diavolo',
      'Mandragora', 'Aconito|Aconito napello', 'Digitale|Digitale purpurea|Foxglove',
      'Ricino|Semi di ricino', 'Mughetto', 'Glicine', 'Stella di Natale|Poinsettia',
      'Dieffenbachia', 'Azalea', 'Rododendro', 'Ortica', 'Panace di Mantegazza',
      'Edera velenosa|Poison ivy', 'Sommacco velenoso', 'Quercia velenosa', 'Colchico',
      'Elleboro', 'Ranuncolo', 'Narciso', 'Tulipano', 'Giacinto', 'Cicas|Cycas', 'Ficus benjamin',
      'Filodendro', 'Sansevieria', 'Pothos', 'Lantana', 'Brugmansia|Tromba degli angeli',
      'Datura', 'Giusquiamo', 'Papavero da oppio', 'Mancinella|Manchineel', 'Ginestra',
      'Maggiociondolo', 'Bosso', 'Sambucus|Sambuco nero', 'Solano nero', 'Dulcamara',
      'Veratro', 'Cicuta acquatica', 'Abrus|Fagiolo corallino', 'Aloe vera', 'Spathiphyllum'
    ) -MaxItems 120))

  # 3. razze_cavalli (animals/horses.json + Wikidata Q1160573)
  $out.Add((Build-HybridCategory `
    -Id 'razze_cavalli' -Group 'NATURA' `
    -Prompt 'Nomina una razza di cavallo (Purosangue, Frisone, Appaloosa, ecc.)' `
    -Icon '🐴' `
    -CorporaPath 'animals/horses.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q1160573 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 10)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Purosangue inglese|Purosangue|Thoroughbred', 'Arabo|Purosangue arabo', 'Frisone|Friesian',
      'Appaloosa', 'Quarter Horse|American Quarter Horse', 'Mustang', 'Andaluso|Pura Raza Española',
      'Lipizzano', 'Haflinger|Avelignese', 'Shetland|Pony Shetland', 'Clydesdale', 'Shire',
      'Percheron', 'Maremmano|Cavallo maremmano', 'Murgese', 'Bardigiano', 'Tolfetano',
      'Akhal-Teke', 'Hannover|Hanoverian', 'Lusitano', 'Paint Horse', 'Morgan', 'Palomino',
      'Pinto', 'Tinker|Gypsy Vanner', 'Cavallo islandese|Islandese', 'Fiordo norvegese|Fjord',
      'Camargue|Cavallo della Camargue', 'Falabella', 'Knabstrupper', 'Trakehner', 'Holsteiner',
      'Oldenburg', 'Sella italiano', 'Sella francese', 'KWPN|Olandese a sangue caldo',
      'Trotter|Standardbred', 'Belgian|Brabante', 'Boulonnais', 'Suffolk Punch', 'Connemara',
      'Welsh Pony', 'Exmoor', 'Dartmoor', 'Paso Fino', 'Criollo', 'Mangalarga', 'Marwari',
      'Przewalski|Cavallo di Przewalski', 'Tarpan', 'Cavallino della Giara', 'Sanfratellano',
      'Salernitano', 'Calabrese', 'Siciliano indigeno', 'Haflinger'
    ) -MaxItems 150))

  # 4. dei_egizi (mythology/egyptian_gods.json + Wikidata Q146083)
  $out.Add((Build-HybridCategory `
    -Id 'dei_egizi' -Group 'NATURA' `
    -Prompt 'Nomina un dio o figura della mitologia egizia' `
    -Icon '𓂀' `
    -CorporaPath 'mythology/egyptian_gods.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q146083 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 10)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Ra', 'Anubi|Anubis', 'Osiride|Osiris', 'Iside|Isis', 'Horus|Horo', 'Seth|Set', 'Thoth|Toth',
      'Bastet|Bast', 'Sekhmet', 'Hathor', 'Ptah', 'Amon|Amun', 'Aton|Aten', 'Sobek', 'Khnum',
      'Nefti|Nephthys', 'Nut', 'Geb', 'Shu', 'Tefnut', 'Maat', 'Anuket', 'Khonsu', 'Apis|Api',
      'Bes', 'Taweret|Tueret', 'Neith', 'Mut', 'Hapi', 'Imhotep', 'Ammit', 'Apep|Apofi|Apophis',
      'Khepri', 'Atum', 'Min', 'Montu', 'Wadjet', 'Nekhbet', 'Seshat', 'Seker|Sokar', 'Serapis',
      'Serqet|Selkis', 'Meretseger', 'Satet|Satis', 'Meshkent', 'Heqet', 'Heh', 'Nun', 'Sopdu',
      'Wepwawet', 'Qetesh', 'Resheph', 'Renenutet', 'Shai', 'Hu', 'Sia'
    ) -MaxItems 140))

  # 5. titani_mostri_greci (mythology/greek_monsters.json + greek_titans.json + Wikidata)
  $out.Add((Build-HybridCategory `
    -Id 'titani_mostri_greci' -Group 'NATURA' `
    -Prompt 'Nomina un mostro o titano della mitologia greca' `
    -Icon '🐉' `
    -CorporaPath 'mythology/greek_monsters.json' `
    -ExtraCorporaPaths @('mythology/greek_titans.json') `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  { ?item wdt:P31 wd:Q45713 . } UNION { ?item wdt:P31 wd:Q2593744 . } UNION { ?item wdt:P31 wd:Q2239243 . ?item wdt:P1080 wd:Q34726 . }
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 12)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Medusa', 'Minotauro', 'Cerbero', 'Idra di Lerna|Idra', 'Ciclope|Polifemo', 'Chimera',
      'Sfinge', 'Sirena|Sirene', 'Arpia|Arpie', 'Centauro|Chirone', 'Pegaso', 'Grifone',
      'Gorgone|Gorgoni', 'Scilla', 'Cariddi', 'Tifone|Typhon', 'Echidna', 'Ortro', 'Gerione',
      'Nemeo|Leone di Nemea', 'Ladone', 'Pitone', 'Talos', 'Empusa', 'Lamia', 'Crono|Kronos',
      'Rea', 'Prometeo', 'Atlante', 'Oceano', 'Teti', 'Iperione', 'Teia', 'Ceo', 'Febe',
      'Crio', 'Giapeto', 'Mnemosine', 'Temi', 'Epimeteo', 'Elio|Helios', 'Selene', 'Eos',
      'Asteria', 'Latona|Leto', 'Astreo', 'Pallante', 'Perse', 'Meti', 'Stige', 'Menoetio',
      'Encelado', 'Ecatonchiri', 'Briareo', 'Procruste', 'Crommion|Scrofa di Crommione'
    ) -MaxItems 120))

  # 6. segni_zodiacali (12 Western + 12 Chinese + Ophiuchus = 25 clean signs; avoid keywords noise)
  $out.Add((Build-HybridCategory `
    -Id 'segni_zodiacali' -Group 'NATURA' `
    -Prompt 'Nomina un segno zodiacale (occidentale o cinese)' `
    -Icon '♈' `
    -CorporaPath '' `
    -Sparql '' `
    -CoreSeeds @(
      'Ariete|Aries', 'Toro|Taurus', 'Gemelli|Gemini', 'Cancro|Cancer', 'Leone|Leo', 'Vergine|Virgo',
      'Bilancia|Libra', 'Scorpione|Scorpio', 'Sagittario|Sagittarius', 'Capricorno|Capricorn',
      'Acquario|Aquarius', 'Pesci|Pisces',
      'Topo|Rat', 'Bue|Bufalo|Ox', 'Tigre|Tiger', 'Coniglio|Rabbit', 'Drago|Dragon',
      'Serpente|Snake', 'Cavallo|Horse', 'Capra|Pecora|Goat', 'Scimmia|Monkey',
      'Gallo|Rooster', 'Cane|Dog', 'Maiale|Cinghiale|Pig', 'Ofiuco|Ophiuchus'
    ) -MaxItems 30))

  # 7. forme_governo (governments/governmentForms.json + Wikidata Q1307214)
  $out.Add((Build-HybridCategory `
    -Id 'forme_governo' -Group 'NATURA' `
    -Prompt 'Nomina una forma di governo o sistema politico' `
    -Icon '🏛️' `
    -CorporaPath 'governments/governmentForms.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q1307214 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 15)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 100
'@ `
    -CoreSeeds @(
      'Democrazia', 'Repubblica', 'Monarchia', 'Monarchia assoluta', 'Monarchia costituzionale',
      'Dittatura', 'Oligarchia', 'Anarchia', 'Teocrazia', 'Aristocrazia', 'Plutocrazia',
      'Meritocrazia', 'Tecnocrazia', 'Tirannide|Tirannia', 'Autocrazia', 'Totalitarismo',
      'Autoritarismo', 'Fascismo', 'Comunismo', 'Socialismo', 'Repubblica parlamentare',
      'Repubblica presidenziale', 'Repubblica semipresidenziale', 'Repubblica federale',
      'Federalismo', 'Feudalesimo', 'Impero', 'Principato', 'Ducato', 'Sultanato', 'Califfato',
      'Emirato', 'Giunta militare', 'Democrazia diretta', 'Democrazia rappresentativa',
      'Burocrazia', 'Cleptocrazia', 'Gerontocrazia', 'Matriarcato', 'Patriarcato', 'Tribalismo',
      'Città-stato', 'Protettorato', 'Colonia', 'Commonwealth', 'Diarchia', 'Triumvirato'
    ) -MaxItems 100))

  return $out
}

function Build-CorporaGeografia {
  $out = New-Object System.Collections.Generic.List[object]

  # 1. elementi_geografici (geography/geographic_features.json + Wikidata)
  $out.Add((Build-HybridCategory `
    -Id 'elementi_geografici' -Group 'GEOGRAFIA' `
    -Prompt 'Nomina un elemento o formazione geografica (fiordo, istmo, atollo, ecc.)' `
    -Icon '🗺️' `
    -CorporaPath 'geography/geographic_features.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P279* wd:Q618123 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 20)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Montagna', 'Collina', 'Pianura', 'Altopiano', 'Valle', 'Canyon|Gola', 'Fiume', 'Lago',
      'Mare', 'Oceano', 'Isola', 'Penisola', 'Arcipelago', 'Atollo', 'Fiordo', 'Istmo', 'Stretto',
      'Golfo', 'Baia', 'Promontorio|Capo', 'Scogliera|Falesia', 'Spiaggia', 'Duna', 'Deserto',
      'Oasi', 'Savana', 'Giungla|Foresta pluviale', 'Tundra', 'Taiga', 'Steppa', 'Prateria',
      'Ghiacciaio', 'Vulcano', 'Cratere', 'Grotta|Caverna', 'Cascata', 'Delta', 'Estuario',
      'Laguna', 'Palude', 'Torbiera', 'Barriera corallina', 'Fossa oceanica', 'Dorsale oceanica',
      'Calotta glaciale', 'Iceberg', 'Passo alpino|Valico', 'Sorgente', 'Torrente', 'Affluente',
      'Meandro', 'Morena', 'Calanco', 'Dolomia', 'Altopiano carsico', 'Geyser', 'Soffione'
    ) -MaxItems 120))

  # 2. modelli_aerei_commerciali (transportation/commercial-aircraft.json + Wikidata Q15056995)
  $out.Add((Build-HybridCategory `
    -Id 'modelli_aerei_commerciali' -Group 'GEOGRAFIA' `
    -Prompt 'Nomina un modello di aereo di linea o jet commerciale' `
    -Icon '✈️' `
    -CorporaPath 'transportation/commercial-aircraft.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q15056995 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 12)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Boeing 737', 'Boeing 747|Jumbo Jet', 'Boeing 777', 'Boeing 787|Dreamliner', 'Boeing 767',
      'Boeing 757', 'Airbus A320', 'Airbus A321', 'Airbus A319', 'Airbus A330', 'Airbus A350',
      'Airbus A380', 'Airbus A340', 'Airbus A220', 'Concorde', 'ATR 72', 'ATR 42',
      'Embraer E190', 'Embraer E195', 'Embraer E175', 'Bombardier CRJ', 'MD-80|McDonnell Douglas MD-80',
      'MD-11', 'DC-10|Douglas DC-10', 'DC-9', 'DC-3', 'Lockheed L-1011 TriStar', 'Tupolev Tu-154',
      'Ilyushin Il-96', 'Sukhoi Superjet 100', 'Fokker 100', 'Fokker 70', 'Dash 8|Q400',
      'Cessna Citation', 'Gulfstream G650', 'Learjet', 'Comac C919', 'Boeing 707', 'Boeing 727'
    ) -MaxItems 150))

  # 3. religioni_credo (religion/religions.json + Wikidata Q9174)
  $out.Add((Build-HybridCategory `
    -Id 'religioni_credo' -Group 'GEOGRAFIA' `
    -Prompt 'Nomina una religione, confessione o tradizione spirituale' `
    -Icon '🕊️' `
    -CorporaPath 'religion/religions.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q9174 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 18)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Cristianesimo', 'Cattolicesimo', 'Islam|Islamismo', 'Ebraismo', 'Induismo', 'Buddismo|Buddhismo',
      'Sikhismo', 'Shintoismo', 'Taoismo', 'Confucianesimo', 'Protestantesimo', 'Ortodossia|Cristianesimo ortodosso',
      'Anglicanesimo', 'Luteranesimo', 'Calvinismo', 'Evangelicalismo', 'Testimoni di Geova',
      'Mormonismo', 'Avventismo', 'Sciismo', 'Sunnismo', 'Sufismo', 'Giainismo', 'Zoroastrismo',
      'Bahá''í|Bahai', 'Rastafarianesimo', 'Animismo', 'Sciamanesimo', 'Panteismo', 'Paganesimo',
      'Wicca', 'Druidismo', 'Voodoo|Vudù', 'Santeria', 'Candomblé', 'Tenrikyo', 'Scientology',
      'Druze', 'Yazidismo', 'Mandeismo', 'Samaritanesimo', 'Copti|Chiesa copta', 'Quaccherismo',
      'Metodismo', 'Battismo', 'Pentecostalismo', 'Zen', 'Theravada', 'Mahayana', 'Vajrayana'
    ) -MaxItems 110))

  return $out
}

function Build-CorporaMusica {
  $out = New-Object System.Collections.Generic.List[object]

  # 1. correnti_artistiche (art/isms.json + Wikidata Q968159)
  $out.Add((Build-HybridCategory `
    -Id 'correnti_artistiche' -Group 'MUSICA' `
    -Prompt 'Nomina un movimento o corrente artistica (Barocco, Cubismo, Pop Art...)' `
    -Icon '🎨' `
    -CorporaPath 'art/isms.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q968159 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 15)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 130
'@ `
    -CoreSeeds @(
      'Rinascimento', 'Barocco', 'Rococò', 'Neoclassicismo', 'Romanticismo', 'Realismo',
      'Impressionismo', 'Post-impressionismo', 'Espressionismo', 'Cubismo', 'Futurismo',
      'Surrealismo', 'Dadaismo|Dada', 'Pop Art', 'Astrattismo', 'Minimalismo', 'Art Nouveau|Liberty',
      'Art Déco|Art Deco', 'Gotico', 'Manierismo', 'Fauvismo', 'Puntinismo', 'Divisionismo',
      'Metafisica|Pittura metafisica', 'Costruttivismo', 'Suprematismo', 'De Stijl', 'Bauhaus',
      'Arte concettuale', 'Arte povera', 'Street art', 'Iperrealismo', 'Op Art', 'Land Art',
      'Macchiaioli', 'Simbolismo', 'Preraffaelliti', 'Naturalismo', 'Umanesimo', 'Romanico',
      'Arte bizantina', 'Arte etrusca', 'Espressionismo astratto', 'Action painting', 'Informale',
      'Transavanguardia', 'Neo-espressionismo', 'Vorticismo', 'Orfismo', 'Precisionismo', 'Kitsch'
    ) -MaxItems 130))

  # 2. coppie_famosissime (humans/famousDuos.json + Italian curated)
  $out.Add((Build-HybridCategory `
    -Id 'coppie_famosissime' -Group 'MUSICA' `
    -Prompt 'Nomina una coppia o duo famoso (reale, artistico o immaginario)' `
    -Icon '🤝' `
    -CorporaPath 'humans/famousDuos.json' `
    -Sparql '' `
    -CoreSeeds @(
      'Romeo e Giulietta', 'Stanlio e Ollio', 'Tom e Jerry', 'Batman e Robin', 'Bonnie e Clyde',
      'Mario e Luigi', 'Gianni e Pinotto', 'Totò e Peppino', 'Bud Spencer e Terence Hill',
      'Ficarra e Picone', 'Ale e Franz', 'Cochi e Renato', 'Raimondo e Sandra|Sandra e Raimondo',
      'Al Bano e Romina', 'Paolo e Francesca', 'Antonio e Cleopatra', 'Tristano e Isotta',
      'Sherlock Holmes e Watson|Holmes e Watson', 'Don Chisciotte e Sancho Panza',
      'Asterix e Obelix', 'Paperino e Paperina', 'Topolino e Minni', 'Cip e Ciop', 'Wil e Coyote|Beep Beep e Coyote',
      'Gatto e la Volpe|Il Gatto e la Volpe', 'Lilli e il Vagabondo', 'Bella e la Bestia',
      'Han Solo e Chewbacca', 'Rick e Morty', 'Bert e Ernie', 'Simon e Garfunkel', 'Daft Punk',
      'Paola e Chiara', 'Benji e Fede', 'Fedez e J-Ax', 'Articolo 31', 'Claudio e Gianni',
      'Lillo e Greg', 'Pio e Amedeo', 'I Soliti Idioti', 'PanPers', 'The Jackal',
      'Fratelli Wright', 'Fratelli Lumière', 'Fratelli Grimm', 'Romolo e Remo', 'Caino e Abele',
      'Adamo ed Eva', 'Davide e Golia', 'Orfeo ed Euridice', 'Dante e Virgilio', 'Dante e Beatrice',
      'Bacco e Arianna', 'Venere e Marte', 'Bonnie e Clyde', 'Bert e Ernie', 'Starsky e Hutch',
      'Mulder e Scully', 'Ross e Rachel', 'Chandler e Monica', 'Phineas e Ferb', 'Shrek e Ciuchino',
      'Woody e Buzz', 'Frodo e Sam', 'Spongebob e Patrick', 'Peppa e George', 'Heidi e Peter',
      'Holly e Benji', 'Goku e Vegeta', 'Naruto e Sasuke', 'Lennon e McCartney', 'Jagger e Richards',
      'Sonny e Cher', 'Outkast', 'Hall e Oates', 'Wham!', 'Eurythmics', 'Pet Shop Boys',
      'Tears for Fears', 'The White Stripes', 'The Black Keys', 'Twenty One Pilots'
    ) -MaxItems 100))

  # 3. linguaggi_programmazione (technology/programming_languages_popular.json + Wikidata Q9143)
  $out.Add((Build-HybridCategory `
    -Id 'linguaggi_programmazione' -Group 'MUSICA' `
    -Prompt 'Nomina un linguaggio di programmazione' `
    -Icon '💻' `
    -CorporaPath 'technology/programming_languages_popular.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q9143 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 15)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 130
'@ `
    -CoreSeeds @(
      'Python', 'JavaScript|JS', 'Java', 'C++|CPP', 'C#', 'TypeScript|TS', 'PHP', 'SQL',
      'Ruby', 'Go|Golang', 'Rust', 'Swift', 'Kotlin', 'Perl', 'Scala', 'Dart', 'Objective-C',
      'Assembly|Assembler', 'COBOL', 'Fortran', 'Pascal', 'Delphi', 'BASIC', 'Visual Basic|VBA',
      'MATLAB', 'R', 'Lua', 'Haskell', 'Erlang', 'Elixir', 'Clojure', 'Lisp', 'Prolog', 'Ada',
      'Bash|Shell', 'PowerShell', 'Groovy', 'Julia', 'Solidity', 'Scratch', 'HTML', 'CSS'
    ) -MaxItems 130))

  # 4. social_network_siti (technology/social_networking_websites.json + Wikidata Q3220391)
  $out.Add((Build-HybridCategory `
    -Id 'social_network_siti' -Group 'MUSICA' `
    -Prompt 'Nomina un social network o piattaforma web famosa' `
    -Icon '🌐' `
    -CorporaPath 'technology/social_networking_websites.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q3220391 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 12)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 140
'@ `
    -CoreSeeds @(
      'Instagram', 'Facebook', 'TikTok', 'YouTube', 'X|Twitter', 'WhatsApp', 'Telegram', 'Snapchat',
      'LinkedIn', 'Pinterest', 'Reddit', 'Discord', 'Twitch', 'Threads', 'Tumblr', 'VK|VKontakte',
      'WeChat', 'Weibo', 'Douyin', 'BeReal', 'Clubhouse', 'Mastodon', 'Bluesky', 'Quora',
      'MySpace', 'Tumblr', 'Flickr', 'Vimeo', 'Dailymotion', 'SoundCloud', 'Spotify', 'Strava',
      'Goodreads', 'Letterboxd', 'Patreon', 'OnlyFans', 'Substack', 'Medium', 'GitHub', 'Stack Overflow',
      'Tinder', 'Bumble', 'Hinge', 'Grindr', 'Badoo', 'Ask.fm', 'Orkut', 'Hi5', 'Netlog', 'Friendster',
      'Google+', 'Google Plus', 'Vine', 'Periscope', 'Yik Yak', 'Amino', 'KakaoTalk', 'Line', 'Signal',
      'Skype', 'Zoom', 'Slack', 'Nextdoor', 'Meetup', 'TripAdvisor', 'Yelp', 'Foursquare', 'DeviantArt',
      'Behance', 'Dribbble', '9GAG', 'Imgur', '4chan', 'Wattpad', 'Archive of Our Own|AO3', 'Kick'
    ) -MaxItems 150))

  # 5. quotidiani_giornali (corporations/newspapers.json + Wikidata Q11032)
  $out.Add((Build-HybridCategory `
    -Id 'quotidiani_giornali' -Group 'MUSICA' `
    -Prompt 'Nomina un quotidiano, giornale o rivista famosa' `
    -Icon '📰' `
    -CorporaPath 'corporations/newspapers.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q11032 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 25)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 140
'@ `
    -CoreSeeds @(
      'Corriere della Sera|Il Corriere', 'La Repubblica|Repubblica', 'La Gazzetta dello Sport|Gazzetta dello Sport',
      'La Stampa', 'Il Sole 24 Ore|Sole 24 Ore', 'Il Fatto Quotidiano|Fatto Quotidiano',
      'Il Giornale', 'Il Messaggero', 'Il Resto del Carlino', 'La Nazione', 'Il Giorno',
      'Il Mattino', 'Libero', 'La Verità', 'Il Tempo', 'Avvenire', 'il manifesto|Il Manifesto',
      'Il Gazzettino', 'Tuttosport', 'Corriere dello Sport', 'L''Espresso', 'Panorama',
      'Internazionale', 'Time', 'The New York Times|New York Times', 'The Washington Post|Washington Post',
      'The Guardian|Guardian', 'The Times', 'Financial Times', 'The Wall Street Journal|Wall Street Journal',
      'Le Monde', 'Le Figaro', 'L''Équipe', 'El País|El Pais', 'Marca', 'AS', 'Der Spiegel',
      'Bild', 'Frankfurter Allgemeine', 'Süddeutsche Zeitung', 'Vogue', 'Rolling Stone',
      'National Geographic', 'The Economist|Economist', 'Forbes', 'Bloomberg', 'Newsweek',
      'USA Today', 'Daily Mail', 'The Sun', 'The Telegraph', 'Asahi Shimbun', 'Haaretz'
    ) -MaxItems 140))

  return $out
}

function Build-CorporaSport {
  $out = New-Object System.Collections.Generic.List[object]

  # 1. squadre_nfl (sports/nfl_teams.json + Wikidata Q17156793)
  $out.Add((Build-HybridCategory `
    -Id 'squadre_nfl' -Group 'SPORT' `
    -Prompt 'Nomina una squadra NFL (football americano)' `
    -Icon '🏈' `
    -CorporaPath 'sports/nfl_teams.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q17156793 .
  ?item wikibase:sitelinks ?sl .
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 40
'@ `
    -CoreSeeds @(
      'Kansas City Chiefs|Chiefs', 'San Francisco 49ers|49ers', 'Dallas Cowboys|Cowboys',
      'New England Patriots|Patriots', 'Green Bay Packers|Packers', 'Pittsburgh Steelers|Steelers',
      'Philadelphia Eagles|Eagles', 'Baltimore Ravens|Ravens', 'Buffalo Bills|Bills',
      'Miami Dolphins|Dolphins', 'Seattle Seahawks|Seahawks', 'Los Angeles Rams|Rams',
      'Denver Broncos|Broncos', 'Las Vegas Raiders|Raiders', 'Chicago Bears|Bears',
      'New York Giants|Giants', 'New York Jets|Jets', 'Minnesota Vikings|Vikings',
      'New Orleans Saints|Saints', 'Tampa Bay Buccaneers|Buccaneers', 'Cincinnati Bengals|Bengals',
      'Cleveland Browns|Browns', 'Detroit Lions|Lions', 'Houston Texans|Texans',
      'Indianapolis Colts|Colts', 'Jacksonville Jaguars|Jaguars', 'Tennessee Titans|Titans',
      'Los Angeles Chargers|Chargers', 'Arizona Cardinals|Cardinals', 'Atlanta Falcons|Falcons',
      'Carolina Panthers|Panthers', 'Washington Commanders|Commanders'
    ) -MaxItems 40))

  # 2. squadre_nhl (sports/nhl_teams.json + Wikidata Q1215884)
  $out.Add((Build-HybridCategory `
    -Id 'squadre_nhl' -Group 'SPORT' `
    -Prompt 'Nomina una squadra NHL (hockey su ghiaccio)' `
    -Icon '🏒' `
    -CorporaPath 'sports/nhl_teams.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q1215884 .
  ?item wikibase:sitelinks ?sl .
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 40
'@ `
    -CoreSeeds @(
      'Montreal Canadiens|Canadiens', 'Toronto Maple Leafs|Maple Leafs', 'Boston Bruins|Bruins',
      'New York Rangers|Rangers', 'Chicago Blackhawks|Blackhawks', 'Detroit Red Wings|Red Wings',
      'Pittsburgh Penguins|Penguins', 'Edmonton Oilers|Oilers', 'Los Angeles Kings|Kings',
      'Vegas Golden Knights|Golden Knights', 'Tampa Bay Lightning|Lightning', 'Colorado Avalanche|Avalanche',
      'Florida Panthers|Panthers', 'Washington Capitals|Capitals', 'Philadelphia Flyers|Flyers',
      'New Jersey Devils|Devils', 'New York Islanders|Islanders', 'Carolina Hurricanes|Hurricanes',
      'Dallas Stars|Stars', 'Vancouver Canucks|Canucks', 'Calgary Flames|Flames',
      'Winnipeg Jets|Jets', 'Ottawa Senators|Senators', 'Buffalo Sabres|Sabres',
      'St. Louis Blues|Blues', 'Nashville Predators|Predators', 'Minnesota Wild|Wild',
      'San Jose Sharks|Sharks', 'Anaheim Ducks|Ducks', 'Columbus Blue Jackets|Blue Jackets',
      'Seattle Kraken|Kraken', 'Utah Hockey Club|Arizona Coyotes'
    ) -MaxItems 40))

  # 3. squadre_mlb (sports/mlb_teams.json + Wikidata Q13406554)
  $out.Add((Build-HybridCategory `
    -Id 'squadre_mlb' -Group 'SPORT' `
    -Prompt 'Nomina una squadra MLB (baseball americano)' `
    -Icon '⚾' `
    -CorporaPath 'sports/mlb_teams.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q13406554 .
  ?item wikibase:sitelinks ?sl .
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 40
'@ `
    -CoreSeeds @(
      'New York Yankees|Yankees', 'Los Angeles Dodgers|Dodgers', 'Boston Red Sox|Red Sox',
      'Chicago Cubs|Cubs', 'San Francisco Giants|Giants', 'St. Louis Cardinals|Cardinals',
      'Houston Astros|Astros', 'Atlanta Braves|Braves', 'Philadelphia Phillies|Phillies',
      'New York Mets|Mets', 'Toronto Blue Jays|Blue Jays', 'Texas Rangers|Rangers',
      'San Diego Padres|Padres', 'Seattle Mariners|Mariners', 'Baltimore Orioles|Orioles',
      'Chicago White Sox|White Sox', 'Detroit Tigers|Tigers', 'Cleveland Guardians|Guardians',
      'Minnesota Twins|Twins', 'Kansas City Royals|Royals', 'Oakland Athletics|Athletics',
      'Los Angeles Angels|Angels', 'Arizona Diamondbacks|Diamondbacks', 'Colorado Rockies|Rockies',
      'Miami Marlins|Marlins', 'Washington Nationals|Nationals', 'Pittsburgh Pirates|Pirates',
      'Cincinnati Reds|Reds', 'Milwaukee Brewers|Brewers', 'Tampa Bay Rays|Rays'
    ) -MaxItems 35))

  return $out
}
