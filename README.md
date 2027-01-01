# 🐡 Pesce Palla Party

Gioco multiplayer in **100% italiano** ispirato a **Krillion Puffer Party** (patata bollente a categorie con **punteggio basato sulla rarità**).

**Gioca subito online:** https://edilipo.github.io/pesce-palla-party/

## Caratteristiche
- **8 Pacchetti Tematici Lazy-Loaded & 286/286 Categorie Pronte** (`packs/manifest.js` + `pack_loader.js`) con caricamento istantaneo on-demand solo dei pacchetti selezionati (le 36 nuove liste v15 da `dariusk/corpora` + Wikidata hanno priorità nei primi turni!):
  - **Cose in un XXX & Generico** (`packs/pack_generico.js`, 58/58 categorie — mega-pacchetto featured): cose in un aeroporto, giardino, ospedale, cucina, ossa del corpo umano, malattie/patologie, contenitori, stanze, metalli, tessuti, materiali, profumi, nodi e parentele.
  - **Cinema & Serie TV** (`packs/pack_cinema.js`, 40/40 categorie).
  - **Geografia & Viaggi** (`packs/pack_geografia.js` + `db_world_cities.js` + `db_geo_slices.js` lazy, 38/38 categorie).
  - **Sport: Calcio, NBA, NFL, NHL, MLB & Altri** (`packs/pack_sport.js`, 28/28 categorie).
  - **Cartoni, Anime & Videogiochi** (`packs/pack_animazione.js`, 25/25 categorie).
  - **Cibo, Cucina & Vita Quotidiana** (`packs/pack_cibo.js`, 35/35 categorie).
  - **Musica, Celebrità, Arte, Tech & Brand** (`packs/pack_musica.js`, 30/30 categorie).
  - **Natura, Animali, Scienza & Mitologia** (`packs/pack_natura.js`, 32/32 categorie).
- **4 livelli di rarità** (`Comune +10`, `Non Comune +25`, `Raro +50`, `Leggendario +100`) — senza cura cuori sulle risposte Leggendarie.
- **0ms di lag per turno:** validazione 100% locale con rimozione accenti/articoli, varianti trattino/connettori, alias, esclusioni di precisione e fuzzy matching controllato (Levenshtein).
- **3 modalità di gioco:**
  - **Stanza Online (PeerJS WebRTC)** con codice da 4 lettere e link d'invito condivisibile su WhatsApp/Discord.
  - **Gioca contro i Bot** (con difficoltà e rarità diverse).
  - **Un Solo Telefono (Passa il Telefono)** per giocare dal vivo.
- **Miccia nascosta condivisa (12–28s)** con buffer minimo di sicurezza (6/8/10s), digita in diretta e tasto **Accetta comunque (+50 Raro)** per l'Host.

## Come funziona il progetto
Progetto statico puro (zero build step, zero API key, zero database esterno). Apri `index.html` o pubblicalo su GitHub Pages / Vercel.
