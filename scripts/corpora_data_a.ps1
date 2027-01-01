# Pesce Palla Party — Corpora + Wikidata builders (Part A: CIBO +10, GENERICO +8)
# Uses helpers from scripts/pack_helpers.ps1 and scripts/build_corpora_integration.ps1

function Build-CorporaCibo {
  $out = New-Object System.Collections.Generic.List[object]

  # 1. salse_condimenti (foods/condiments.json + Wikidata Q178359)
  $out.Add((Build-HybridCategory `
    -Id 'salse_condimenti' -Group 'CIBO' `
    -Prompt 'Nomina una salsa o un condimento (maionese, ketchup, pesto, ecc.)' `
    -Icon '🥫' `
    -CorporaPath 'foods/condiments.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q178359 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 12)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Maionese|Mayo|Mayonnaise', 'Ketchup', 'Senape|Mostarda gialla|Mustard', 'Pesto|Pesto alla genovese',
      'Salsa di soia|Soy sauce', 'Aceto balsamico|Balsamic vinegar', 'Olio d''oliva|Olio extravergine',
      'Salsa barbecue|Salsa BBQ|BBQ sauce', 'Guacamole', 'Hummus', 'Salsa tartara|Tartar sauce',
      'Salsa rosa|Salsa cocktail', 'Ragù|Salsa bolognese', 'Salsa tonnata', 'Salsa bernese|Béarnaise',
      'Besciamella|Béchamel', 'Salsa olandese|Hollandaise', 'Salsa pesto rosso|Pesto rosso',
      'Tabasco', 'Sriracha', 'Wasabi', 'Salsa Worcestershire|Worcestershire sauce', 'Salsa teriyaki|Teriyaki',
      'Salsa agrodolce|Sweet and sour sauce', 'Salsa aioli|Aioli', 'Tzatziki', 'Salsa tahina|Tahini|Tahina',
      'Salsa harissa|Harissa', 'Chimichurri', 'Salsa pico de gallo|Pico de gallo',
      'Salsa remoulade|Remoulade', 'Salsa al curry|Curry sauce', 'Salsa verde', 'Bagna cauda',
      'Salsa arrabbiata', 'Salsa amatriciana', 'Salsa marinara', 'Salsa alfredo', 'Salsa di ostriche|Oyster sauce',
      'Salsa di pesce|Fish sauce', 'Salsa hoisin|Hoisin sauce', 'Salsa gochujang|Gochujang', 'Miso',
      'Chutney', 'Relish', 'Mostarda di Cremona|Mostarda', 'Glassa di aceto balsamico', 'Tapenade',
      'Salsa ranch|Ranch dressing', 'Salsa Caesar|Caesar dressing', 'Vinaigrette', 'Salsa thousand island',
      'Salsa blue cheese', 'Crema di nocciole', 'Salsa satay|Satay sauce', 'Salsa sambal|Sambal oelek',
      'Salsa mole|Mole', 'Salsa ponzu|Ponzu', 'Salsa yuzu', 'Pesto alla trapanese',
      'Salsa di noci', 'Salmoriglio', 'Gremolata', 'Salsa al pepe verde', 'Salsa bordolese', 'Salsa demi-glace|Demi-glace'
    ) -MaxItems 150))

  # 2. tipi_pane_lievitati (foods/breads_and_pastries.json + Wikidata Q7802)
  $out.Add((Build-HybridCategory `
    -Id 'tipi_pane_lievitati' -Group 'CIBO' `
    -Prompt 'Nomina un tipo di pane, focaccia o prodotto da forno' `
    -Icon '🥖' `
    -CorporaPath 'foods/breads_and_pastries.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q7802 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 12)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Baguette', 'Focaccia', 'Ciabatta', 'Croissant|Cornetto|Brioche', 'Rosetta|Michetta',
      'Pane toscano|Pane sciocco', 'Pane di Altamura', 'Pane carasau', 'Pane pita|Pita', 'Naan',
      'Tortilla', 'Pretzel|Brezel', 'Bagel', 'Schiacciata', 'Piadina|Piadina romagnola', 'Grissini|Grissino',
      'Taralli|Tarallo', 'Friselle|Frisella', 'Pane integrale', 'Pane di segale|Rye bread',
      'Pane ai cereali', 'Pane azzimo|Matzo', 'Pane in cassetta|Pan bauletto', 'Pan brioche',
      'Focaccia genovese', 'Focaccia barese', 'Schiacciata fiorentina', 'Pane guttiau', 'Coppia ferrarese',
      'Pane casereccio', 'Pane cafone', 'Filone', 'Sfilatino', 'Tartaruga', 'Zoccoletto', 'Ciriola',
      'Puccia', 'Tigella|Crescentina', 'Gnocco fritto', 'Pane nan', 'Challah', 'Pumpernickel',
      'Sourdough|Pane a lievitazione naturale', 'Cornbread|Pane di mais', 'Biscuit', 'Scone',
      'Crumpet', 'Muffin inglese|English muffin', 'Pain au chocolat', 'Kouign-amann', 'Churro',
      'Injera', 'Lavash', 'Chapati', 'Roti', 'Paratha', 'Manakish', 'Arepa', 'Dampfnudel',
      'Stollen', 'Panettone', 'Pandoro', 'Colomba pasquale', 'Biscotto savoiardo', 'Fetta biscottata'
    ) -MaxItems 150))

  # 3. panini_sandwich (foods/sandwiches.json + Wikidata Q28803)
  $out.Add((Build-HybridCategory `
    -Id 'panini_sandwich' -Group 'CIBO' `
    -Prompt 'Nomina un panino, toast o sandwich famoso' `
    -Icon '🥪' `
    -CorporaPath 'foods/sandwiches.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q28803 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 8)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Hamburger|Burger', 'Cheeseburger', 'Hot dog', 'Club sandwich', 'Tramezzino', 'Toast',
      'Panino al prosciutto', 'Panino con la mortadella', 'Panino con la porchetta', 'Lampredotto',
      'Pani ca meusa|Panino con la milza', 'Croque-monsieur', 'Croque-madame', 'BLT',
      'Philly cheesesteak|Cheesesteak', 'Reuben sandwich|Reuben', 'Bánh mì|Banh mi',
      'Panino cubano|Cuban sandwich|Cubano', 'Pulled pork sandwich', 'Grilled cheese',
      'Lobster roll', 'Po''boy', 'Sloppy joe', 'Panino caprese', 'Muffuletta', 'Pastrami on rye',
      'Monte Cristo sandwich', 'French dip', 'Smørrebrød', 'Jambon-beurre', 'Bocadillo',
      'Choripán|Choripan', 'Cemita', 'Torta messicana', 'Vada pav', 'Katsu sando',
      'Shawarma', 'Kebab|Doner kebab', 'Gyros', 'Falafel wrap', 'Panino al salmone',
      'Panino tonno e maionese', 'Panino col pollo', 'Wrap', 'Taco', 'Burrito', 'Quesadilla',
      'Sfilatino imbottito', 'Puccia salentina', 'Cuzzetiello', 'Panino con panelle', 'Panino con le panelle'
    ) -MaxItems 150))

  # 4. salsicce_wurstel_mondo (foods/sausages.json + Wikidata Q131419)
  $out.Add((Build-HybridCategory `
    -Id 'salsicce_wurstel_mondo' -Group 'CIBO' `
    -Prompt 'Nomina una salsiccia o insaccato famoso nel mondo' `
    -Icon '🌭' `
    -CorporaPath 'foods/sausages.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q131419 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 8)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Würstel|Wurstel|Frankfurter', 'Bratwurst', 'Chorizo', 'Salsiccia|Salsiccia italiana',
      'Salame|Salami', 'Pepperoni', 'Cotechino', 'Zampone', 'Mortadella', 'Luganega', 'Salsiccia di Bra',
      'Merguez', 'Kielbasa', 'Andouille', 'Andouillette', 'Boudin noir', 'Boudin blanc',
      'Weisswurst', 'Currywurst', 'Bockwurst', 'Blutwurst', 'Leberwurst', 'Nürnberger',
      'Chistorra', 'Morcilla', 'Butifarra', 'Longaniza', 'Sobrasada', 'Linguiça|Linguica',
      'Alheira', 'Lap cheong', 'Krakowska', 'Kabanos', 'Boerewors', 'Sucuk', 'Nduja|''Nduja',
      'Soppressata', 'Finocchiona', 'Salame felino', 'Salame di Varzi', 'Ciauscolo', 'Salsiccia napoletana',
      'Mazzafegato', 'Biroldo', 'Sanguinaccio', 'Salame ungherese|Pick salami', 'Cervelat',
      'Landjäger', 'Mettwurst', 'Knackwurst', 'Saveloy', 'Black pudding', 'Cumberland sausage',
      'Haggis', 'Salsiccia di Norcia', 'Salsiccia lucanica', 'Salame Milano', 'Salame Napoli'
    ) -MaxItems 150))

  # 5. peperoncini_piccanti (foods/hot_peppers.json + Wikidata Q165196 / cultivar)
  $out.Add((Build-HybridCategory `
    -Id 'peperoncini_piccanti' -Group 'CIBO' `
    -Prompt 'Nomina una varietà di peperoncino piccante' `
    -Icon '🌶️' `
    -CorporaPath 'foods/hot_peppers.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  { ?item wdt:P31 wd:Q4886 . ?item wdt:P171* wd:Q165196 . }
  UNION { ?item wdt:P279* wd:Q165196 . }
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 6)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Jalapeño|Jalapeno', 'Habanero', 'Carolina Reaper', 'Peperoncino calabrese|Diavolicchio',
      'Peperoncino di Cayenna|Cayenne|Cayenna', 'Ghost pepper|Bhut jolokia|Naga jolokia',
      'Trinidad Moruga Scorpion|Moruga Scorpion', 'Serrano', 'Poblano|Ancho', 'Chipotle',
      'Bird''s eye chili|Piri piri|Thai chili', 'Tabasco', 'Scotch bonnet', 'Peperoncino padron|Padrón',
      'Pimento|Pimiento', 'Anaheim', 'Pasilla', 'Guajillo', 'Habanero red savina', 'Habanero chocolate',
      'Habanero orange', 'Aji amarillo', 'Aji limon', 'Rocoto', 'Biquinho', 'Malagueta',
      'Pequin', 'Chiltepin', 'Fresno', 'Banana pepper', 'Peperoncino shishito|Shishito',
      'Peperoncino friariello|Friariello', 'Peperoncino di Espelette|Piment d''Espelette',
      'Peperoncino naga viper|Naga Viper', 'Pepper X', '7 Pot Douglah', 'Trinidad Scorpion Butch T',
      'Dorset Naga', 'Infinity chili', 'Komodo Dragon', 'Fatalii', 'Madame Jeanette', 'Cascabel',
      'Mulato', 'Arbol|Chile de árbol', 'Gochugaru', 'Peperoncino di Tropea', 'Satan''s Kiss|Bacio di Satana',
      'Peter pepper', 'Bishop''s crown', 'Jamaican mushroom', 'Hungarian wax', 'Santa Fe Grande'
    ) -MaxItems 100))

  # 6. tipi_te_infusi (foods/tea.json + Wikidata Q6097)
  $out.Add((Build-HybridCategory `
    -Id 'tipi_te_infusi' -Group 'CIBO' `
    -Prompt 'Nomina un tipo di tè, tisana o infuso' `
    -Icon '🍵' `
    -CorporaPath 'foods/tea.json' `
    -ExcludeTerms @('Christmas', 'Compressed', 'Chinese Sweet') `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q6097 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 8)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Tè verde|Green tea', 'Tè nero|Black tea', 'Tè bianco|White tea', 'Tè oolong|Oolong',
      'Matcha', 'Earl Grey', 'English Breakfast', 'Camomilla', 'Tisana ai frutti di bosco',
      'Tè alla menta|Menta', 'Karkadè|Tè di ibisco|Ibisco', 'Rooibos', 'Yerba mate|Mate',
      'Chai|Masala chai', 'Darjeeling', 'Assam', 'Ceylon', 'Sencha', 'Gyokuro', 'Genmaicha',
      'Hojicha', 'Bancha', 'Kukicha', 'Tè pu-erh|Pu-erh|Puerh', 'Tè al gelsomino|Jasmine tea',
      'Lapsang souchong', 'Keemun', 'Tè freddo al limone', 'Tè freddo alla pesca',
      'Tisana allo zenzero', 'Tisana al finocchio', 'Tisana alla malva', 'Tisana alla melissa',
      'Tisana alla valeriana', 'Tisana alla passiflora', 'Tisana al tiglio', 'Tisana alla verbena',
      'Tisana all''ortica', 'Infuso di rosa canina', 'Infuso di liquirizia', 'Infuso di cannella',
      'Tè matcha latte', 'Bubble tea|Boba tea', 'Tieguanyin', 'Longjing|Dragon Well', 'Biluochun',
      'Silver needle|Baihao yinzhen', 'Bai mudan', 'Da hong pao', 'Formosa oolong', 'Nilgiri',
      'Yunnan', 'Gunpowder', 'Tè giallo|Yellow tea', 'Tè affumicato', 'Tè al bergamotto',
      'Tè alla vaniglia', 'Decotto di alloro', 'Canarino', 'Tè turco|Cay'
    ) -MaxItems 150))

  # 7. stili_birra (foods/beer_styles.json + Wikidata Q205375 direct instances)
  $out.Add((Build-HybridCategory `
    -Id 'stili_birra' -Group 'CIBO' `
    -Prompt 'Nomina un tipo o stile di birra (Lager, IPA, Weiss, ecc.)' `
    -Icon '🍺' `
    -CorporaPath 'foods/beer_styles.json' `
    -ExcludeTerms @('NexusMods') `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q205375 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 6)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 160
'@ `
    -CoreSeeds @(
      'Lager', 'Pilsner|Pils', 'IPA|India Pale Ale', 'Weiss|Weizen|Hefeweizen', 'Stout',
      'Porter', 'Ale', 'Pale Ale', 'Blanche|Witbier', 'Tripel', 'Dubbel', 'Quadrupel',
      'Bock', 'Doppelbock', 'Märzen|Oktoberfest', 'Amber Ale', 'Red Ale|Irish Red Ale',
      'Golden Ale', 'Blonde Ale', 'Saison', 'Lambic', 'Gueuze', 'Kriek', 'Sour Ale',
      'Gose', 'Berliner Weisse', 'Kölsch|Kolsch', 'Altbier', 'Dunkel', 'Schwarzbier',
      'Helles', 'Export', 'Vienna Lager', 'Rauchbier', 'Barleywine', 'Imperial Stout',
      'Double IPA|DIPA', 'Session IPA', 'NEIPA|New England IPA', 'West Coast IPA', 'Bitter',
      'ESB|Extra Special Bitter', 'Brown Ale', 'Scotch Ale', 'Strong Ale', 'Cream Ale',
      'American Lager', 'Birra trappista|Trappist', 'Birra d''abbazia|Abbey beer', 'Birra di frumento',
      'Birra doppio malto', 'Birra cruda', 'Birra analcolica', 'Birra senza glutine',
      'Birra affumicata', 'Birra alla frutta', 'Birra alla castagna', 'Birra al miele',
      'Radler', 'Shandy', 'Bitter Ale', 'Mild Ale', 'Kristallweizen', 'Dunkelweizen',
      'Weizenbock', 'Maibock', 'Eisbock', 'Zwickelbier|Kellerbier', 'Bière de Garde', 'Faro'
    ) -MaxItems 140))

  # 8. ingredienti_pizza (foods/pizzaToppings.json + Italian curated + WD)
  $out.Add((Build-HybridCategory `
    -Id 'ingredienti_pizza' -Group 'CIBO' `
    -Prompt 'Nomina un condimento o ingrediente per la pizza' `
    -Icon '🍕' `
    -CorporaPath 'foods/pizzaToppings.json' `
    -Sparql '' `
    -CoreSeeds @(
      'Mozzarella', 'Pomodoro|Salsa di pomodoro', 'Basilico', 'Olio d''oliva|Olio extravergine',
      'Salame piccante|Pepperoni|Ventricina', 'Prosciutto cotto', 'Prosciutto crudo', 'Funghi|Funghi champignon',
      'Olive nere', 'Olive verdi', 'Carciofi|Carciofini', 'Wurstel|Würstel', 'Patatine fritte',
      'Acciughe|Alici', 'Capperi', 'Tonno', 'Cipolla|Cipolla rossa', 'Gorgonzola', 'Parmigiano',
      'Pecorino', 'Fontina', 'Provola|Provola affumicata', 'Scamorza', 'Mozzarella di bufala',
      'Burrata', 'Stracciatella', 'Ricotta', 'Fior di latte', 'Rucola', 'Pomodorini|Pomodorini pachino',
      'Melanzane', 'Zucchine', 'Peperoni', 'Spinaci', 'Friarielli|Cime di rapa', 'Radicchio',
      'Speck', 'Pancetta', 'Guanciale', 'Bresaola', 'Mortadella', 'Salsiccia', 'Nduja|''Nduja',
      'Uovo', 'Mais', 'Ananas', 'Gamberetti', 'Frutti di mare', 'Cozze', 'Vongole', 'Calamari',
      'Salmone affumicato', 'Tartufo|Crema di tartufo', 'Funghi porcini', 'Pesto', 'Noci',
      'Pistacchio|Granella di pistacchio', 'Zucca|Crema di zucca', 'Brie', 'Taleggio', 'Asiago',
      'Emmental', 'Cheddar', 'Jalapeño', 'Origano', 'Aglio', 'Peperoncino', 'Fiori di zucca',
      'Patate', 'Pollo', 'Bacon', 'Carne macinata', 'Broccoli', 'Asparagi', 'Avocado', 'Miele'
    ) -MaxItems 100))

  # 9. crostacei_molluschi (foods/shellfish.json + Wikidata Q25364 Crustacea / Q25326 Mollusca)
  $out.Add((Build-HybridCategory `
    -Id 'crostacei_molluschi' -Group 'CIBO' `
    -Prompt 'Nomina un crostaceo o mollusco commestibile' `
    -Icon '🦞' `
    -CorporaPath 'foods/shellfish.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  { ?item wdt:P171* wd:Q25326 . } UNION { ?item wdt:P171* wd:Q25364 . }
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 16)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 130
'@ `
    -CoreSeeds @(
      'Gambero|Gamberetto', 'Gambero rosso', 'Gamberone', 'Scampo', 'Aragosta', 'Astice',
      'Granchio', 'Granceola', 'Mazzancolla', 'Cozze|Cozza|Mitilo', 'Vongole|Vongola|Vongola verace',
      'Ostrica|Ostriche', 'Cappesante|Capasanta', 'Calamaro|Calamari', 'Polpo|Piovra', 'Seppia|Seppie',
      'Totano|Totani', 'Moscardino', 'Canocchia|Cicala di mare', 'Cannolicchio|Cannolicchi',
      'Fasolaro', 'Tellina|Telline', 'Tartufo di mare', 'Dattero di mare', 'Lumaca di mare|Murice',
      'Chiocciola|Lumaca', 'Abalone', 'Cuore edule', 'Capalunga', 'Granchio blu', 'Granchio reale',
      'Gambero di fiume', 'Gambero tigre', 'Krill', 'Lepade|Percebes', 'Patella', 'Riccio di mare',
      'Nautilus', 'Seppiola', 'Lupino di mare', 'Sconciglio', 'Vongola filippina', 'Granciporro'
    ) -MaxItems 120))

  # 10. varieta_mele (foods/apple_cultivars.json + Wikidata Q158657)
  $out.Add((Build-HybridCategory `
    -Id 'varieta_mele' -Group 'CIBO' `
    -Prompt 'Nomina una varietà di mela (Fuji, Golden, Renetta, ecc.)' `
    -Icon '🍏' `
    -CorporaPath 'foods/apple_cultivars.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31 wd:Q158657 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 8)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Golden Delicious|Golden', 'Red Delicious|Stark Delicious', 'Fuji', 'Granny Smith',
      'Gala|Royal Gala', 'Pink Lady|Cripps Pink', 'Renetta|Renetta del Canada', 'Annurca|Mela annurca',
      'Honeycrisp', 'Braeburn', 'Jonagold', 'McIntosh', 'Kanzi', 'Ambrosia', 'Jazz', 'Envy',
      'Morgenduft|Imperatore', 'Starking', 'Idared', 'Elstar', 'Cox''s Orange Pippin', 'Bramley',
      'Cortland', 'Empire', 'Crispin|Mutsu', 'Lady Alice', 'Opal', 'Cosmic Crisp', 'SweeTango',
      'Kiku', 'Modì|Modi', 'Evelina', 'Crimson Crisp', 'Gloster', 'Jonathan', 'Rome Beauty',
      'Winesap', 'Northern Spy', 'Baldwin', 'Gravenstein', 'Boskoop|Belle de Boskoop',
      'Abbondanza', 'Rosa romana', 'Mela della Val di Non', 'Mela dell''Alto Adige', 'Decio',
      'Campanino', 'Limoncella', 'Durello', 'Carla', 'Lodi', 'Paula Red', 'Ginger Gold'
    ) -MaxItems 120))

  return $out
}

