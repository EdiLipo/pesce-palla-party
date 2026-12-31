// PESCE PALLA PARTY — Master Manifest: 8 Pacchetti Tematici & 250 Categorie
// Ogni categoria dichiara prompt accurato, fonte dati aperta e stato di copertura dataset.
(function (root) {
  'use strict';

  const PACK_IDS = Object.freeze({
    ALL: 'TUTTE',
    GENERICO: 'GENERICO',
    CINEMA: 'CINEMA',
    GEOGRAFIA: 'GEOGRAFIA',
    SPORT: 'SPORT',
    ANIMAZIONE: 'ANIMAZIONE',
    CIBO: 'CIBO',
    MUSICA: 'MUSICA',
    NATURA: 'NATURA',
  });

  const DATASET_STATUS = Object.freeze({
    READY: 'READY',
    PENDING_DATASET: 'PENDING_DATASET',
  });

  const PACKS = Object.freeze([
    Object.freeze({
      id: PACK_IDS.GENERICO,
      name: 'Cose in un XXX & Generico',
      shortName: 'Generico & Cose',
      icon: '🧩',
      description: 'Il mega pacchetto generico: cose in un aeroporto, giardino, ospedale, ossa del corpo, malattie e 50 liste precise per rarità.',
      targetCount: 50,
      featured: true,
      script: 'packs/pack_generico.js',
      extraScripts: Object.freeze([]),
      compactPackGlobal: null,
    }),
    Object.freeze({
      id: PACK_IDS.CINEMA,
      name: 'Cinema & Serie TV',
      shortName: 'Cinema & TV',
      icon: '🎬',
      description: 'Film, Oscar, Marvel/DC, Pixar, registi, attori e serie TV.',
      targetCount: 40,
      script: 'packs/pack_cinema.js',
      extraScripts: Object.freeze([]),
      compactPackGlobal: null,
    }),
    Object.freeze({
      id: PACK_IDS.GEOGRAFIA,
      name: 'Geografia & Viaggi',
      shortName: 'Geografia',
      icon: '🌍',
      description: 'Città, stati, capitali, isole, fiumi, monti e monumenti (GeoNames + Wikidata).',
      targetCount: 35,
      script: 'packs/pack_geografia.js',
      extraScripts: Object.freeze(['db_world_cities.js', 'db_geo_slices.js']),
      compactPackGlobal: 'PUFFER_CITY_PACKS',
    }),
    Object.freeze({
      id: PACK_IDS.SPORT,
      name: 'Sport: Calcio, NBA & Altri',
      shortName: 'Sport',
      icon: '⚽',
      description: 'Calcio italiano & mondiale, NBA, Tennis, F1, MotoGP e Olimpiadi.',
      targetCount: 25,
      script: 'packs/pack_sport.js',
      extraScripts: Object.freeze([]),
      compactPackGlobal: null,
    }),
    Object.freeze({
      id: PACK_IDS.ANIMAZIONE,
      name: 'Cartoni, Anime & Videogiochi',
      shortName: 'Anime & Giochi',
      icon: '🎮',
      description: 'Disney, Pokémon, Dragon Ball, One Piece, Naruto, Ghibli, console e videogiochi.',
      targetCount: 25,
      script: 'packs/pack_animazione.js',
      extraScripts: Object.freeze([]),
      compactPackGlobal: null,
    }),
    Object.freeze({
      id: PACK_IDS.CIBO,
      name: 'Cibo, Cucina & Vita Quotidiana',
      shortName: 'Cibo & Vita',
      icon: '🍝',
      description: 'Piatti italiani e dal mondo, pasta, pizze, vini, cocktail e oggetti di tutti i giorni.',
      targetCount: 25,
      script: 'packs/pack_cibo.js',
      extraScripts: Object.freeze([]),
      compactPackGlobal: null,
    }),
    Object.freeze({
      id: PACK_IDS.MUSICA,
      name: 'Musica, Celebrità & Brand',
      shortName: 'Musica & Brand',
      icon: '🎤',
      description: 'Cantanti, band, Sanremo, rap, marche auto, moda, tech, libri e personaggi famosi.',
      targetCount: 25,
      script: 'packs/pack_musica.js',
      extraScripts: Object.freeze([]),
      compactPackGlobal: null,
    }),
    Object.freeze({
      id: PACK_IDS.NATURA,
      name: 'Natura, Animali, Scienza & Mitologia',
      shortName: 'Natura & Scienza',
      icon: '🦁',
      description: 'Animali, dinosauri, piante, tavola periodica, spazio, scienziati e mitologia.',
      targetCount: 25,
      script: 'packs/pack_natura.js',
      extraScripts: Object.freeze([]),
      compactPackGlobal: null,
    }),
  ]);

  function c(id, packId, prompt, icon, dataSource, status, opts) {
    const policy = Object.freeze({
      allowFuzzy: opts && typeof opts.allowFuzzy === 'boolean' ? opts.allowFuzzy : true,
      allowEnglishArticleStrip: opts && typeof opts.allowEnglishArticleStrip === 'boolean' ? opts.allowEnglishArticleStrip : true,
    });
    return Object.freeze({
      id,
      packId,
      prompt,
      icon,
      dataSource,
      status: status || DATASET_STATUS.PENDING_DATASET,
      validationPolicy: policy,
    });
  }

  const R = DATASET_STATUS.READY;
  const P = DATASET_STATUS.PENDING_DATASET;
  const K = PACK_IDS;

  const CATEGORIES = Object.freeze([
    // =========================================================================
    // 0. COSE IN UN XXX & GENERICO — MEGA PACK (50 categorie)
    // =========================================================================
    // A) "Nomina qualcosa che trovi in un XXX" — Ambienti, Luoghi & Contenitori (35)
    c('cose_in_aeroporto', K.GENERICO, 'Nomina qualcosa che trovi in un aeroporto', '🛫', 'ConceptNet / MultiWordNet-IT / ICAO / Wikidata', R),
    c('cose_in_giardino', K.GENERICO, 'Nomina qualcosa che trovi in un giardino', '🌻', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_ospedale', K.GENERICO, 'Nomina qualcosa che trovi in un ospedale', '🏥', 'ConceptNet / SNOMED-IT / Wikidata', R),
    c('cose_in_cucina', K.GENERICO, 'Nomina qualcosa che trovi in una cucina', '🍳', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_bagno', K.GENERICO, 'Nomina qualcosa che trovi in un bagno', '🛁', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_camera_da_letto', K.GENERICO, 'Nomina qualcosa che trovi in una camera da letto', '🛏️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_soggiorno', K.GENERICO, 'Nomina qualcosa che trovi in un soggiorno o salotto', '🛋️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_scuola', K.GENERICO, 'Nomina qualcosa che trovi in una scuola o aula', '🏫', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_ufficio', K.GENERICO, 'Nomina qualcosa che trovi in un ufficio', '💼', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_supermercato', K.GENERICO, 'Nomina qualcosa che trovi in un supermercato', '🛒', 'ConceptNet / OpenFoodFacts / Wikidata', R),
    c('cose_in_palestra', K.GENERICO, 'Nomina qualcosa che trovi in una palestra', '🏋️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_spiaggia', K.GENERICO, 'Nomina qualcosa che trovi in spiaggia o al mare', '🏖️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_hotel', K.GENERICO, 'Nomina qualcosa che trovi in un hotel o albergo', '🏨', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_stazione', K.GENERICO, 'Nomina qualcosa che trovi in una stazione ferroviaria', '🚉', 'ConceptNet / OpenStreetMap / Wikidata', R),
    c('cose_in_aereo', K.GENERICO, 'Nomina qualcosa che trovi a bordo di un aereo', '✈️', 'ConceptNet / ICAO / Wikidata', R),
    c('cose_in_ristorante', K.GENERICO, 'Nomina qualcosa che trovi in un ristorante o pizzeria', '🍽️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_bar_caffetteria', K.GENERICO, 'Nomina qualcosa che trovi in un bar o caffetteria', '☕', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_farmacia', K.GENERICO, 'Nomina qualcosa che trovi in una farmacia', '💊', 'AIFA / ConceptNet / Wikidata', R),
    c('cose_in_biblioteca', K.GENERICO, 'Nomina qualcosa che trovi in una biblioteca', '📚', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_museo', K.GENERICO, 'Nomina qualcosa che trovi in un museo', '🖼️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_cinema_teatro', K.GENERICO, 'Nomina qualcosa che trovi in un cinema o teatro', '🎭', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_chiesa', K.GENERICO, 'Nomina qualcosa che trovi in una chiesa', '⛪', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_garage_officina', K.GENERICO, 'Nomina qualcosa che trovi in un garage o officina meccanica', '🔧', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_campeggio', K.GENERICO, 'Nomina qualcosa che trovi in campeggio', '⛺', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_fattoria', K.GENERICO, 'Nomina qualcosa che trovi in una fattoria', '🚜', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_stadio', K.GENERICO, 'Nomina qualcosa che trovi in uno stadio', '🏟️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_parco_giochi', K.GENERICO, 'Nomina qualcosa che trovi in un parco giochi o luna park', '🎡', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_frigorifero', K.GENERICO, 'Nomina qualcosa che trovi in un frigorifero', '🧊', 'ConceptNet / OpenFoodFacts / Wikidata', R),
    c('cose_in_valigia_zaino', K.GENERICO, 'Nomina qualcosa che metti in valigia o nello zaino', '🧳', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_borsa_tasca', K.GENERICO, 'Nomina qualcosa che tieni in borsa, portafoglio o tasca', '👛', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_dal_dentista', K.GENERICO, 'Nomina qualcosa che trovi nello studio di un dentista', '🦷', 'ConceptNet / SNOMED-IT / Wikidata', R),
    c('cose_dal_parrucchiere', K.GENERICO, 'Nomina qualcosa che trovi dal parrucchiere o barbiere', '💈', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_banca', K.GENERICO, 'Nomina qualcosa che trovi in una banca', '🏦', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_tribunale', K.GENERICO, 'Nomina qualcosa che trovi in un tribunale', '⚖️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),
    c('cose_in_cantiere', K.GENERICO, 'Nomina qualcosa che trovi in un cantiere edile', '🏗️', 'ConceptNet / MultiWordNet-IT / Wikidata', R),

    // B) Enciclopedia, Corpo Umano & Liste Precise al Dettaglio (15)
    c('ossa_corpo_umano', K.GENERICO, 'Nomina un osso del corpo umano', '🦴', 'FMA / Terminologia Anatomica / Wikidata', R),
    c('malattie_patologie', K.GENERICO, 'Nomina una malattia, disturbo o patologia', '🩺', 'ICD-11 / WHO / ISS / Wikidata', R),
    c('muscoli_corpo_umano', K.GENERICO, 'Nomina un muscolo del corpo umano', '💪', 'FMA / Terminologia Anatomica / Wikidata', R),
    c('organi_ghiandole_corpo', K.GENERICO, 'Nomina un organo o ghiandola del corpo umano', '🫀', 'FMA / Terminologia Anatomica / Wikidata', R),
    c('sintomi_malesseri', K.GENERICO, 'Nomina un sintomo medico o malessere fisico', '🤒', 'ICD-11 / SNOMED-IT / Wikidata', R),
    c('fobie_paure', K.GENERICO, 'Nomina una fobia specifica (es. claustrofobia, aracnofobia)', '😱', 'DSM-5 / MultiWordNet-IT / Wikidata', R),
    c('emozioni_sentimenti', K.GENERICO, 'Nomina un\'emozione, sentimento o stato d\'animo', '💭', 'MultiWordNet-IT / Wikidata', R),
    c('parti_automobile', K.GENERICO, 'Nomina una parte o componente di un\'automobile', '🚘', 'ConceptNet / Wikidata', R),
    c('parti_bicicletta', K.GENERICO, 'Nomina una parte o componente di una bicicletta', '🚲', 'ConceptNet / Wikidata', R),
    c('forme_geometriche', K.GENERICO, 'Nomina una forma o solido geometrico', '🔷', 'MultiWordNet-IT / Wikidata', R),
    c('unita_di_misura', K.GENERICO, 'Nomina un\'unità di misura (peso, lunghezza, tempo, energia...)', '📏', 'SI / NIST / Wikidata', R, { allowFuzzy: false }),
    c('materiali_tessuti', K.GENERICO, 'Nomina un materiale, metallo o tessuto', '🧵', 'MultiWordNet-IT / Wikidata', R),
    c('tipi_edifici_abitazioni', K.GENERICO, 'Nomina un tipo di edificio o abitazione', '🏠', 'OpenStreetMap / MultiWordNet-IT / Wikidata', R),
    c('armi_storiche_medievali', K.GENERICO, 'Nomina un\'arma storica, bianca o medievale', '⚔️', 'MultiWordNet-IT / Wikidata', R),
    c('segnali_elementi_strada', K.GENERICO, 'Nomina un segnale stradale o elemento della strada', '🚦', 'Codice della Strada / OpenStreetMap / Wikidata', R),

    // =========================================================================
    // 1. CINEMA & SERIE TV (40 categorie)
    // =========================================================================
    c('attori_registi', K.CINEMA, 'Nomina un attore, attrice o regista famoso', '🎬', 'IMDb / Wikidata', R),
    c('supereroi_film_tv', K.CINEMA, 'Nomina un supereroe, cattivo o personaggio di film/serie TV', '🦸', 'Wikidata', R),
    c('film_oscar_miglior_film', K.CINEMA, 'Nomina un film vincitore dell\'Oscar al Miglior Film', '🏆', 'IMDb / Wikidata', R),
    c('film_marvel_mcu', K.CINEMA, 'Nomina un film del Marvel Cinematic Universe (MCU)', '🛡️', 'IMDb / Wikidata', R),
    c('personaggi_marvel', K.CINEMA, 'Nomina un personaggio dei film o fumetti Marvel', '🕷️', 'Wikidata', R),
    c('personaggi_dc', K.CINEMA, 'Nomina un personaggio DC Comics (Batman, Superman, ecc.)', '🦇', 'Wikidata', R),
    c('film_pixar', K.CINEMA, 'Nomina un film d\'animazione Pixar', '💡', 'IMDb / Wikidata', R),
    c('film_classici_disney', K.CINEMA, 'Nomina un classico d\'animazione Disney', '🏰', 'IMDb / Wikidata', R),
    c('film_italiani_famosi', K.CINEMA, 'Nomina un film italiano famoso', '🇮🇹', 'IMDb / Wikidata', R),
    c('commedie_italiane', K.CINEMA, 'Nomina una commedia italiana famosa', '😂', 'IMDb / Wikidata', R),
    c('attori_italiani', K.CINEMA, 'Nomina un attore o attrice italiana', '🎭', 'IMDb / Wikidata', R),
    c('attori_hollywood', K.CINEMA, 'Nomina un attore o attrice di Hollywood', '🌟', 'IMDb / Wikidata', R),
    c('registi_famosi', K.CINEMA, 'Nomina un regista cinematografico famoso', '🎥', 'IMDb / Wikidata', R),
    c('film_tarantino', K.CINEMA, 'Nomina un film scritto o diretto da Quentin Tarantino', '🕶️', 'IMDb / Wikidata', R),
    c('film_nolan', K.CINEMA, 'Nomina un film diretto da Christopher Nolan', '⏳', 'IMDb / Wikidata', R),
    c('film_spielberg', K.CINEMA, 'Nomina un film diretto da Steven Spielberg', '🦖', 'IMDb / Wikidata', R),
    c('film_scorsese', K.CINEMA, 'Nomina un film diretto da Martin Scorsese', '🎩', 'IMDb / Wikidata', R),
    c('film_horror', K.CINEMA, 'Nomina un film horror famoso', '👻', 'IMDb / Wikidata', R),
    c('film_fantascienza', K.CINEMA, 'Nomina un film di fantascienza', '🚀', 'IMDb / Wikidata', R),
    c('film_fantasy', K.CINEMA, 'Nomina un film fantasy', '🐉', 'IMDb / Wikidata', R),
    c('film_azione', K.CINEMA, 'Nomina un film d\'azione famoso', '💥', 'IMDb / Wikidata', R),
    c('film_animazione_non_disney', K.CINEMA, 'Nomina un film d\'animazione (DreamWorks, Illumination, ecc.)', '🎞️', 'IMDb / Wikidata', R),
    c('film_anni_90', K.CINEMA, 'Nomina un film uscito negli anni \'90', '📼', 'IMDb / Wikidata', R),
    c('film_anni_2000', K.CINEMA, 'Nomina un film uscito negli anni 2000', '💿', 'IMDb / Wikidata', R),
    c('film_anni_2010', K.CINEMA, 'Nomina un film uscito negli anni 2010', '🍿', 'IMDb / Wikidata', R),
    c('saghe_cinematografiche', K.CINEMA, 'Nomina una saga cinematografica famosa', '🎟️', 'IMDb / Wikidata', R),
    c('personaggi_harry_potter', K.CINEMA, 'Nomina un personaggio di Harry Potter', '⚡', 'Wikidata / HP-API', R),
    c('personaggi_star_wars', K.CINEMA, 'Nomina un personaggio di Star Wars', '⚔️', 'Wikidata / SWAPI', R),
    c('personaggi_signore_anelli', K.CINEMA, 'Nomina un personaggio de Il Signore degli Anelli / Lo Hobbit', '💍', 'Wikidata', R),
    c('cattivi_cinema', K.CINEMA, 'Nomina un cattivo (villain) famoso del cinema', '😈', 'Wikidata', R),
    c('serie_tv_netflix', K.CINEMA, 'Nomina una serie TV famosa su Netflix', '📺', 'IMDb / Wikidata', R),
    c('serie_tv_americane', K.CINEMA, 'Nomina una serie TV americana famosa', '🇺🇸', 'IMDb / Wikidata', R),
    c('serie_tv_italiane', K.CINEMA, 'Nomina una serie TV italiana', '🇮🇹', 'IMDb / Wikidata', R),
    c('sitcom_famose', K.CINEMA, 'Nomina una sitcom famosa (Friends, HIMYM, The Office, ecc.)', '🛋️', 'IMDb / Wikidata', R),
    c('personaggi_game_of_thrones', K.CINEMA, 'Nomina un personaggio di Game of Thrones / House of the Dragon', '👑', 'Wikidata', R),
    c('personaggi_breaking_bad', K.CINEMA, 'Nomina un personaggio di Breaking Bad / Better Call Saul', '🧪', 'Wikidata', R),
    c('personaggi_stranger_things', K.CINEMA, 'Nomina un personaggio di Stranger Things', '🔦', 'Wikidata', R),
    c('personaggi_simpson', K.CINEMA, 'Nomina un personaggio de I Simpson', '🍩', 'Wikidata', R),
    c('programmi_tv_italiani', K.CINEMA, 'Nomina un programma TV o reality italiano', '📡', 'Wikidata', R),
    c('vincitori_oscar_attori', K.CINEMA, 'Nomina un attore o attrice che ha vinto almeno un Oscar', '🥇', 'IMDb / Wikidata', R),

    // =========================================================================
    // 2. GEOGRAFIA & VIAGGI (35 categorie)
    // =========================================================================
    c('citta_italiane', K.GEOGRAFIA, 'Nomina una città italiana', '🇮🇹', 'GeoNames IT', R),
    c('stati_mondo', K.GEOGRAFIA, 'Nomina uno stato del mondo', '🌍', 'GeoNames', R),
    c('capitali_mondo', K.GEOGRAFIA, 'Nomina una capitale del mondo', '🏛️', 'GeoNames', R),
    c('monumenti_luoghi', K.GEOGRAFIA, 'Nomina un monumento o luogo famoso nel mondo', '🗼', 'Wikidata', R),
    c('regioni_isole_italia', K.GEOGRAFIA, 'Nomina una regione, isola, lago o monte italiano', '⛰️', 'GeoNames / Wikidata', R),
    c('grandi_citta_mondo', K.GEOGRAFIA, 'Nomina una città fuori dall\'Italia', '✈️', 'GeoNames cities1000', R),
    c('stati_europa', K.GEOGRAFIA, 'Nomina uno stato europeo', '🇪🇺', 'GeoNames', R),
    c('capitali_europa', K.GEOGRAFIA, 'Nomina una capitale europea', '🏰', 'GeoNames', R),
    c('stati_asia', K.GEOGRAFIA, 'Nomina uno stato dell\'Asia', '🏯', 'GeoNames', R),
    c('stati_africa', K.GEOGRAFIA, 'Nomina uno stato dell\'Africa', '🌍', 'GeoNames', R),
    c('stati_america', K.GEOGRAFIA, 'Nomina uno stato delle Americhe (Nord, Centro o Sud)', '🌎', 'GeoNames', R),
    c('stati_usa', K.GEOGRAFIA, 'Nomina uno stato degli Stati Uniti', '🇺🇸', 'GeoNames / Wikidata', R),
    c('citta_usa', K.GEOGRAFIA, 'Nomina una città degli Stati Uniti', '🗽', 'GeoNames US', R),
    c('citta_francia', K.GEOGRAFIA, 'Nomina una città della Francia', '🇫🇷', 'GeoNames FR', R),
    c('citta_spagna', K.GEOGRAFIA, 'Nomina una città della Spagna', '🇪🇸', 'GeoNames ES', R),
    c('citta_germania', K.GEOGRAFIA, 'Nomina una città della Germania', '🇩🇪', 'GeoNames DE', R),
    c('citta_regno_unito', K.GEOGRAFIA, 'Nomina una città del Regno Unito', '🇬🇧', 'GeoNames GB', R),
    c('citta_giappone', K.GEOGRAFIA, 'Nomina una città del Giappone', '🇯🇵', 'GeoNames JP', R),
    c('citta_sudamerica', K.GEOGRAFIA, 'Nomina una città del Sud America', '🌴', 'GeoNames SA', R),
    c('capoluoghi_provincia_italia', K.GEOGRAFIA, 'Nomina un capoluogo di provincia italiano', '📍', 'ISTAT / GeoNames', R),
    c('regioni_italia', K.GEOGRAFIA, 'Nomina una regione italiana', '🗺️', 'ISTAT / Wikidata', R),
    c('isole_italia', K.GEOGRAFIA, 'Nomina un\'isola italiana', '🏝️', 'GeoNames / Wikidata', R),
    c('isole_mondo', K.GEOGRAFIA, 'Nomina un\'isola del mondo', '🌊', 'GeoNames / Wikidata', R),
    c('fiumi_mondo', K.GEOGRAFIA, 'Nomina un fiume famoso del mondo', '🏞️', 'Wikidata / GeoNames', R),
    c('fiumi_italia', K.GEOGRAFIA, 'Nomina un fiume italiano', '💧', 'Wikidata / GeoNames', R),
    c('laghi_mondo', K.GEOGRAFIA, 'Nomina un lago famoso (in Italia o nel mondo)', '🛶', 'Wikidata / GeoNames', R),
    c('montagne_mondo', K.GEOGRAFIA, 'Nomina una montagna o catena montuosa famosa', '🏔️', 'Wikidata / GeoNames', R),
    c('vulcani_mondo', K.GEOGRAFIA, 'Nomina un vulcano famoso', '🌋', 'Wikidata / GeoNames', R),
    c('mari_oceani', K.GEOGRAFIA, 'Nomina un mare, oceano o golfo del mondo', '⚓', 'Wikidata / GeoNames', R),
    c('deserti_mondo', K.GEOGRAFIA, 'Nomina un deserto del mondo', '🏜️', 'Wikidata', R),
    c('monumenti_italia', K.GEOGRAFIA, 'Nomina un monumento o attrazione famosa in Italia', '🏟️', 'Wikidata', R),
    c('musei_mondo', K.GEOGRAFIA, 'Nomina un museo famoso nel mondo', '🖼️', 'Wikidata', R),
    c('valute_mondo', K.GEOGRAFIA, 'Nomina una valuta (moneta) del mondo', '💱', 'ISO 4217 / Wikidata', R),
    c('lingue_mondo', K.GEOGRAFIA, 'Nomina una lingua parlata nel mondo', '🗣️', 'ISO 639 / Wikidata', R),
    c('aeroporti_famosi', K.GEOGRAFIA, 'Nomina un aeroporto famoso nel mondo', '🛫', 'OurAirports / Wikidata', R),

    // =========================================================================
    // 3. SPORT: CALCIO, NBA & ALTRI (25 categorie)
    // =========================================================================
    c('squadre_calcio', K.SPORT, 'Nomina una squadra di calcio (italiana o estera)', '⚽', 'Wikidata / Football', R),
    c('sportivi', K.SPORT, 'Nomina uno sportivo famoso (di qualsiasi sport)', '🏅', 'Wikidata', R),
    c('squadre_serie_a', K.SPORT, 'Nomina una squadra che ha giocato in Serie A italiana', '🇮🇹', 'Wikidata', R),
    c('squadre_premier_league', K.SPORT, 'Nomina una squadra della Premier League inglese', '🦁', 'Wikidata', R),
    c('squadre_liga_spagnola', K.SPORT, 'Nomina una squadra della Liga spagnola', '🇪🇸', 'Wikidata', R),
    c('squadre_champions_league', K.SPORT, 'Nomina una squadra che ha partecipato alla Champions League', '⭐', 'UEFA / Wikidata', R),
    c('nazionali_calcio', K.SPORT, 'Nomina una nazionale di calcio', '🏳️', 'FIFA / Wikidata', R),
    c('calciatori_italiani', K.SPORT, 'Nomina un calciatore italiano (di oggi o del passato)', '👟', 'Wikidata', R),
    c('calciatori_stranieri', K.SPORT, 'Nomina un calciatore straniero famoso', '🌍', 'Wikidata', R),
    c('vincitori_pallone_doro', K.SPORT, 'Nomina un vincitore del Pallone d\'Oro', '🏆', 'Wikidata', R),
    c('allenatori_calcio', K.SPORT, 'Nomina un allenatore di calcio famoso', '📋', 'Wikidata', R),
    c('stadi_calcio', K.SPORT, 'Nomina uno stadio di calcio famoso', '🏟️', 'Wikidata', R),
    c('squadre_nba', K.SPORT, 'Nomina una squadra NBA', '🏀', 'NBA / Wikidata', R),
    c('giocatori_nba', K.SPORT, 'Nomina un giocatore NBA (di oggi o del passato)', '⛹️', 'NBA / Wikidata', R),
    c('vincitori_mvp_nba', K.SPORT, 'Nomina un giocatore che ha vinto l\'MVP NBA', '👑', 'NBA / Wikidata', R),
    c('squadre_basket_italia_europa', K.SPORT, 'Nomina una squadra di basket italiana o di Eurolega', '🏀', 'Wikidata', R),
    c('tennisti_famosi', K.SPORT, 'Nomina un tennista famoso (uomo o donna)', '🎾', 'ATP / WTA / Wikidata', R),
    c('piloti_f1', K.SPORT, 'Nomina un pilota di Formula 1', '🏎️', 'Ergast / Wikidata', R),
    c('scuderie_circuiti_f1', K.SPORT, 'Nomina una scuderia o un circuito di Formula 1', '🏁', 'Ergast / Wikidata', R),
    c('piloti_motogp', K.SPORT, 'Nomina un pilota di MotoGP / Motomondiale', '🏍️', 'Wikidata', R),
    c('sport_olimpici', K.SPORT, 'Nomina uno sport olimpico (estivo o invernale)', '🥇', 'IOC / Wikidata', R),
    c('citta_olimpiche', K.SPORT, 'Nomina una città che ha ospitato le Olimpiadi', '🔥', 'IOC / Wikidata', R),
    c('pugili_mma', K.SPORT, 'Nomina un pugile o lottatore UFC / MMA famoso', '🥊', 'Wikidata', R),
    c('ciclisti_famosi', K.SPORT, 'Nomina un ciclista famoso (Giro, Tour, ecc.)', '🚴', 'Wikidata', R),
    c('nuotatori_atletica', K.SPORT, 'Nomina un atleta famoso di atletica leggera o nuoto', '🏊', 'Wikidata', R),

    // =========================================================================
    // 4. CARTONI, ANIME & VIDEOGIOCHI (25 categorie)
    // =========================================================================
    c('cartoni_disney', K.ANIMAZIONE, 'Nomina un personaggio dei cartoni animati o Disney', '🏰', 'Wikidata', R),
    c('anime_manga', K.ANIMAZIONE, 'Nomina un personaggio di anime o manga', '⚡', 'AniList / Wikidata', R),
    c('videogiochi', K.ANIMAZIONE, 'Nomina un personaggio di un videogioco', '🎮', 'IGDB / Wikidata', R),
    c('pokemon_tutti', K.ANIMAZIONE, 'Nomina un Pokémon (di qualsiasi generazione)', '🔴', 'PokéAPI', R),
    c('pokemon_gen1', K.ANIMAZIONE, 'Nomina un Pokémon della 1ª generazione (Kanto)', '⚡', 'PokéAPI', R),
    c('personaggi_dragon_ball', K.ANIMAZIONE, 'Nomina un personaggio di Dragon Ball', '🐉', 'AniList / Wikidata', R),
    c('personaggi_one_piece', K.ANIMAZIONE, 'Nomina un personaggio di One Piece', '🏴‍☠️', 'AniList / Wikidata', R),
    c('personaggi_naruto', K.ANIMAZIONE, 'Nomina un personaggio di Naruto', '🍥', 'AniList / Wikidata', R),
    c('personaggi_attack_on_titan', K.ANIMAZIONE, 'Nomina un personaggio di Attack on Titan', '⚔️', 'AniList / Wikidata', R),
    c('anime_famosi', K.ANIMAZIONE, 'Nomina un anime o manga famoso', '📺', 'AniList', R),
    c('film_studio_ghibli', K.ANIMAZIONE, 'Nomina un film dello Studio Ghibli', '🍃', 'AniList / Wikidata', R),
    c('principesse_eroine_disney', K.ANIMAZIONE, 'Nomina una principessa o eroina Disney', '👸', 'Wikidata', R),
    c('cattivi_disney', K.ANIMAZIONE, 'Nomina un cattivo (villain) Disney', '🧙', 'Wikidata', R),
    c('cartoni_anni_90_2000', K.ANIMAZIONE, 'Nomina un cartone animato famoso in TV', '📺', 'Wikidata', R),
    c('personaggi_looney_tunes', K.ANIMAZIONE, 'Nomina un personaggio dei Looney Tunes', '🥕', 'Wikidata', R),
    c('personaggi_super_mario', K.ANIMAZIONE, 'Nomina un personaggio dell\'universo Super Mario', '🍄', 'Wikidata', R),
    c('videogiochi_titoli', K.ANIMAZIONE, 'Nomina un videogioco famoso', '🕹️', 'Wikidata / RAWG', R),
    c('videogiochi_nintendo', K.ANIMAZIONE, 'Nomina un videogioco o saga Nintendo', '🎮', 'Wikidata', R),
    c('videogiochi_playstation', K.ANIMAZIONE, 'Nomina un videogioco famoso per PlayStation', '🔵', 'Wikidata', R),
    c('console_videogiochi', K.ANIMAZIONE, 'Nomina una console per videogiochi (fissa o portatile)', '📟', 'Wikidata', R),
    c('campioni_lol', K.ANIMAZIONE, 'Nomina un campione di League of Legends', '⚔️', 'Riot DataDragon', R),
    c('giochi_multiplayer', K.ANIMAZIONE, 'Nomina un videogioco online o multiplayer famoso', '🎯', 'Wikidata', R),
    c('fumetti_italiani', K.ANIMAZIONE, 'Nomina un fumetto o personaggio italiano (Tex, Dylan Dog, Diabolik...)', '💬', 'Wikidata', R),
    c('giochi_da_tavolo', K.ANIMAZIONE, 'Nomina un gioco da tavolo o gioco di carte famoso', '🎲', 'BoardGameGeek / Wikidata', R),
    c('giochi_infanzia', K.ANIMAZIONE, 'Nomina un gioco tradizionale o d\'infanzia', '🪁', 'Wikidata', R),

    // =========================================================================
    // 5. CIBO, CUCINA & VITA QUOTIDIANA (25 categorie)
    // =========================================================================
    c('cibi_italiani', K.CIBO, 'Nomina un piatto tipico o cibo italiano', '🍝', 'Wikidata', R),
    c('frutta_verdura', K.CIBO, 'Nomina un frutto, verdura o ingrediente da cucina', '🍅', 'Wikidata', R),
    c('formati_pasta', K.CIBO, 'Nomina un formato di pasta (penne, fusilli, orecchiette, ecc.)', '🍝', 'Wikidata', R),
    c('pizze_classiche', K.CIBO, 'Nomina una pizza famosa (Margherita, Diavola, Capricciosa, ecc.)', '🍕', 'Wikidata', R),
    c('formaggi_italiani', K.CIBO, 'Nomina un formaggio italiano', '🧀', 'Wikidata', R),
    c('salumi_italiani', K.CIBO, 'Nomina un salume o insaccato italiano', '🥓', 'Wikidata', R),
    c('dolci_italiani', K.CIBO, 'Nomina un dolce o dessert italiano', '🍰', 'Wikidata', R),
    c('frutti_tutti', K.CIBO, 'Nomina un frutto', '🍎', 'Wikidata', R),
    c('verdure_ortaggi', K.CIBO, 'Nomina una verdura o ortaggio', '🥦', 'Wikidata', R),
    c('spezie_erbe', K.CIBO, 'Nomina una spezia o erba aromatica', '🌿', 'Wikidata', R),
    c('cibi_dal_mondo', K.CIBO, 'Nomina un piatto tipico straniero (sushi, tacos, paella, ecc.)', '🌮', 'Wikidata', R),
    c('cocktail_famosi', K.CIBO, 'Nomina un cocktail famoso (Spritz, Mojito, Negroni, ecc.)', '🍹', 'IBA / Wikidata', R),
    c('vini_italiani', K.CIBO, 'Nomina un vino italiano (Chianti, Barolo, Prosecco, ecc.)', '🍷', 'Wikidata', R),
    c('gusti_gelato', K.CIBO, 'Nomina un gusto di gelato', '🍦', 'Wikidata', R),
    c('bevande_analcoliche', K.CIBO, 'Nomina una bevanda analcolica o bibita', '🥤', 'OpenFoodFacts / Wikidata', R),
    c('pesci_frutti_mare_cucina', K.CIBO, 'Nomina un pesce o frutto di mare da cucina', '🦐', 'Wikidata', R),
    c('utensili_cucina', K.CIBO, 'Nomina un utensile o elettrodomestico da cucina', '🍳', 'Wikidata', R),
    c('capi_abbigliamento', K.CIBO, 'Nomina un capo d\'abbigliamento o accessorio', '👕', 'Wikidata', R),
    c('mestieri_professioni', K.CIBO, 'Nomina un mestiere o professione', '👷', 'Wikidata', R),
    c('mezzi_trasporto', K.CIBO, 'Nomina un mezzo di trasporto', '🚆', 'Wikidata', R),
    c('oggetti_casa_mobili', K.CIBO, 'Nomina un mobile o oggetto di casa', '🛋️', 'Wikidata', R),
    c('materie_scolastiche', K.CIBO, 'Nomina una materia scolastica o universitaria', '📚', 'Wikidata', R),
    c('feste_ricorrenze', K.CIBO, 'Nomina una festa o ricorrenza (Natale, Carnevale, ecc.)', '🎉', 'Wikidata', R),
    c('colori_sfumature', K.CIBO, 'Nomina un colore o una sua sfumatura', '🎨', 'Wikidata', R),
    c('strumenti_fai_da_te', K.CIBO, 'Nomina un attrezzo da lavoro o fai-da-te', '🔧', 'Wikidata', R),

    // =========================================================================
    // 6. MUSICA, CELEBRITÀ & BRAND (25 categorie)
    // =========================================================================
    c('cantanti_italiani', K.MUSICA, 'Nomina un cantante o band italiana', '🎤', 'MusicBrainz / Wikidata', R),
    c('brand_marchi', K.MUSICA, 'Nomina un brand, marchio o azienda famosa', '🏷️', 'Wikidata', R),
    c('personaggi_storici', K.MUSICA, 'Nomina un personaggio storico famoso', '📜', 'Wikidata', R),
    c('cantanti_internazionali', K.MUSICA, 'Nomina un cantante pop, rock o R&B internazionale', '🌟', 'MusicBrainz / Wikidata', R),
    c('band_rock_pop', K.MUSICA, 'Nomina una band rock, pop o metal famosa', '🎸', 'MusicBrainz / Wikidata', R),
    c('rapper_italiani', K.MUSICA, 'Nomina un rapper o trapper italiano', '🎧', 'MusicBrainz / Wikidata', R),
    c('rapper_internazionali', K.MUSICA, 'Nomina un rapper internazionale', '🎤', 'MusicBrainz / Wikidata', R),
    c('artisti_sanremo', K.MUSICA, 'Nomina un artista che ha partecipato o vinto Sanremo', '💐', 'Wikidata', R),
    c('dj_produttori', K.MUSICA, 'Nomina un DJ o produttore di musica elettronica famoso', '🎛️', 'MusicBrainz / Wikidata', R),
    c('compositori_classici', K.MUSICA, 'Nomina un compositore di musica classica', '🎻', 'Wikidata', R),
    c('strumenti_musicali', K.MUSICA, 'Nomina uno strumento musicale', '🎺', 'Wikidata', R),
    c('generi_musicali', K.MUSICA, 'Nomina un genere musicale', '🎵', 'Wikidata', R),
    c('marche_auto', K.MUSICA, 'Nomina una marca automobilistica', '🚗', 'Wikidata', R),
    c('marche_moto', K.MUSICA, 'Nomina una marca di moto o scooter', '🏍️', 'Wikidata', R),
    c('brand_moda_lusso', K.MUSICA, 'Nomina un brand di moda, scarpe o lusso', '👟', 'Wikidata', R),
    c('aziende_tech_app', K.MUSICA, 'Nomina un\'azienda tech, social network o app famosa', '📱', 'Wikidata', R),
    c('catene_negozi_fastfood', K.MUSICA, 'Nomina una catena di fast food, negozi o supermercati', '🍔', 'Wikidata', R),
    c('youtuber_streamer_italiani', K.MUSICA, 'Nomina uno YouTuber, streamer o creator italiano famoso', '📹', 'Wikidata', R),
    c('comici_italiani', K.MUSICA, 'Nomina un comico o cabarettista italiano', '😂', 'Wikidata', R),
    c('conduttori_tv_italiani', K.MUSICA, 'Nomina un conduttore o conduttrice TV italiana', '🎙️', 'Wikidata', R),
    c('pittori_scultori', K.MUSICA, 'Nomina un pittore, scultore o architetto famoso', '🖼️', 'Wikidata', R),
    c('scrittori_poeti', K.MUSICA, 'Nomina uno scrittore o poeta famoso (italiano o straniero)', '✍️', 'Wikidata', R),
    c('libri_romanzi_famosi', K.MUSICA, 'Nomina un libro o romanzo famoso', '📖', 'Wikidata / OpenLibrary', R),
    c('marchi_snack_bibite', K.MUSICA, 'Nomina un marchio famoso di snack, caramelle o bibite', '🍫', 'OpenFoodFacts / Wikidata', R),
    c('compagnie_aeree', K.MUSICA, 'Nomina una compagnia aerea del mondo', '✈️', 'OpenFlights / Wikidata', R),

    // =========================================================================
    // 7. NATURA, ANIMALI, SCIENZA & MITOLOGIA (25 categorie)
    // =========================================================================
    c('animali', K.NATURA, 'Nomina un animale', '🦁', 'Wikidata / GBIF', R),
    c('scienziati_scrittori', K.NATURA, 'Nomina uno scienziato, inventore, filosofo o scrittore', '🔬', 'Wikidata', R),
    c('mammiferi', K.NATURA, 'Nomina un mammifero', '🐘', 'Wikidata / GBIF', R),
    c('uccelli', K.NATURA, 'Nomina un uccello', '🦅', 'Wikidata / GBIF', R),
    c('animali_marini', K.NATURA, 'Nomina un animale marino (pesce, cetaceo, mollusco, ecc.)', '🐋', 'Wikidata / GBIF', R),
    c('rettili_anfibi', K.NATURA, 'Nomina un rettile o un anfibio', '🦎', 'Wikidata / GBIF', R),
    c('insetti_aracnidi', K.NATURA, 'Nomina un insetto o aracnide', '🦋', 'Wikidata / GBIF', R),
    c('razze_cani', K.NATURA, 'Nomina una razza di cane', '🐕', 'FCI / Wikidata', R),
    c('razze_gatti', K.NATURA, 'Nomina una razza di gatto', '🐈', 'Wikidata', R),
    c('dinosauri', K.NATURA, 'Nomina un dinosauro o rettile preistorico', '🦕', 'Wikidata', R),
    c('alberi_piante', K.NATURA, 'Nomina un albero o pianta', '🌳', 'Wikidata', R),
    c('fiori', K.NATURA, 'Nomina un fiore', '🌻', 'Wikidata', R),
    c('elementi_chimici', K.NATURA, 'Nomina un elemento della tavola periodica', '⚛️', 'IUPAC / Wikidata', R, { allowFuzzy: false }),
    c('pianeti_stelle_spazio', K.NATURA, 'Nomina un pianeta, luna, stella o costellazione', '🪐', 'IAU / Wikidata', R),
    c('organi_ossa_corpo', K.NATURA, 'Nomina un organo, osso o muscolo del corpo umano', '🦴', 'Wikidata', R),
    c('invenzioni_scoperte', K.NATURA, 'Nomina una grande invenzione della storia', '💡', 'Wikidata', R),
    c('scienziati_inventori', K.NATURA, 'Nomina uno scienziato o inventore famoso', '🧪', 'Wikidata', R),
    c('premi_nobel', K.NATURA, 'Nomina un vincitore del Premio Nobel', '🏅', 'NobelAPI / Wikidata', R),
    c('filosofi', K.NATURA, 'Nomina un filosofo famoso', '🏛️', 'Wikidata', R),
    c('dei_mitologia_greca', K.NATURA, 'Nomina un dio o figura della mitologia greca', '⚡', 'Wikidata', R),
    c('dei_mitologia_romana_norrena', K.NATURA, 'Nomina un dio della mitologia romana, norrena o egizia', '🔨', 'Wikidata', R),
    c('creature_mitologiche', K.NATURA, 'Nomina una creatura mitologica o leggendaria', '🦄', 'Wikidata', R),
    c('pietre_preziose_minerali', K.NATURA, 'Nomina una pietra preziosa, gemma o minerale', '💎', 'Wikidata', R),
    c('fenomeni_meteo', K.NATURA, 'Nomina un fenomeno atmosferico o naturale', '🌩️', 'Wikidata', R),
    c('parchi_nazionali', K.NATURA, 'Nomina un parco nazionale o riserva naturale famosa', '🏞️', 'Wikidata', R),
  ]);

  const PACK_BY_ID = Object.freeze(
    PACKS.reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {})
  );

  const CATEGORY_BY_ID = Object.freeze(
    CATEGORIES.reduce((acc, cat) => {
      acc[cat.id] = cat;
      return acc;
    }, {})
  );

  const ASSET_VERSION = '20261231-v12';

  const manifest = Object.freeze({
    ASSET_VERSION,
    PACK_IDS,
    DATASET_STATUS,
    PACKS,
    PACK_BY_ID,
    CATEGORIES,
    CATEGORY_BY_ID,
    TOTAL_CATEGORIES: CATEGORIES.length,
    READY_CATEGORIES: CATEGORIES.filter(x => x.status === DATASET_STATUS.READY).length,
  });

  if (typeof module === 'object' && module.exports) {
    module.exports = manifest;
  } else {
    root.PUFFER_PACK_MANIFEST = manifest;
  }
})(typeof window !== 'undefined' ? window : globalThis);
