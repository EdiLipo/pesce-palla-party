# 🐡 Pesce Palla Party

Gioco multiplayer in **100% italiano** ispirato a **Krillion Puffer Party** (patata bollente a categorie con **punteggio basato sulla rarità**).

**Gioca subito online:** https://edilipo.github.io/pesce-palla-party/

## Caratteristiche
- **8 Pacchetti Tematici Lazy-Loaded & 250/250 Categorie Pronte** (`packs/manifest.js` + `pack_loader.js`) con caricamento istantaneo on-demand solo dei pacchetti selezionati:
  - **Cose in un XXX & Generico** (`packs/pack_generico.js`, 50/50 categorie — mega-pacchetto featured): cose in un aeroporto, giardino, ospedale, cucina, ossa del corpo umano, malattie/patologie e 50 liste precise ordinate per rarità.
  - **Cinema & Serie TV** (`packs/pack_cinema.js`, 40/40 categorie).
  - **Geografia & Viaggi** (`packs/pack_geografia.js` + `db_world_cities.js` + `db_geo_slices.js` lazy, 35/35 categorie).
  - **Sport: Calcio, NBA & Altri** (`packs/pack_sport.js`, 25/25 categorie).
  - **Cartoni, Anime & Videogiochi** (`packs/pack_animazione.js`, 25/25 categorie).
  - **Cibo, Cucina & Vita Quotidiana** (`packs/pack_cibo.js`, 25/25 categorie).
  - **Musica, Celebrità & Brand** (`packs/pack_musica.js`, 25/25 categorie).
  - **Natura, Animali, Scienza & Mitologia** (`packs/pack_natura.js`, 25/25 categorie).
- **4 livelli di rarità** (`Comune +10`, `Non Comune +25`, `Raro +50`, `Leggendario +100`) — senza cura cuori sulle risposte Leggendarie.
- **0ms di lag per turno:** validazione 100% locale con rimozione accenti/articoli, varianti trattino/connettori, alias, esclusioni di precisione e fuzzy matching controllato (Levenshtein).
- **3 modalità di gioco:**
  - **Stanza Online (PeerJS WebRTC)** con codice da 4 lettere e link d'invito condivisibile su WhatsApp/Discord.
  - **Gioca contro i Bot** (con difficoltà e rarità diverse).
  - **Un Solo Telefono (Passa il Telefono)** per giocare dal vivo.
- **Miccia nascosta condivisa (12–28s)** con buffer minimo di sicurezza (6/8/10s), digita in diretta e tasto **Accetta comunque (+50 Raro)** per l'Host.

## Come funziona il progetto
Progetto statico puro (zero build step, zero API key, zero database esterno). Apri `index.html` o pubblicalo su GitHub Pages / Vercel.