function Build-CorporaGenerico {
  $out = New-Object System.Collections.Generic.List[object]

  # 1. contenitori_recipienti (objects/containers.json + Wikidata Q987767 direct subclasses)
  $out.Add((Build-HybridCategory `
    -Id 'contenitori_recipienti' -Group 'GENERICO' `
    -Prompt 'Nomina un contenitore o recipiente (scatola, bottiglia, secchio, ecc.)' `
    -Icon '📦' `
    -CorporaPath 'objects/containers.json' `
    -ExcludeTerms @('ITER', 'CANDU', 'Voyager Golden Record', 'Pool of Bethesda', 'Lake Mead') `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P279 wd:Q987767 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 12)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Scatola|Box', 'Bottiglia', 'Barattolo', 'Vaso', 'Secchio', 'Bacinella', 'Cestino|Cesta',
      'Sacco', 'Busta', 'Sacchetto', 'Zaino', 'Valigia', 'Borsone', 'Tazza', 'Bicchiere', 'Ciotola',
      'Piatto fondo', 'Pentola', 'Padella', 'Caraffa', 'Brocca', 'Borraccia', 'Thermos', 'Damigiana',
      'Botte', 'Barile', 'Bidone', 'Tanica', 'Cassone', 'Cassa', 'Baule', 'Scrigno', 'Cofano',
      'Fiasco', 'Ampolla', 'Fiala', 'Provetta', 'Vassoio', 'Cassetta', 'Cassetto', 'Astuccio',
      'Tubo', 'Lattina', 'Scatoletta', 'Vasetto', 'Tupperware', 'Contenitore ermetico', 'Anfora',
      'Giara', 'Otre', 'Borsa', 'Marsupio', 'Borsello', 'Portafoglio', 'Saccoccia', 'Bara', 'Urna',
      'Pisside', 'Silo', 'Cisterna', 'Serbatoio', 'Container', 'Vasca', 'Mastello', 'Tino', 'Paiolo'
    ) -MaxItems 120))

  # 2. stanze_ambienti_casa (architecture/rooms.json + Wikidata Q180516 direct subclasses)
  $out.Add((Build-HybridCategory `
    -Id 'stanze_ambienti_casa' -Group 'GENERICO' `
    -Prompt 'Nomina una stanza o ambiente di una casa o edificio' `
    -Icon '🚪' `
    -CorporaPath 'architecture/rooms.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P279 wd:Q180516 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 10)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Cucina', 'Bagno', 'Camera da letto|Camera', 'Soggiorno|Salotto|Salone', 'Sala da pranzo',
      'Ingresso', 'Corridoio', 'Ripostiglio', 'Sgabuzzino', 'Dispensa', 'Cantina', 'Soffitta|Mansarda',
      'Garage|Box auto', 'Lavanderia', 'Studio', 'Biblioteca', 'Balcone', 'Terrazzo|Terrazza',
      'Veranda', 'Loggia', 'Portico', 'Atrio', 'Vestibolo', 'Anticamera', 'Cabina armadio',
      'Taverna|Tavernetta', 'Seminterrato|Interrato', 'Palestra domestica', 'Sala giochi',
      'Sala cinema', 'Cucinino|Angolo cottura', 'Tinello', 'Sottoscala', 'Solarium', 'Serra',
      'Patio', 'Cortile', 'Giardino d''inverno', 'Sauna', 'Bagno turco', 'Spa', 'Spogliatoio',
      'Cameretta', 'Suite', 'Open space', 'Loft', 'Soppalco', 'Ballatoio', 'Pianerottolo',
      'Ufficio', 'Segreteria', 'Reception', 'Sala d''attesa', 'Sala riunioni', 'Aula', 'Laboratorio',
      'Archivio', 'Magazzino', 'Officina', 'Cappella', 'Sagrestia', 'Cripta', 'Cella', 'Refettorio'
    ) -MaxItems 120))

  # 3. metalli_leghe (materials/metals.json + layperson-metals.json + Wikidata Q11426 / Q37756)
  $out.Add((Build-HybridCategory `
    -Id 'metalli_leghe' -Group 'GENERICO' `
    -Prompt 'Nomina un metallo o una lega metallica (ferro, ottone, bronzo, ecc.)' `
    -Icon '⚙️' `
    -CorporaPath 'materials/layperson-metals.json' `
    -ExtraCorporaPaths @('materials/metals.json') `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  { ?item wdt:P31/wdt:P279* wd:Q11426 . } UNION { ?item wdt:P31/wdt:P279* wd:Q37756 . }
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 18)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Ferro', 'Oro', 'Argento', 'Rame', 'Alluminio', 'Acciaio', 'Acciaio inox|Acciaio inossidabile',
      'Bronzo', 'Ottone', 'Zinco', 'Piombo', 'Stagno', 'Nichel', 'Cromo', 'Titanio', 'Platino',
      'Mercurio', 'Magnesio', 'Tungsteno|Wolframio', 'Cobalto', 'Manganese', 'Ghisa', 'Peltro',
      'Alpacca', 'Oro bianco', 'Oro rosa', 'Argento sterling', 'Duralluminio', 'Zama', 'Cupronichel',
      'Amalgama', 'Saldatura|Lega per saldatura', 'Metallo liquido', 'Palladio', 'Rodio', 'Iridio',
      'Osmio', 'Vanadio', 'Molibdeno', 'Litio', 'Sodio', 'Potassio', 'Calcio', 'Uranio', 'Plutonio',
      'Cadmio', 'Bismuto', 'Antimonio', 'Gallio', 'Indio', 'Berillio|Beryllium', 'Circonio', 'Tantalio',
      'Niobio', 'Rutenio', 'Renio', 'Silicio metallico', 'Invar', 'Nichrome|Nichelcromo', 'Kanthal',
      'Nitinol', 'Costantana', 'Electrum|Elettro', 'Metallo bianco', 'Babbitt', 'Bronzo fosforoso'
    ) -MaxItems 120))

  # 4. tessuti_stoffe (materials/fabrics.json + Wikidata Q28823 direct subclasses)
  $out.Add((Build-HybridCategory `
    -Id 'tessuti_stoffe' -Group 'GENERICO' `
    -Prompt 'Nomina un tessuto, stoffa o fibra tessile (cotone, seta, lino, ecc.)' `
    -Icon '🧶' `
    -CorporaPath 'materials/fabrics.json' `
    -ExcludeTerms @('epitrachil', 'orarion', 'La dama e l''unicorno', 'The Lady and the Unicorn') `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P279 wd:Q28823 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 10)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 130
'@ `
    -CoreSeeds @(
      'Cotone', 'Lana', 'Seta', 'Lino', 'Jeans|Denim', 'Velluto', 'Poliestere', 'Nylon',
      'Cashmere|Cachemire', 'Raso|Satin', 'Pizzo|Merletto', 'Tulle', 'Organza', 'Chiffon',
      'Flanella', 'Tweed', 'Gersey|Jersey', 'Pile|Fleece', 'Spugna', 'Feltro', 'Canapa',
      'Juta|Iuta', 'Viscosa|Rayon', 'Acrilico', 'Elastan|Lycra|Spandex', 'Microfibra',
      'Alcantara', 'Gore-Tex', 'Pelle|Cuoio', 'Camoscio|Pelle scamosciata', 'Ecopelle',
      'Mohair', 'Alpaca', 'Angora', 'Merino', 'Lana cotta', 'Gabardine', 'Popeline', 'Taffetà',
      'Damasco', 'Brocato|Broccato', 'Jacquard', 'Velluto a coste|Corduroy', 'Fustagno',
      'Twill', 'Tela', 'Canvas', 'Percalle', 'Mussola', 'Crepe|Crêpe', 'Georgette', 'Brocade',
      'Satinato', 'Neoprene', 'Tnt|Tessuto non tessuto', 'Bamboo|Fibra di bambù', 'Modal', 'Tencel'
    ) -MaxItems 130))

  # 5. materiali_costruzione (materials/building-materials.json + Wikidata Q206615 direct subclasses)
  $out.Add((Build-HybridCategory `
    -Id 'materiali_costruzione' -Group 'GENERICO' `
    -Prompt 'Nomina un materiale da costruzione (cemento, mattoni, legno, ecc.)' `
    -Icon '🧱' `
    -CorporaPath 'materials/building-materials.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P279 wd:Q206615 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 10)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 120
'@ `
    -CoreSeeds @(
      'Cemento', 'Calcestruzzo', 'Cemento armato', 'Mattone|Mattoni', 'Legno', 'Vetro', 'Acciaio',
      'Marmo', 'Granito', 'Pietra', 'Gesso', 'Cartongesso', 'Malta', 'Intonaco', 'Calce',
      'Sabbia', 'Ghiaia', 'Argilla', 'Terracotta', 'Ceramica', 'Porcellana', 'Gres|Gres porcellanato',
      'Ardesia', 'Travertino', 'Tufo', 'Arenaria', 'Basalto', 'Porfido', 'Asfalto|Bitume',
      'Catrame', 'Sughero', 'Lana di roccia', 'Lana di vetro', 'Polistirolo|Polistirene',
      'Poliuretano', 'PVC', 'Alluminio', 'Rame', 'Zinco', 'Lamiera', 'Tegola|Tegole', 'Coppo',
      'Parquet', 'Laminato', 'Linoleum', 'Resina', 'Silicone', 'Stucco', 'Bambù', 'Paglia',
      'Adobe', 'Mattoni refrattari', 'Vetrocemento', 'Plexiglass', 'Fibra di vetro', 'Cappotto termico'
    ) -MaxItems 110))

  # 6. profumi_odori (materials/scents.json + Italian curated)
  $out.Add((Build-HybridCategory `
    -Id 'profumi_odori' -Group 'GENERICO' `
    -Prompt 'Nomina un profumo, aroma o odore caratteristico' `
    -Icon '🌸' `
    -CorporaPath 'materials/scents.json' `
    -Sparql '' `
    -CoreSeeds @(
      'Vaniglia', 'Lavanda', 'Rosa', 'Gelsomino', 'Muschio|Muschio bianco', 'Ambra', 'Sandalo',
      'Cedro|Legno di cedro', 'Bergamotto', 'Limone', 'Arancia', 'Mandarino', 'Menta', 'Eucalipto',
      'Rosmarino', 'Cannella', 'Chiodi di garofano', 'Zenzero', 'Caffè', 'Cacao|Cioccolato',
      'Caramello', 'Miele', 'Cocco', 'Mandorla', 'Pesca', 'Fragola', 'Mela', 'Pera', 'Ciliegia',
      'Incenso', 'Mirra', 'Patchouli', 'Vetiver', 'Ylang-ylang', 'Iris', 'Violetta', 'Peonia',
      'Magnolia', 'Gardenia', 'Fiori d''arancio', 'Neroli', 'Giglio', 'Tuberosa', 'Timo', 'Salvia',
      'Basilico', 'Pino', 'Abete', 'Legno arso|Fumo', 'Terra bagnata|Petricore', 'Erba tagliata',
      'Aria di mare|Salsedine', 'Pane appena sfornato', 'Biscotti', 'Tabacco', 'Cuoio', 'Benzina',
      'Cloro', 'Aglio', 'Cipolla', 'Aceto', 'Zolfo', 'Ozono', 'Fieno', 'Cardamomo', 'Noce moscata',
      'Anice', 'Liquirizia', 'Zafferano', 'Oud', 'Fava tonka', 'Benzoino', 'Legno di guaiaco'
    ) -MaxItems 100))

  # 7. nodi_marinari (technology/knots.json + Wikidata Q118830)
  $out.Add((Build-HybridCategory `
    -Id 'nodi_marinari' -Group 'GENERICO' `
    -Prompt 'Nomina un nodo (marinaro, da montagna o comune)' `
    -Icon '🪢' `
    -CorporaPath 'technology/knots.json' `
    -Sparql @'
SELECT DISTINCT ?item ?itLabel ?enLabel ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q118830 .
  ?item wikibase:sitelinks ?sl .
  FILTER(?sl >= 6)
  OPTIONAL { ?item rdfs:label ?itLabel FILTER(LANG(?itLabel)="it") }
  OPTIONAL { ?item rdfs:label ?enLabel FILTER(LANG(?enLabel)="en") }
} ORDER BY DESC(?sl) LIMIT 100
'@ `
    -CoreSeeds @(
      'Nodo savoia|Savoia|Nodo a otto', 'Gassa d''amante|Bowline', 'Nodo piano|Reef knot|Square knot',
      'Nodo parlato|Clove hitch', 'Nodo bandiera|Sheet bend', 'Nodo scorsoio|Slip knot',
      'Nodo barcaiolo', 'Nodo semplice|Overhand knot', 'Nodo vacca|Granny knot', 'Nodo margherita',
      'Nodo cappuccino|Nodo frate', 'Nodo cravatta|Nodo Windsor', 'Mezzo collo|Half hitch',
      'Due mezzi colli|Two half hitches', 'Nodo bozza', 'Nodo di ancorotto', 'Nodo a bitta',
      'Nodo del pescatore|Fisherman''s knot', 'Doppio nodo del pescatore', 'Nodo chirurgico|Surgeon''s knot',
      'Nodo alpinista|Butterfly knot', 'Nodo prusik|Prusik', 'Nodo mezzo barcaiolo|Munter hitch',
      'Nodo fiocco|Shoelace knot', 'Nodo scorsoio doppio', 'Nodo bitta', 'Nodo pugno di scimmia|Monkey''s fist',
      'Nodo testa di turco|Turk''s head', 'Nodo coniglietto', 'Nodo delle guide', 'Nodo dei ladri',
      'Nodo impiccato|Hangman''s noose', 'Nodo a bocca di lupo|Cow hitch', 'Nodo gassa doppia',
      'Nodo a farfalla', 'Nodo di arresto', 'Nodo doppia gassa', 'Nodo scotta', 'Nodo scotta doppio',
      'Nodo tessitore', 'Nodo doppio otto', 'Nodo asola', 'Nodo bitta', 'Nodo carrick|Carrick bend',
      'Nodo zeppelin', 'Nodo water knot|Nodo fettuccia', 'Nodo barrel', 'Nodo palomar'
    ) -MaxItems 90))

  # 8. gradi_parentela (pure Italian kinship terms inspired by humans/familyRelations.json)
  $out.Add((Build-HybridCategory `
    -Id 'gradi_parentela' -Group 'GENERICO' `
    -Prompt 'Nomina un grado di parentela (zio, cugino, suocero, ecc.)' `
    -Icon '👨‍👩‍👧‍👦' `
    -CorporaPath '' `
    -Sparql '' `
    -CoreSeeds @(
      'Madre|Mamma', 'Padre|Papà', 'Figlio', 'Figlia', 'Fratello', 'Sorella', 'Nonno', 'Nonna',
      'Nipote', 'Zio', 'Zia', 'Cugino', 'Cugina', 'Bisnonno', 'Bisnonna', 'Pronipote', 'Suocero',
      'Suocera', 'Genero', 'Nuora', 'Cognato', 'Cognata', 'Marito', 'Moglie', 'Coniuge',
      'Consuocero', 'Consuocera', 'Patrigno', 'Matrigna', 'Figliastro', 'Figliastra', 'Fratellastro',
      'Sorellastra', 'Prozio', 'Prozia', 'Trisavolo|Trisnonno', 'Trisavola|Trisnonna', 'Antenato',
      'Avo', 'Ava', 'Gemello', 'Gemella', 'Primogenito', 'Secondogenito', 'Ultimogenito',
      'Capofamiglia', 'Padrino', 'Madrina', 'Figlioccio', 'Figlioccia', 'Vedovo', 'Vedova',
      'Genitore', 'Nipote di zio', 'Cugino di secondo grado', 'Cugino acquisito', 'Zio acquisito'
    ) -MaxItems 65))

  return $out
}
